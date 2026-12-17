import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  BallCollider,
  CapsuleCollider,
  CuboidCollider,
  RigidBody,
  RoundCuboidCollider,
  useRevoluteJoint,
  useSphericalJoint,
  type RapierRigidBody,
} from '@react-three/rapier';
import * as THREE from 'three';
import {
  RAGDOLL_PHYSICS,
  computeLimbFlailSpin,
  computeLimbLaunchVelocity,
  computeRagdollSpin,
  getBrokenJoints,
  type RagdollLimbId,
  type RagdollZone,
} from '../physics/ragdollMath';
import { useSimStore } from '../store/useSimStore';
import { getHumanPartLayout } from './models/HumanMesh';

interface RagdollBodyProps {
  position: [number, number, number];
  initialVelocity: [number, number, number];
  impactForceKn: number;
  height: number;
  mass: number;
  color: string;
  isTargetPovHost?: boolean;
  attackerHeight?: number;
}

type Vec3 = [number, number, number];

function capsuleArgs(size: Vec3): [number, number] {
  const radius = Math.min(size[0], size[2]) / 2;
  const halfHeight = Math.max(0.01, size[1] / 2 - radius);
  return [halfHeight, radius];
}

function roundTorsoArgs(size: Vec3): [number, number, number, number] {
  const r = Math.min(size[0], size[1], size[2]) * 0.28;
  return [size[0] / 2 - r, size[1] / 2 - r, size[2] / 2 - r, r];
}

const headPos = new THREE.Vector3();
const headQuat = new THREE.Quaternion();
const headForward = new THREE.Vector3();
const FACE_ONCOMING_QUAT = new THREE.Quaternion().setFromAxisAngle(
  new THREE.Vector3(0, 1, 0),
  Math.PI,
);

function addOffset(base: Vec3, offset: Vec3): Vec3 {
  return [base[0] + offset[0], base[1] + offset[1], base[2] + offset[2]];
}

/**
 * Helper wrapper around `useSphericalJoint` (ball-and-socket: neck, shoulders, hips).
 * Putting the hook inside its own tiny component lets us conditionally
 * mount/unmount a joint (`!broken.neck && <SphericalJointLink ... />`) safely!
 */
function SphericalJointLink({
  bodyA,
  bodyB,
  anchorA,
  anchorB,
}: {
  bodyA: RefObject<RapierRigidBody>;
  bodyB: RefObject<RapierRigidBody>;
  anchorA: Vec3;
  anchorB: Vec3;
}) {
  useSphericalJoint(bodyA, bodyB, [anchorA, anchorB]);
  return null;
}

/**
 * Helper wrapper around `useRevoluteJoint` (hinge: elbows & knees).
 * `axis` is the rotation axis ([1, 0, 0] = bend forward/backward around X).
 * `limits` = [minRadians, maxRadians] so elbows and knees only bend naturally.
 */
function RevoluteJointLink({
  bodyA,
  bodyB,
  anchorA,
  anchorB,
  axis,
  limits,
}: {
  bodyA: RefObject<RapierRigidBody>;
  bodyB: RefObject<RapierRigidBody>;
  anchorA: Vec3;
  anchorB: Vec3;
  axis: Vec3;
  limits: [number, number];
}) {
  useRevoluteJoint(bodyA, bodyB, [anchorA, anchorB, axis, limits]);
  return null;
}

/**
 * 10-part articulated crash-test ragdoll spawned on human impact.
 * All 10 RigidBody parts and ball-and-socket joints are scaffolded for you;
 * complete the TODOs here and in `src/physics/ragdollMath.ts`!
 */
export function RagdollBody({
  position,
  initialVelocity,
  impactForceKn,
  height,
  mass,
  color,
  isTargetPovHost = false,
  attackerHeight = 1.45,
}: RagdollBodyProps) {
  const { camera } = useThree();
  const parts = useMemo(() => getHumanPartLayout(height), [height]);
  const broken = useMemo(() => getBrokenJoints(impactForceKn), [impactForceKn]);
  const s = height / 1.2;
  const headRadius = parts.head.size[0] * 0.56;
  // Delete these 2 lines once you complete TODO #4!
  void BallCollider;
  void headRadius;

  const torsoRef = useRef<RapierRigidBody>(null!);
  const headRef = useRef<RapierRigidBody>(null!);
  const leftUpperArmRef = useRef<RapierRigidBody>(null!);
  const leftForearmRef = useRef<RapierRigidBody>(null!);
  const rightUpperArmRef = useRef<RapierRigidBody>(null!);
  const rightForearmRef = useRef<RapierRigidBody>(null!);
  const leftThighRef = useRef<RapierRigidBody>(null!);
  const leftShinRef = useRef<RapierRigidBody>(null!);
  const rightThighRef = useRef<RapierRigidBody>(null!);
  const rightShinRef = useRef<RapierRigidBody>(null!);

  // Transfer crash momentum to all 10 limbs on spawn + spin torso & flail limbs
  useEffect(() => {
    const segments: Array<{
      body: RapierRigidBody | null;
      zone: RagdollZone;
      limbId?: RagdollLimbId;
    }> = [
      { body: torsoRef.current, zone: 'torso' },
      { body: headRef.current, zone: 'head', limbId: 'head' },
      { body: leftUpperArmRef.current, zone: 'arms', limbId: 'leftUpperArm' },
      { body: leftForearmRef.current, zone: 'arms', limbId: 'leftForearm' },
      { body: rightUpperArmRef.current, zone: 'arms', limbId: 'rightUpperArm' },
      { body: rightForearmRef.current, zone: 'arms', limbId: 'rightForearm' },
      { body: leftThighRef.current, zone: 'legs', limbId: 'leftThigh' },
      { body: leftShinRef.current, zone: 'legs', limbId: 'leftShin' },
      { body: rightThighRef.current, zone: 'legs', limbId: 'rightThigh' },
      { body: rightShinRef.current, zone: 'legs', limbId: 'rightShin' },
    ];

    for (const seg of segments) {
      if (!seg.body) continue;
      const [lvx, lvy, lvz] = computeLimbLaunchVelocity(
        seg.zone,
        initialVelocity,
        attackerHeight,
      );
      seg.body.setLinvel({ x: lvx, y: lvy, z: lvz }, true);

      if (seg.limbId) {
        const [frx, fry, frz] = computeLimbFlailSpin(seg.limbId, impactForceKn);
        seg.body.setAngvel({ x: frx, y: fry, z: frz }, true);
      }
    }

    const [rx, ry, rz] = computeRagdollSpin(impactForceKn);
    torsoRef.current?.setAngvel({ x: rx, y: ry, z: rz }, true);

    const popScale = mass / 30;
    if (broken.neck) {
      headRef.current?.applyImpulse({ x: 0.4 * popScale, y: 8.5 * popScale, z: -3.0 * popScale }, true);
    }
    if (broken.leftShoulder) {
      leftUpperArmRef.current?.applyImpulse({ x: -3.0 * popScale, y: 2.5 * popScale, z: -1.2 * popScale }, true);
    }
    if (broken.rightShoulder) {
      rightUpperArmRef.current?.applyImpulse({ x: 3.0 * popScale, y: 2.5 * popScale, z: -1.2 * popScale }, true);
    }
    if (broken.leftElbow) {
      leftForearmRef.current?.applyImpulse({ x: -2.2 * popScale, y: 2.4 * popScale, z: -1.2 * popScale }, true);
    }
    if (broken.rightElbow) {
      rightForearmRef.current?.applyImpulse({ x: 2.2 * popScale, y: 2.4 * popScale, z: -1.2 * popScale }, true);
    }
    if (broken.leftHip) {
      leftThighRef.current?.applyImpulse({ x: -3.2 * popScale, y: 2.0 * popScale, z: 1.5 * popScale }, true);
    }
    if (broken.rightHip) {
      rightThighRef.current?.applyImpulse({ x: 3.2 * popScale, y: 2.0 * popScale, z: 1.5 * popScale }, true);
    }
    if (broken.leftKnee) {
      leftShinRef.current?.applyImpulse({ x: -2.4 * popScale, y: 2.2 * popScale, z: 1.8 * popScale }, true);
    }
    if (broken.rightKnee) {
      rightShinRef.current?.applyImpulse({ x: 2.4 * popScale, y: 2.2 * popScale, z: 1.8 * popScale }, true);
    }
  }, [initialVelocity, impactForceKn, broken, mass, attackerHeight]);

  useFrame(() => {
    if (!isTargetPovHost) return;
    if (useSimStore.getState().cameraMode !== 'target') return;

    const head = headRef.current;
    if (!head) return;

    const t = head.translation();
    const r = head.rotation();

    headPos.set(t.x, t.y, t.z);
    headQuat.set(r.x, r.y, r.z, r.w);
    headForward.set(0, 0, 1).applyQuaternion(headQuat);

    camera.position
      .copy(headPos)
      .addScaledVector(headForward, parts.head.size[2] * 0.65);
      
    camera.quaternion.copy(headQuat).multiply(FACE_ONCOMING_QUAT);
  });

  return (
    <group>
      {/* 10 RigidBody Segments with rounded/capsule colliders & tuned ground grip */}
      <RigidBody
        ref={torsoRef}
        position={addOffset(position, parts.torso.offset)}
        colliders={false}
        linearDamping={RAGDOLL_PHYSICS.linearDamping}
        angularDamping={RAGDOLL_PHYSICS.angularDamping}
      >
        <RoundCuboidCollider
          args={roundTorsoArgs(parts.torso.size)}
          mass={mass * 0.42}
          friction={RAGDOLL_PHYSICS.friction}
          restitution={RAGDOLL_PHYSICS.restitution}
        />
        <mesh castShadow>
          <boxGeometry args={parts.torso.size} />
          <meshStandardMaterial color={color} flatShading />
        </mesh>
      </RigidBody>

      {/*
        TODO (YOUR TURN #4):
        Upgrade the head from a flat cube to a rounded head + BallCollider so gravity
        naturally tilts/rolls the head onto its side when lying on the ground!
          1. Swap <CuboidCollider ... /> to:
             <BallCollider args={[headRadius]} mass={mass * 0.14} friction={RAGDOLL_PHYSICS.friction} restitution={RAGDOLL_PHYSICS.restitution} />
          2. Swap <boxGeometry args={parts.head.size} /> to:
             <icosahedronGeometry args={[headRadius, 1]} />
          3. Delete the `void BallCollider; void headRadius;` lines near the top of RagdollBody.
      */}
      <RigidBody
        ref={headRef}
        position={addOffset(position, parts.head.offset)}
        colliders={false}
        linearDamping={RAGDOLL_PHYSICS.linearDamping}
        angularDamping={RAGDOLL_PHYSICS.angularDamping}
      >
        <CuboidCollider
          args={[
            parts.head.size[0] / 2,
            parts.head.size[1] / 2,
            parts.head.size[2] / 2,
          ]}
          mass={mass * 0.14}
          friction={RAGDOLL_PHYSICS.friction}
          restitution={RAGDOLL_PHYSICS.restitution}
        />
        <mesh castShadow>
          <boxGeometry args={parts.head.size} />
          <meshStandardMaterial color="#fdba74" flatShading />
        </mesh>
      </RigidBody>

      <RigidBody
        ref={leftUpperArmRef}
        position={addOffset(position, parts.leftUpperArm.offset)}
        colliders={false}
        linearDamping={RAGDOLL_PHYSICS.linearDamping}
        angularDamping={RAGDOLL_PHYSICS.angularDamping}
      >
        <CapsuleCollider
          args={capsuleArgs(parts.leftUpperArm.size)}
          mass={mass * 0.05}
          friction={RAGDOLL_PHYSICS.friction}
          restitution={RAGDOLL_PHYSICS.restitution}
        />
        <mesh castShadow>
          <boxGeometry args={parts.leftUpperArm.size} />
          <meshStandardMaterial color={color} flatShading />
        </mesh>
      </RigidBody>

      <RigidBody
        ref={leftForearmRef}
        position={addOffset(position, parts.leftForearm.offset)}
        colliders={false}
        linearDamping={RAGDOLL_PHYSICS.linearDamping}
        angularDamping={RAGDOLL_PHYSICS.angularDamping}
      >
        <CapsuleCollider
          args={capsuleArgs(parts.leftForearm.size)}
          mass={mass * 0.04}
          friction={RAGDOLL_PHYSICS.friction}
          restitution={RAGDOLL_PHYSICS.restitution}
        />
        <mesh castShadow>
          <boxGeometry args={parts.leftForearm.size} />
          <meshStandardMaterial color="#fdba74" flatShading />
        </mesh>
      </RigidBody>

      <RigidBody
        ref={rightUpperArmRef}
        position={addOffset(position, parts.rightUpperArm.offset)}
        colliders={false}
        linearDamping={RAGDOLL_PHYSICS.linearDamping}
        angularDamping={RAGDOLL_PHYSICS.angularDamping}
      >
        <CapsuleCollider
          args={capsuleArgs(parts.rightUpperArm.size)}
          mass={mass * 0.05}
          friction={RAGDOLL_PHYSICS.friction}
          restitution={RAGDOLL_PHYSICS.restitution}
        />
        <mesh castShadow>
          <boxGeometry args={parts.rightUpperArm.size} />
          <meshStandardMaterial color={color} flatShading />
        </mesh>
      </RigidBody>

      <RigidBody
        ref={rightForearmRef}
        position={addOffset(position, parts.rightForearm.offset)}
        colliders={false}
        linearDamping={RAGDOLL_PHYSICS.linearDamping}
        angularDamping={RAGDOLL_PHYSICS.angularDamping}
      >
        <CapsuleCollider
          args={capsuleArgs(parts.rightForearm.size)}
          mass={mass * 0.04}
          friction={RAGDOLL_PHYSICS.friction}
          restitution={RAGDOLL_PHYSICS.restitution}
        />
        <mesh castShadow>
          <boxGeometry args={parts.rightForearm.size} />
          <meshStandardMaterial color="#fdba74" flatShading />
        </mesh>
      </RigidBody>

      <RigidBody
        ref={leftThighRef}
        position={addOffset(position, parts.leftThigh.offset)}
        colliders={false}
        linearDamping={RAGDOLL_PHYSICS.linearDamping}
        angularDamping={RAGDOLL_PHYSICS.angularDamping}
      >
        <CapsuleCollider
          args={capsuleArgs(parts.leftThigh.size)}
          mass={mass * 0.07}
          friction={RAGDOLL_PHYSICS.friction}
          restitution={RAGDOLL_PHYSICS.restitution}
        />
        <mesh castShadow>
          <boxGeometry args={parts.leftThigh.size} />
          <meshStandardMaterial color="#1e293b" flatShading />
        </mesh>
      </RigidBody>

      <RigidBody
        ref={leftShinRef}
        position={addOffset(position, parts.leftShin.offset)}
        colliders={false}
        linearDamping={RAGDOLL_PHYSICS.linearDamping}
        angularDamping={RAGDOLL_PHYSICS.angularDamping}
      >
        <CapsuleCollider
          args={capsuleArgs(parts.leftShin.size)}
          mass={mass * 0.06}
          friction={RAGDOLL_PHYSICS.friction}
          restitution={RAGDOLL_PHYSICS.restitution}
        />
        <mesh castShadow>
          <boxGeometry args={parts.leftShin.size} />
          <meshStandardMaterial color="#334155" flatShading />
        </mesh>
      </RigidBody>

      <RigidBody
        ref={rightThighRef}
        position={addOffset(position, parts.rightThigh.offset)}
        colliders={false}
        linearDamping={RAGDOLL_PHYSICS.linearDamping}
        angularDamping={RAGDOLL_PHYSICS.angularDamping}
      >
        <CapsuleCollider
          args={capsuleArgs(parts.rightThigh.size)}
          mass={mass * 0.07}
          friction={RAGDOLL_PHYSICS.friction}
          restitution={RAGDOLL_PHYSICS.restitution}
        />
        <mesh castShadow>
          <boxGeometry args={parts.rightThigh.size} />
          <meshStandardMaterial color="#1e293b" flatShading />
        </mesh>
      </RigidBody>

      <RigidBody
        ref={rightShinRef}
        position={addOffset(position, parts.rightShin.offset)}
        colliders={false}
        linearDamping={RAGDOLL_PHYSICS.linearDamping}
        angularDamping={RAGDOLL_PHYSICS.angularDamping}
      >
        <CapsuleCollider
          args={capsuleArgs(parts.rightShin.size)}
          mass={mass * 0.06}
          friction={RAGDOLL_PHYSICS.friction}
          restitution={RAGDOLL_PHYSICS.restitution}
        />
        <mesh castShadow>
          <boxGeometry args={parts.rightShin.size} />
          <meshStandardMaterial color="#334155" flatShading />
        </mesh>
      </RigidBody>

      {/* Core Ball-and-Socket Joints (break automatically when `broken.<joint>` is true) */}
      {!broken.neck && (
        <SphericalJointLink
          bodyA={torsoRef}
          bodyB={headRef}
          anchorA={[0, parts.torso.size[1] / 2 + 0.015 * s, 0]}
          anchorB={[0, -parts.head.size[1] / 2 - 0.015 * s, 0]}
        />
      )}

      {!broken.leftShoulder && (
        <SphericalJointLink
          bodyA={torsoRef}
          bodyB={leftUpperArmRef}
          anchorA={[-parts.torso.size[0] / 2 - 0.02 * s, parts.torso.size[1] * 0.38, 0]}
          anchorB={[0, parts.leftUpperArm.size[1] / 2, 0]}
        />
      )}

      {!broken.rightShoulder && (
        <SphericalJointLink
          bodyA={torsoRef}
          bodyB={rightUpperArmRef}
          anchorA={[parts.torso.size[0] / 2 + 0.02 * s, parts.torso.size[1] * 0.38, 0]}
          anchorB={[0, parts.rightUpperArm.size[1] / 2, 0]}
        />
      )}

      {!broken.leftHip && (
        <SphericalJointLink
          bodyA={torsoRef}
          bodyB={leftThighRef}
          anchorA={[-0.09 * s, -parts.torso.size[1] / 2 - 0.015 * s, 0]}
          anchorB={[0, parts.leftThigh.size[1] / 2 + 0.015 * s, 0]}
        />
      )}

      {!broken.rightHip && (
        <SphericalJointLink
          bodyA={torsoRef}
          bodyB={rightThighRef}
          anchorA={[0.09 * s, -parts.torso.size[1] / 2 - 0.015 * s, 0]}
          anchorB={[0, parts.rightThigh.size[1] / 2 + 0.015 * s, 0]}
        />
      )}

      {/* Working Hinge Example: Left Elbow (bends forward around the X-axis) */}
      {!broken.leftElbow && (
        <RevoluteJointLink
          bodyA={leftUpperArmRef}
          bodyB={leftForearmRef}
          anchorA={[0, -parts.leftUpperArm.size[1] / 2 - 0.01 * s, 0]}
          anchorB={[0, parts.leftForearm.size[1] / 2 + 0.01 * s, 0]}
          axis={[1, 0, 0]}
          limits={[-2.2, 0]}
        />
      )}

      {!broken.rightElbow && (
        <RevoluteJointLink
          bodyA={rightUpperArmRef}
          bodyB={rightForearmRef}
          anchorA={[0, -parts.rightUpperArm.size[1] / 2 - 0.01 * s, 0]}
          anchorB={[0, parts.rightForearm.size[1] / 2 + 0.01 * s, 0]}
          axis={[1, 0, 0]}
          limits={[-2.2, 0]}
        />
      )}

      {!broken.leftKnee && (
        <RevoluteJointLink
          bodyA={leftThighRef}
          bodyB={leftShinRef}
          anchorA={[0, -parts.leftThigh.size[1] / 2 - 0.01 * s, 0]}
          anchorB={[0, parts.leftShin.size[1] / 2 + 0.01 * s, 0]}
          axis={[1, 0, 0]}
          limits={[0, 2.3]}
        />
      )}

      {!broken.rightKnee && (
        <RevoluteJointLink
          bodyA={rightThighRef}
          bodyB={rightShinRef}
          anchorA={[0, -parts.rightThigh.size[1] / 2 - 0.01 * s, 0]}
          anchorB={[0, parts.rightShin.size[1] / 2 + 0.01 * s, 0]}
          axis={[1, 0, 0]}
          limits={[0, 2.3]}
        />
      )}
    </group>
  );
}
