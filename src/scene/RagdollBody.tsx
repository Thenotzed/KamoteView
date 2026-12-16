import { useEffect, useMemo, useRef } from 'react';
import { RigidBody, useSphericalJoint, type RapierRigidBody } from '@react-three/rapier';
import { getHumanPartLayout } from './models/HumanMesh';

interface RagdollBodyProps {
  position: [number, number, number];
  initialVelocity: [number, number, number];
  height: number;
  mass: number;
  color: string;
}

function addOffset(
  base: [number, number, number],
  offset: [number, number, number],
): [number, number, number] {
  return [base[0] + offset[0], base[1] + offset[1], base[2] + offset[2]];
}

/**
 * 6-limb jointed ragdoll spawned the instant a vehicle hits a child/pedestrian.
 * Uses spherical (ball-and-socket) joints so arms, legs, and head flop realistically.
 */
export function RagdollBody({
  position,
  initialVelocity,
  height,
  mass,
  color,
}: RagdollBodyProps) {
  const parts = useMemo(() => getHumanPartLayout(height), [height]);
  const s = height / 1.2;

  const torsoRef = useRef<RapierRigidBody>(null!);
  const headRef = useRef<RapierRigidBody>(null!);
  const leftArmRef = useRef<RapierRigidBody>(null!);
  const rightArmRef = useRef<RapierRigidBody>(null!);
  const leftLegRef = useRef<RapierRigidBody>(null!);
  const rightLegRef = useRef<RapierRigidBody>(null!);

  // Neck joint
  useSphericalJoint(torsoRef, headRef, [
    [0, parts.torso.size[1] / 2 + 0.02 * s, 0],
    [0, -parts.head.size[1] / 2 - 0.02 * s, 0],
  ]);

  // Left & right shoulder joints
  useSphericalJoint(torsoRef, leftArmRef, [
    [-parts.torso.size[0] / 2 - 0.02 * s, parts.torso.size[1] * 0.38, 0],
    [0, parts.leftArm.size[1] / 2, 0],
  ]);
  useSphericalJoint(torsoRef, rightArmRef, [
    [parts.torso.size[0] / 2 + 0.02 * s, parts.torso.size[1] * 0.38, 0],
    [0, parts.rightArm.size[1] / 2, 0],
  ]);

  // Left & right hip joints
  useSphericalJoint(torsoRef, leftLegRef, [
    [-0.09 * s, -parts.torso.size[1] / 2 - 0.02 * s, 0],
    [0, parts.leftLeg.size[1] / 2, 0],
  ]);
  useSphericalJoint(torsoRef, rightLegRef, [
    [0.09 * s, -parts.torso.size[1] / 2 - 0.02 * s, 0],
    [0, parts.rightLeg.size[1] / 2, 0],
  ]);

  // Transfer crash momentum to every limb on mount + give torso an impact tumble
  useEffect(() => {
    const [vx, vy, vz] = initialVelocity;
    const limbs = [
      torsoRef.current,
      headRef.current,
      leftArmRef.current,
      rightArmRef.current,
      leftLegRef.current,
      rightLegRef.current,
    ];

    for (const limb of limbs) {
      limb?.setLinvel({ x: vx, y: vy, z: vz }, true);
    }
    torsoRef.current?.setAngvel({ x: 5, y: 2.5, z: -3 }, true);
  }, [initialVelocity]);

  return (
    <group>
      <RigidBody
        ref={torsoRef}
        position={addOffset(position, parts.torso.offset)}
        mass={mass * 0.45}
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
        mass={mass * 0.15}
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
        ref={leftArmRef}
        position={addOffset(position, parts.leftArm.offset)}
        mass={mass * 0.08}
        colliders="cuboid"
        linearDamping={0.25}
        angularDamping={0.35}
      >
        <mesh castShadow>
          <boxGeometry args={parts.leftArm.size} />
          <meshStandardMaterial color={color} />
        </mesh>
      </RigidBody>

      <RigidBody
        ref={rightArmRef}
        position={addOffset(position, parts.rightArm.offset)}
        mass={mass * 0.08}
        colliders="cuboid"
        linearDamping={0.25}
        angularDamping={0.35}
      >
        <mesh castShadow>
          <boxGeometry args={parts.rightArm.size} />
          <meshStandardMaterial color={color} />
        </mesh>
      </RigidBody>

      <RigidBody
        ref={leftLegRef}
        position={addOffset(position, parts.leftLeg.offset)}
        mass={mass * 0.12}
        colliders="cuboid"
        linearDamping={0.25}
        angularDamping={0.35}
      >
        <mesh castShadow>
          <boxGeometry args={parts.leftLeg.size} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
      </RigidBody>

      <RigidBody
        ref={rightLegRef}
        position={addOffset(position, parts.rightLeg.offset)}
        mass={mass * 0.12}
        colliders="cuboid"
        linearDamping={0.25}
        angularDamping={0.35}
      >
        <mesh castShadow>
          <boxGeometry args={parts.rightLeg.size} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
      </RigidBody>
    </group>
  );
}
