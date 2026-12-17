export interface HumanPartSpec {
  size: [number, number, number];
  /** Offset relative to the human bounding-box center [0, 0, 0] */
  offset: [number, number, number];
}

export interface HumanLayout {
  head: HumanPartSpec;
  torso: HumanPartSpec;
  leftUpperArm: HumanPartSpec;
  leftForearm: HumanPartSpec;
  rightUpperArm: HumanPartSpec;
  rightForearm: HumanPartSpec;
  leftThigh: HumanPartSpec;
  leftShin: HumanPartSpec;
  rightThigh: HumanPartSpec;
  rightShin: HumanPartSpec;
}

/**
 * Shared 10-part articulated proportions scaled from entity height (1.2m = child).
 * Small 2-3cm gaps between segments prevent Rapier collider overlap on spawn.
 */
export function getHumanPartLayout(height: number): HumanLayout {
  const s = height / 1.2;

  return {
    head: { size: [0.22 * s, 0.22 * s, 0.22 * s], offset: [0, 0.42 * s, 0] },
    torso: { size: [0.3 * s, 0.4 * s, 0.18 * s], offset: [0, 0.08 * s, 0] },
    leftUpperArm: {
      size: [0.1 * s, 0.19 * s, 0.1 * s],
      offset: [-0.22 * s, 0.17 * s, 0],
    },
    leftForearm: {
      size: [0.09 * s, 0.18 * s, 0.09 * s],
      offset: [-0.22 * s, -0.04 * s, 0],
    },
    rightUpperArm: {
      size: [0.1 * s, 0.19 * s, 0.1 * s],
      offset: [0.22 * s, 0.17 * s, 0],
    },
    rightForearm: {
      size: [0.09 * s, 0.18 * s, 0.09 * s],
      offset: [0.22 * s, -0.04 * s, 0],
    },
    leftThigh: {
      size: [0.12 * s, 0.21 * s, 0.13 * s],
      offset: [-0.09 * s, -0.25 * s, 0],
    },
    leftShin: {
      size: [0.11 * s, 0.21 * s, 0.12 * s],
      offset: [-0.09 * s, -0.49 * s, 0],
    },
    rightThigh: {
      size: [0.12 * s, 0.21 * s, 0.13 * s],
      offset: [0.09 * s, -0.25 * s, 0],
    },
    rightShin: {
      size: [0.11 * s, 0.21 * s, 0.12 * s],
      offset: [0.09 * s, -0.49 * s, 0],
    },
  };
}

interface HumanMeshProps {
  height: number;
  color: string;
}

/**
 * Standing 10-part block-limb human (used for child and pedestrian before impact).
 */
export function HumanMesh({ height, color }: HumanMeshProps) {
  const parts = getHumanPartLayout(height);

  return (
    <group>
      <mesh position={parts.head.offset} castShadow>
        <icosahedronGeometry args={[parts.head.size[0] * 0.56, 1]} />
        <meshStandardMaterial color="#fdba74" flatShading />
      </mesh>
      <mesh position={parts.torso.offset} castShadow>
        <boxGeometry args={parts.torso.size} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
      <mesh position={parts.leftUpperArm.offset} castShadow>
        <boxGeometry args={parts.leftUpperArm.size} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
      <mesh position={parts.leftForearm.offset} castShadow>
        <boxGeometry args={parts.leftForearm.size} />
        <meshStandardMaterial color="#fdba74" flatShading />
      </mesh>
      <mesh position={parts.rightUpperArm.offset} castShadow>
        <boxGeometry args={parts.rightUpperArm.size} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
      <mesh position={parts.rightForearm.offset} castShadow>
        <boxGeometry args={parts.rightForearm.size} />
        <meshStandardMaterial color="#fdba74" flatShading />
      </mesh>
      <mesh position={parts.leftThigh.offset} castShadow>
        <boxGeometry args={parts.leftThigh.size} />
        <meshStandardMaterial color="#1e293b" flatShading />
      </mesh>
      <mesh position={parts.leftShin.offset} castShadow>
        <boxGeometry args={parts.leftShin.size} />
        <meshStandardMaterial color="#334155" flatShading />
      </mesh>
      <mesh position={parts.rightThigh.offset} castShadow>
        <boxGeometry args={parts.rightThigh.size} />
        <meshStandardMaterial color="#1e293b" flatShading />
      </mesh>
      <mesh position={parts.rightShin.offset} castShadow>
        <boxGeometry args={parts.rightShin.size} />
        <meshStandardMaterial color="#334155" flatShading />
      </mesh>
    </group>
  );
}
