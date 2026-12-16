export interface HumanPartSpec {
  size: [number, number, number];
  /** Offset relative to the human bounding-box center [0, 0, 0] */
  offset: [number, number, number];
}

export interface HumanLayout {
  torso: HumanPartSpec;
  head: HumanPartSpec;
  leftArm: HumanPartSpec;
  rightArm: HumanPartSpec;
  leftLeg: HumanPartSpec;
  rightLeg: HumanPartSpec;
}

/**
 * Shared 6-block proportions scaled from entity height (1.2m baseline = child).
 * Both the standing visual mesh and the swap-on-impact ragdoll use this exact layout.
 */
export function getHumanPartLayout(height: number): HumanLayout {
  const s = height / 1.2;

  return {
    torso: { size: [0.3 * s, 0.42 * s, 0.18 * s], offset: [0, 0.04 * s, 0] },
    head: { size: [0.22 * s, 0.22 * s, 0.22 * s], offset: [0, 0.39 * s, 0] },
    leftArm: { size: [0.11 * s, 0.38 * s, 0.12 * s], offset: [-0.23 * s, 0.04 * s, 0] },
    rightArm: { size: [0.11 * s, 0.38 * s, 0.12 * s], offset: [0.23 * s, 0.04 * s, 0] },
    leftLeg: { size: [0.13 * s, 0.4 * s, 0.14 * s], offset: [-0.09 * s, -0.4 * s, 0] },
    rightLeg: { size: [0.13 * s, 0.4 * s, 0.14 * s], offset: [0.09 * s, -0.4 * s, 0] },
  };
}

interface HumanMeshProps {
  height: number;
  color: string;
}

/**
 * Standing block-limb human (used for child and pedestrian before impact).
 */
export function HumanMesh({ height, color }: HumanMeshProps) {
  const parts = getHumanPartLayout(height);

  return (
    <group>
      <mesh position={parts.head.offset} castShadow>
        <boxGeometry args={parts.head.size} />
        <meshStandardMaterial color="#fdba74" />
      </mesh>
      <mesh position={parts.torso.offset} castShadow>
        <boxGeometry args={parts.torso.size} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={parts.leftArm.offset} castShadow>
        <boxGeometry args={parts.leftArm.size} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={parts.rightArm.offset} castShadow>
        <boxGeometry args={parts.rightArm.size} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={parts.leftLeg.offset} castShadow>
        <boxGeometry args={parts.leftLeg.size} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      <mesh position={parts.rightLeg.offset} castShadow>
        <boxGeometry args={parts.rightLeg.size} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
    </group>
  );
}
