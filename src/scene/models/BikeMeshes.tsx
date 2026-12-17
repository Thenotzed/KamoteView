import type { ModelProps } from './SedanMesh';

/**
 * Honda Click–style scooter: smaller wheels, step-through floorboard,
 * wide front leg-shield fairing, and compact seat.
 */
export function ScooterMesh({ size, color }: ModelProps) {
  const [, h, l] = size;
  const wheelR = 0.26;
  const wheelW = 0.14;
  const groundY = -h / 2;

  return (
    <group>
      {/* Wheels */}
      {[-l * 0.34, l * 0.34].map((z, idx) => (
        <mesh
          key={idx}
          position={[0, groundY + wheelR, z]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
        >
          <cylinderGeometry args={[wheelR, wheelR, wheelW, 12]} />
          <meshStandardMaterial color="#111827" flatShading />
        </mesh>
      ))}

      {/* Step-through floorboard */}
      <mesh position={[0, groundY + 0.3, -0.05]} castShadow>
        <boxGeometry args={[0.38, 0.1, l * 0.48]} />
        <meshStandardMaterial color="#1e293b" flatShading />
      </mesh>

      {/* Rear body cowl */}
      <mesh position={[0, groundY + 0.56, l * 0.22]} castShadow>
        <boxGeometry args={[0.42, 0.32, l * 0.42]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>

      {/* Compact seat */}
      <mesh position={[0, groundY + 0.76, l * 0.18]} castShadow>
        <boxGeometry args={[0.32, 0.12, l * 0.36]} />
        <meshStandardMaterial color="#0f172a" flatShading />
      </mesh>

      {/* Wide front leg-shield fairing */}
      <mesh position={[0, groundY + 0.68, -l * 0.28]} rotation={[0.18, 0, 0]} castShadow>
        <boxGeometry args={[0.48, 0.62, 0.32]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>

      {/* Handlebars */}
      <mesh position={[0, groundY + 1.04, -l * 0.25]} castShadow>
        <boxGeometry args={[0.7, 0.08, 0.1]} />
        <meshStandardMaterial color="#1e293b" flatShading />
      </mesh>

      {/* Front headlight (-Z) */}
      <mesh position={[0, groundY + 0.78, -l * 0.42]}>
        <boxGeometry args={[0.24, 0.14, 0.06]} />
        <meshStandardMaterial color="#fde047" emissive="#facc15" emissiveIntensity={0.7} flatShading />
      </mesh>
    </group>
  );
}

/**
 * Honda TMX–style standard motorcycle: taller narrow wheels,
 * raised fuel tank, exposed dark engine block, and flat bench seat.
 */
export function TmxMesh({ size, color }: ModelProps) {
  const [, h, l] = size;
  const wheelR = 0.31;
  const wheelW = 0.12;
  const groundY = -h / 2;

  return (
    <group>
      {/* Taller narrow wheels */}
      {[-l * 0.36, l * 0.36].map((z, idx) => (
        <mesh
          key={idx}
          position={[0, groundY + wheelR, z]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
        >
          <cylinderGeometry args={[wheelR, wheelR, wheelW, 12]} />
          <meshStandardMaterial color="#111827" flatShading />
        </mesh>
      ))}

      {/* Exposed engine & frame block */}
      <mesh position={[0, groundY + 0.45, 0]} castShadow>
        <boxGeometry args={[0.32, 0.36, l * 0.46]} />
        <meshStandardMaterial color="#334155" flatShading />
      </mesh>

      {/* Raised fuel tank */}
      <mesh position={[0, groundY + 0.82, -l * 0.14]} castShadow>
        <boxGeometry args={[0.36, 0.26, 0.56]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>

      {/* Long flat bench seat */}
      <mesh position={[0, groundY + 0.76, l * 0.2]} castShadow>
        <boxGeometry args={[0.3, 0.14, 0.72]} />
        <meshStandardMaterial color="#0f172a" flatShading />
      </mesh>

      {/* Front fork */}
      <mesh position={[0, groundY + 0.68, -l * 0.33]} rotation={[0.28, 0, 0]} castShadow>
        <boxGeometry args={[0.18, 0.72, 0.1]} />
        <meshStandardMaterial color="#94a3b8" flatShading />
      </mesh>

      {/* Handlebars */}
      <mesh position={[0, groundY + 1.04, -l * 0.26]} castShadow>
        <boxGeometry args={[0.74, 0.06, 0.08]} />
        <meshStandardMaterial color="#cbd5e1" flatShading />
      </mesh>

      {/* Classic headlight (-Z) */}
      <mesh position={[0, groundY + 0.88, -l * 0.38]}>
        <boxGeometry args={[0.18, 0.16, 0.12]} />
        <meshStandardMaterial color="#fde047" emissive="#facc15" emissiveIntensity={0.7} flatShading />
      </mesh>
    </group>
  );
}
