import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  BallCollider,
  CapsuleCollider,
  RigidBody,
  RoundCuboidCollider,
  useRevoluteJoint,
  useSphericalJoint,
  type RapierRigidBody,
} from '@react-three/rapier';
import * as THREE from 'three';
import type { RevoluteImpulseJoint } from '@dimforge/rapier3d-compat';
import {
  GROUND_SCRUB,
  RAGDOLL_PHYSICS,
  computeLimbFlailSpin,
  computeLimbLaunchVelocity,
  computeRagdollSpin,
  getBrokenJoints,
  type RagdollLimbId,
  type RagdollZone,
} from '../physics/ragdollMath';
import { EUPHORIA_TUNING, computeEuphoriaReflex } from '../physics/euphoriaBrain';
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
const tempHeadPos = new THREE.Vector3();
const tempArmPos = new THREE.Vector3();
const tempPullDir = new THREE.Vector3();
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

type JointHolderRef = RefObject<RefObject<RevoluteImpulseJoint | undefined> | null>;

/**
 * Helper wrapper around `useRevoluteJoint` (hinge: elbows & knees).
 * Exposes the live Rapier joint handle through `jointHolderRef` so our
 * Mini-Euphoria reflex controller can drive its spring-damper muscle motor!
 */
function RevoluteJointLink({
  bodyA,
  bodyB,
  anchorA,
  anchorB,
  axis,
  limits,
  jointHolderRef,
}: {
  bodyA: RefObject<RapierRigidBody>;
  bodyB: RefObject<RapierRigidBody>;
  anchorA: Vec3;
  anchorB: Vec3;
  axis: Vec3;
  limits: [number, number];
  jointHolderRef?: JointHolderRef;
}) {
  const joint = useRevoluteJoint(bodyA, bodyB, [anchorA, anchorB, axis, limits]);

  useEffect(() => {
    if (!jointHolderRef) return;
    jointHolderRef.current = joint;
    return () => {
      jointHolderRef.current = null;
    };
  }, [joint, jointHolderRef]);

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
  const broken = useMemo(
    () => getBrokenJoints(impactForceKn, mass),
    [impactForceKn, mass],
  );
  const s = height / 1.2;
  const headRadius = parts.head.size[0] * 0.56;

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
  const hasLandedRef = useRef(false);
  const airTimeRef = useRef(0);

  // Live Rapier joint handles for Mini-Euphoria muscle motors
  const leftElbowJoint = useRef<RefObject<RevoluteImpulseJoint | undefined> | null>(null);
  const rightElbowJoint = useRef<RefObject<RevoluteImpulseJoint | undefined> | null>(null);
  const leftKneeJoint = useRef<RefObject<RevoluteImpulseJoint | undefined> | null>(null);
  const rightKneeJoint = useRef<RefObject<RevoluteImpulseJoint | undefined> | null>(null);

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

  useFrame((_, delta) => {
    const { isRunning, cameraMode } = useSimStore.getState();
    const dt = Math.min(delta, 0.05);

    if (isRunning && torsoRef.current) {
      airTimeRef.current += dt;
      const torsoT = torsoRef.current.translation();
      const torsoV = torsoRef.current.linvel();

      // Latch heavy native Rapier damping permanently once the torso lands on
      // asphalt (after the initial launch window). Never un-latches on small hops!
      if (
        !hasLandedRef.current &&
        airTimeRef.current >= GROUND_SCRUB.minAirTimeSec &&
        torsoT.y < GROUND_SCRUB.groundHeightM
      ) {
        hasLandedRef.current = true;
        const limbRefs = [
          torsoRef,
          headRef,
          leftUpperArmRef,
          leftForearmRef,
          rightUpperArmRef,
          rightForearmRef,
          leftThighRef,
          leftShinRef,
          rightThighRef,
          rightShinRef,
        ];

        for (const ref of limbRefs) {
          ref.current?.setLinearDamping(GROUND_SCRUB.linearDamping);
          ref.current?.setAngularDamping(GROUND_SCRUB.angularDamping);
        }
      }

      // Mini-Euphoria Active Ragdoll Reflexes (brace -> protect -> writhe -> relax)
      const reflex = computeEuphoriaReflex({
        elapsedSec: airTimeRef.current,
        impactForceKn,
        mass,
        neckBroken: broken.neck,
        torsoY: torsoT.y,
        torsoVy: torsoV.y,
        hasLanded: hasLandedRef.current,
      });

      const massScale = mass / 30;
      // Rapier's default motor model is AccelerationBased => stiffness/damping are
      // MASS-INDEPENDENT (verified headless: child and adult track identically),
      // so we pass them through untouched. Impulses below DO scale with body size.
      const stiff = reflex.stiffness;
      const damp = reflex.damping;
      // Torque impulses must scale with rotational inertia ~ mass * length^2
      const inertiaScale = massScale * s * s;

      // Drive unbroken elbow & knee hinge motors inside Rapier's solver
      leftElbowJoint.current?.current?.configureMotorPosition(
        reflex.leftElbowTargetRad,
        stiff,
        damp,
      );
      rightElbowJoint.current?.current?.configureMotorPosition(
        reflex.rightElbowTargetRad,
        stiff,
        damp,
      );
      leftKneeJoint.current?.current?.configureMotorPosition(
        reflex.leftKneeTargetRad,
        stiff,
        damp,
      );
      rightKneeJoint.current?.current?.configureMotorPosition(
        reflex.rightKneeTargetRad,
        stiff,
        damp,
      );

      // Catch-Fall Brace: forearms reach down/forward while descending
      if (reflex.reachDownForce > 0) {
        const imp = reflex.reachDownForce * dt * massScale;
        if (!broken.leftShoulder && !broken.leftElbow) {
          leftForearmRef.current?.applyImpulse(
            { x: 0, y: -imp, z: -imp * 0.35 },
            true,
          );
        }
        if (!broken.rightShoulder && !broken.rightElbow) {
          rightForearmRef.current?.applyImpulse(
            { x: 0, y: -imp, z: -imp * 0.35 },
            true,
          );
        }
      }

      // Protect Head / Curl: pull unbroken forearms toward the head/chest
      if (reflex.protectHeadForce > 0 && headRef.current) {
        const ht = headRef.current.translation();
        tempHeadPos.set(ht.x, ht.y, ht.z);
        const pullMag = reflex.protectHeadForce * dt * massScale;

        if (!broken.leftShoulder && !broken.leftElbow && leftForearmRef.current) {
          const lt = leftForearmRef.current.translation();
          tempArmPos.set(lt.x, lt.y, lt.z);
          tempPullDir.copy(tempHeadPos).sub(tempArmPos).normalize();
          leftForearmRef.current.applyImpulse(
            {
              x: tempPullDir.x * pullMag,
              y: tempPullDir.y * pullMag,
              z: tempPullDir.z * pullMag,
            },
            true,
          );
        }
        if (!broken.rightShoulder && !broken.rightElbow && rightForearmRef.current) {
          const rt = rightForearmRef.current.translation();
          tempArmPos.set(rt.x, rt.y, rt.z);
          tempPullDir.copy(tempHeadPos).sub(tempArmPos).normalize();
          rightForearmRef.current.applyImpulse(
            {
              x: tempPullDir.x * pullMag,
              y: tempPullDir.y * pullMag,
              z: tempPullDir.z * pullMag,
            },
            true,
          );
        }
      }

      // Post-Impact Head Writhe (feels alive on the asphalt & in Target POV!)
      const [hrx, hry, hrz] = reflex.headWritheTorque;
      if (!broken.neck && (hrx !== 0 || hry !== 0 || hrz !== 0)) {
        headRef.current?.applyTorqueImpulse(
          {
            x: hrx * dt * massScale,
            y: hry * dt * massScale,
            z: hrz * dt * massScale,
          },
          true,
        );
      }

      // Subtle shoulder/torso shift while writhing on the road
      if (reflex.torsoWritheRoll !== 0) {
        torsoRef.current.applyTorqueImpulse(
          { x: 0, y: 0, z: reflex.torsoWritheRoll * dt * massScale },
          true,
        );
      }

      // Spasm: fast irregular twitches on shoulders, hips, torso and head.
      // Each signal is -1..1; torque impulse = K * signal * inertiaScale * dt.
      const sp = reflex.spasm;
      const jt = (k: number, signal: number) => k * signal * inertiaScale * dt;
      const T = EUPHORIA_TUNING;

      if (!broken.leftShoulder && sp.leftShoulder !== 0) {
        const a = jt(T.shoulderJerkTorque, sp.leftShoulder);
        leftUpperArmRef.current?.applyTorqueImpulse(
          { x: a, y: a * 0.5, z: -a * 0.7 },
          true,
        );
      }
      if (!broken.rightShoulder && sp.rightShoulder !== 0) {
        const a = jt(T.shoulderJerkTorque, sp.rightShoulder);
        rightUpperArmRef.current?.applyTorqueImpulse(
          { x: -a * 0.8, y: -a * 0.5, z: a * 0.7 },
          true,
        );
      }
      if (!broken.leftHip && sp.leftHip !== 0) {
        const a = jt(T.hipJerkTorque, sp.leftHip);
        leftThighRef.current?.applyTorqueImpulse(
          { x: -a * 0.9, y: 0, z: a * 0.5 },
          true,
        );
      }
      if (!broken.rightHip && sp.rightHip !== 0) {
        const a = jt(T.hipJerkTorque, sp.rightHip);
        rightThighRef.current?.applyTorqueImpulse(
          { x: a * 0.75, y: 0, z: -a * 0.5 },
          true,
        );
      }
      if (sp.torsoArch !== 0 || sp.torsoTwist !== 0) {
        // Arch = pitch around X (back arches / curls), twist = rotate around Y
        torsoRef.current.applyTorqueImpulse(
          {
            x: jt(T.torsoJerkTorque, sp.torsoArch),
            y: jt(T.torsoJerkTorque * 0.6, sp.torsoTwist),
            z: 0,
          },
          true,
        );
      }
      if (!broken.neck && (sp.headX !== 0 || sp.headY !== 0 || sp.headZ !== 0)) {
        headRef.current?.applyTorqueImpulse(
          {
            x: jt(T.headJerkTorque, sp.headX),
            y: jt(T.headJerkTorque * 1.2, sp.headY),
            z: jt(T.headJerkTorque, sp.headZ),
          },
          true,
        );
      }

      // Weak left-arm curl/lift off the floor before fading out (Mocap Clip 1, 0:04)
      if (
        reflex.armLiftForce > 0 &&
        !broken.leftShoulder &&
        !broken.leftElbow
      ) {
        leftForearmRef.current?.applyImpulse(
          { x: 0, y: reflex.armLiftForce * dt * massScale, z: 0 },
          true,
        );
      }
    }

    if (!isTargetPovHost || cameraMode !== 'target') return;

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
        ccd
        colliders={false}
        linearDamping={RAGDOLL_PHYSICS.linearDamping}
        angularDamping={RAGDOLL_PHYSICS.angularDamping}
        additionalSolverIterations={6}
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

      {/* Rounded head with BallCollider so it rolls naturally onto its side */}
      <RigidBody
        ref={headRef}
        position={addOffset(position, parts.head.offset)}
        ccd
        colliders={false}
        linearDamping={RAGDOLL_PHYSICS.linearDamping}
        angularDamping={RAGDOLL_PHYSICS.angularDamping}
      >
        <BallCollider
          args={[headRadius]}
          mass={mass * 0.14}
          friction={RAGDOLL_PHYSICS.friction}
          restitution={RAGDOLL_PHYSICS.restitution}
        />
        <mesh castShadow>
          <icosahedronGeometry args={[headRadius, 1]} />
          <meshStandardMaterial color="#fdba74" flatShading />
        </mesh>
      </RigidBody>

      <RigidBody
        ref={leftUpperArmRef}
        position={addOffset(position, parts.leftUpperArm.offset)}
        ccd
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
        ccd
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
        ccd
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
        ccd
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
        ccd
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
        ccd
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
        ccd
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
        ccd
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
          jointHolderRef={leftElbowJoint}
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
          jointHolderRef={rightElbowJoint}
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
          jointHolderRef={leftKneeJoint}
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
          jointHolderRef={rightKneeJoint}
        />
      )}
    </group>
  );
}
