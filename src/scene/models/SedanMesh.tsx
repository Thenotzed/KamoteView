export interface ModelProps {
  size: [number, number, number];
  color: string;
}

/**
 * Everyday PH Sedan (Vios-style) low-poly mesh.
 * Origin [0,0,0] = bounding box center; ground = -h/2; front = -Z.
 */
export function SedanMesh({ size, color }: ModelProps) {
  const [w, h, l] = size;
  const wheelR = 0.32;
  const wheelW = 0.22;
  const groundY = -h / 2;
  const wheelY = groundY + wheelR;

  return (
    <group>
      {/* Lower body chassis */}
      <mesh position={[0, groundY + 0.52, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.56, l]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>

      {/* Raised cabin */}
      <mesh position={[0, groundY + 1.05, 0.25]} castShadow receiveShadow>
        <boxGeometry args={[w * 0.84, 0.52, l * 0.48]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>

      {/* Front & rear tinted glass */}
      <mesh position={[0, groundY + 1.06, 0.25]}>
        <boxGeometry args={[w * 0.86, 0.36, l * 0.44]} />
        <meshStandardMaterial color="#0f172a" flatShading />
      </mesh>

      {/* Headlights (-Z) */}
      {[-w * 0.34, w * 0.34].map((x, idx) => (
        <mesh key={`hl-${idx}`} position={[x, groundY + 0.54, -l / 2 - 0.01]}>
          <boxGeometry args={[0.28, 0.14, 0.04]} />
          <meshStandardMaterial color="#fde047" emissive="#facc15" emissiveIntensity={0.6} flatShading />
        </mesh>
      ))}

      {/* Taillights (+Z) */}
      {[-w * 0.34, w * 0.34].map((x, idx) => (
        <mesh key={`tl-${idx}`} position={[x, groundY + 0.56, l / 2 + 0.01]}>
          <boxGeometry args={[0.3, 0.14, 0.04]} />
          <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={0.5} flatShading />
        </mesh>
      ))}

      {/* 4 low-poly wheels */}
      {[
        [-w / 2 + 0.08, -l * 0.32],
        [w / 2 - 0.08, -l * 0.32],
        [-w / 2 + 0.08, l * 0.32],
        [w / 2 - 0.08, l * 0.32],
      ].map(([x, z], idx) => (
        <mesh
          key={`wh-${idx}`}
          position={[x, wheelY, z]}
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
