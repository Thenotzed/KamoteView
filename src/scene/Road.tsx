import { RigidBody } from '@react-three/rapier';
import { useSimStore } from '../store/useSimStore';

/**
 * Renders the asphalt road and lane markings based on `road` config in Zustand.
 * Wrapped in a fixed RigidBody so physics vehicles drive on top of it instead of falling.
 */
export function Road() {
  const { laneCount, laneWidth, roadLength } = useSimStore((s) => s.road);
  const totalWidth = laneCount * laneWidth;

  // Generate X positions and colors for dividers between adjacent lanes.
  // Center divider is yellow; additional multi-lane dividers are crisp white.
  const dividers: Array<{ x: number; color: string }> = [];
  for (let i = 1; i < laneCount; i++) {
    const isCenter = i === laneCount / 2;
    dividers.push({
      x: -totalWidth / 2 + i * laneWidth,
      color: isCenter ? '#facc15' : '#cbd5e1',
    });
  }

  return (
    <group>
      {/* Static ground collider: top surface sits right at Y = 0 */}
      <RigidBody type="fixed" name="road" friction={1.1} restitution={0}>
        <mesh position={[0, -0.25, 0]} receiveShadow>
          <boxGeometry args={[totalWidth + 6, 0.5, roadLength]} />
          <meshStandardMaterial color="#1f2937" flatShading />
        </mesh>
      </RigidBody>

      {/* Road asphalt visual plane slightly above ground */}
      <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[totalWidth, roadLength]} />
        <meshStandardMaterial color="#334155" flatShading />
      </mesh>

      {/* Outer solid white edge lines */}
      {[-totalWidth / 2 + 0.1, totalWidth / 2 - 0.1].map((x, idx) => (
        <mesh key={idx} position={[x, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.15, roadLength]} />
          <meshStandardMaterial color="#e2e8f0" flatShading />
        </mesh>
      ))}

      {/* Inner lane divider lines */}
      {dividers.map((div, idx) => (
        <mesh key={idx} position={[div.x, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.12, roadLength]} />
          <meshStandardMaterial color={div.color} flatShading />
        </mesh>
      ))}
    </group>
  );
}
