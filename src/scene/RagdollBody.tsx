import { useEffect, useMemo, useRef, type RefObject } from 'react';
import {
  RigidBody,
  useRevoluteJoint,
  useSphericalJoint,
  type RapierRigidBody,
} from '@react-three/rapier';
import { computeRagdollSpin, getBrokenJoints } from '../physics/ragdollMath';
import { getHumanPartLayout } from './models/HumanMesh';

interface RagdollBodyProps {
  position: [number, number, number];
  initialVelocity: [number, number, number];
  impactForceKn: number;
  height: number;
  mass: number;
  color: string;
}

type Vec3 = [number, number, number];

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
}: RagdollBodyProps) {
  const parts = useMemo(() => getHumanPartLayout(height), [height]);
  const broken = useMemo(() => getBrokenJoints(impactForceKn), [impactForceKn]);
  const s = height / 1.2;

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

  // Transfer crash momentum to all 10 limbs on spawn + spin the torso
  useEffect(() => {
    const [vx, vy, vz] = initialVelocity;
    const limbs = [
      torsoRef.current,
      headRef.current,
      leftUpperArmRef.current,
      leftForearmRef.current,
      rightUpperArmRef.current,
      rightForearmRef.current,
      leftThighRef.current,
      leftShinRef.current,
      rightThighRef.current,
      rightShinRef.current,
    ];

    for (const limb of limbs) {
      limb?.setLinvel({ x: vx, y: vy, z: vz }, true);
    }

    const [rx, ry, rz] = computeRagdollSpin(impactForceKn);
    torsoRef.current?.setAngvel({ x: rx, y: ry, z: rz }, true);

    // TODO (YOUR TURN #4):
    // When a joint breaks (`broken.leftElbow`, `broken.head`, etc.), apply a fun
    // separation impulse so the detached block pops away from the body!
    // Example:
    //   if (broken.leftElbow) {
    //     leftForearmRef.current?.applyImpulse({ x: -1.5, y: 2.0, z: -1.0 }, true);
    //   }
  }, [initialVelocity, impactForceKn, broken]);

  return (
    <group>
      {/* 10 RigidBody Segments (Boring boilerplate already wired!) */}
      <RigidBody
        ref={torsoRef}
        position={addOffset(position, parts.torso.offset)}
        mass={mass * 0.42}
        colliders="cuboid"
        linearDamping={0.25}
        angularDamping={0.35}
      >
        <mesh castShadow>
          <boxGeometry args={parts.torso.size} />
          <meshStandardMaterial color={color} />
        </mesh>
      </RigidBody>

      <RigidBody
        ref={headRef}
        position={addOffset(position, parts.head.offset)}
        mass={mass * 0.14}
        colliders="cuboid"
        linearDamping={0.25}
        angularDamping={0.35}
      >
        <mesh castShadow>
          <boxGeometry args={parts.head.size} />
          <meshStandardMaterial color="#fdba74" />
        </mesh>
      </RigidBody>

      <RigidBody
        ref={leftUpperArmRef}
        position={addOffset(position, parts.leftUpperArm.offset)}
        mass={mass * 0.05}
        colliders="cuboid"
        linearDamping={0.25}
        angularDamping={0.35}
      >
        <mesh castShadow>
          <boxGeometry args={parts.leftUpperArm.size} />
          <meshStandardMaterial color={color} />
        </mesh>
      </RigidBody>

      <RigidBody
        ref={leftForearmRef}
        position={addOffset(position, parts.leftForearm.offset)}
        mass={mass * 0.04}
        colliders="cuboid"
        linearDamping={0.25}
        angularDamping={0.35}
      >
        <mesh castShadow>
          <boxGeometry args={parts.leftForearm.size} />
          <meshStandardMaterial color="#fdba74" />
        </mesh>
      </RigidBody>

      <RigidBody
        ref={rightUpperArmRef}
        position={addOffset(position, parts.rightUpperArm.offset)}
        mass={mass * 0.05}
        colliders="cuboid"
        linearDamping={0.25}
        angularDamping={0.35}
      >
        <mesh castShadow>
          <boxGeometry args={parts.rightUpperArm.size} />
          <meshStandardMaterial color={color} />
        </mesh>
      </RigidBody>

      <RigidBody
        ref={rightForearmRef}
        position={addOffset(position, parts.rightForearm.offset)}
        mass={mass * 0.04}
        colliders="cuboid"
        linearDamping={0.25}
        angularDamping={0.35}
      >
        <mesh castShadow>
          <boxGeometry args={parts.rightForearm.size} />
          <meshStandardMaterial color="#fdba74" />
        </mesh>
      </RigidBody>

      <RigidBody
        ref={leftThighRef}
        position={addOffset(position, parts.leftThigh.offset)}
        mass={mass * 0.07}
        colliders="cuboid"
        linearDamping={0.25}
        angularDamping={0.35}
      >
        <mesh castShadow>
          <boxGeometry args={parts.leftThigh.size} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
      </RigidBody>

      <RigidBody
        ref={leftShinRef}
        position={addOffset(position, parts.leftShin.offset)}
        mass={mass * 0.06}
        colliders="cuboid"
        linearDamping={0.25}
        angularDamping={0.35}
      >
        <mesh castShadow>
          <boxGeometry args={parts.leftShin.size} />
          <meshStandardMaterial color="#334155" />
        </mesh>
      </RigidBody>

      <RigidBody
        ref={rightThighRef}
        position={addOffset(position, parts.rightThigh.offset)}
        mass={mass * 0.07}
        colliders="cuboid"
        linearDamping={0.25}
        angularDamping={0.35}
      >
        <mesh castShadow>
          <boxGeometry args={parts.rightThigh.size} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
      </RigidBody>

      <RigidBody
        ref={rightShinRef}
        position={addOffset(position, parts.rightShin.offset)}
        mass={mass * 0.06}
        colliders="cuboid"
        linearDamping={0.25}
        angularDamping={0.35}
      >
        <mesh castShadow>
          <boxGeometry args={parts.rightShin.size} />
          <meshStandardMaterial color="#334155" />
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

      {/*
        TODO (YOUR TURN #2): Wire the remaining 3 bending hinge joints!
        Copy the `leftElbow` pattern above for:
          1. rightElbow: rightUpperArmRef -> rightForearmRef (limits: [-2.2, 0])
          2. leftKnee:   leftThighRef     -> leftShinRef     (limits: [0, 2.3] — knees bend backward!)
          3. rightKnee:  rightThighRef    -> rightShinRef    (limits: [0, 2.3])
        Remember to wrap each one in `{!broken.<joint> && (<RevoluteJointLink ... />)}`.
      */}
    </group>
  );
}
