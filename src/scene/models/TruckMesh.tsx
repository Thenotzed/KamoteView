import type { ModelProps } from './SedanMesh';

/**
 * Medium closed-van cargo truck (Isuzu Elf / Canter style):
 * flat cab-over-engine front cab (-Z) + tall cargo box ("kaha") behind (+Z).
 */
export function TruckMesh({ size, color }: ModelProps) {
  const [w, h, l] = size;
  const groundY = -h / 2;
  const wheelR = 0.46;
  const wheelW = 0.28;

  const cabLength = l * 0.26;
  const boxLength = l * 0.7;

  return (
    <group>
      {/* Chassis rail */}
      <mesh position={[0, groundY + 0.62, 0]} castShadow>
        <boxGeometry args={[w * 0.82, 0.24, l * 0.94]} />
        <meshStandardMaterial color="#1e293b" flatShading />
      </mesh>

      {/* Cab-over-engine front cab (-Z) */}
      <mesh position={[0, groundY + 1.48, -l / 2 + cabLength / 2]} castShadow receiveShadow>
        <boxGeometry args={[w * 0.92, 1.5, cabLength]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>

      {/* Wide cab windshield */}
      <mesh position={[0, groundY + 1.72, -l / 2 + 0.01]}>
        <boxGeometry args={[w * 0.82, 0.62, 0.06]} />
        <meshStandardMaterial color="#0f172a" flatShading />
      </mesh>

      {/* Front bumper */}
      <mesh position={[0, groundY + 0.68, -l / 2 - 0.02]}>
        <boxGeometry args={[w * 0.95, 0.24, 0.12]} />
        <meshStandardMaterial color="#334155" flatShading />
      </mesh>

      {/* Tall boxy cargo box ("kaha") */}
      <mesh position={[0, groundY + 1.82, l / 2 - boxLength / 2]} castShadow receiveShadow>
        <boxGeometry args={[w, 2.15, boxLength]} />
        <meshStandardMaterial color="#e2e8f0" flatShading />
      </mesh>

      {/* Headlights (-Z) */}
      {[-w * 0.36, w * 0.36].map((x, idx) => (
        <mesh key={`hl-${idx}`} position={[x, groundY + 0.92, -l / 2 - 0.01]}>
          <boxGeometry args={[0.26, 0.16, 0.04]} />
          <meshStandardMaterial color="#fde047" emissive="#facc15" emissiveIntensity={0.6} flatShading />
        </mesh>
      ))}

      {/* Taillights (+Z) */}
      {[-w * 0.38, w * 0.38].map((x, idx) => (
        <mesh key={`tl-${idx}`} position={[x, groundY + 0.7, l / 2 + 0.01]}>
          <boxGeometry args={[0.26, 0.14, 0.04]} />
          <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={0.5} flatShading />
        </mesh>
      ))}

      {/* 4 heavy wheels */}
      {[
        [-w / 2 + 0.1, -l * 0.33],
        [w / 2 - 0.1, -l * 0.33],
        [-w / 2 + 0.1, l * 0.28],
        [w / 2 - 0.1, l * 0.28],
      ].map(([x, z], idx) => (
        <mesh
          key={`wh-${idx}`}
          position={[x, groundY + wheelR, z]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
        >
          <cylinderGeometry args={[wheelR, wheelR, wheelW, 12]} />
          <meshStandardMaterial color="#111827" flatShading />
        </mesh>
      ))}
    </group>
  );
}
