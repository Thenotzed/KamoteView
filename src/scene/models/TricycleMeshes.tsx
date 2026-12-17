import type { ModelProps } from './SedanMesh';
import { TmxMesh } from './BikeMeshes';

/**
 * Toda-style commuter tricycle: TMX bike on the left (-X)
 * joined to a roofed passenger sidecar cab on the right (+X).
 */
export function CommuterTricycleMesh({ size, color }: ModelProps) {
  const [w, h, l] = size;
  const groundY = -h / 2;
  const sidecarX = 0.42;
  const wheelR = 0.26;

  return (
    <group>
      {/* Left-side TMX motorcycle */}
      <group position={[-0.42, -0.22, 0]}>
        <TmxMesh size={[0.7, 1.2, l * 0.92]} color={color} />
      </group>

      {/* Connecting chassis crossbars */}
      <mesh position={[0, groundY + 0.28, 0.1]} castShadow>
        <boxGeometry args={[w * 0.65, 0.08, 0.9]} />
        <meshStandardMaterial color="#334155" flatShading />
      </mesh>

      {/* Sidecar lower passenger tub */}
      <mesh position={[sidecarX, groundY + 0.56, 0.08]} castShadow receiveShadow>
        <boxGeometry args={[0.78, 0.58, 1.38]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>

      {/* Sidecar windshield */}
      <mesh position={[sidecarX, groundY + 1.05, -0.45]}>
        <boxGeometry args={[0.72, 0.42, 0.08]} />
        <meshStandardMaterial color="#93c5fd" transparent opacity={0.7} flatShading />
      </mesh>

      {/* Sidecar canopy roof */}
      <mesh position={[sidecarX, groundY + 1.44, 0.08]} castShadow>
        <boxGeometry args={[0.84, 0.08, 1.46]} />
        <meshStandardMaterial color="#1e293b" flatShading />
      </mesh>

      {/* Roof support pillars */}
      {[
        [sidecarX - 0.34, 0.68],
        [sidecarX + 0.34, 0.68],
      ].map(([x, z], idx) => (
        <mesh key={idx} position={[x, groundY + 1.12, z]}>
          <boxGeometry args={[0.06, 0.62, 0.06]} />
          <meshStandardMaterial color="#475569" flatShading />
        </mesh>
      ))}

      {/* 3rd outer sidecar wheel (+X) */}
      <mesh
        position={[w / 2 - 0.08, groundY + wheelR, 0.22]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow
      >
        <cylinderGeometry args={[wheelR, wheelR, 0.14, 12]} />
        <meshStandardMaterial color="#111827" flatShading />
      </mesh>
    </group>
  );
}

/**
 * Cargo / Kolong-kolong hauling tricycle: TMX bike on the left (-X)
 * joined to a wide open flatbed cargo tray with low side rails on the right (+X).
 */
export function CargoTricycleMesh({ size, color }: ModelProps) {
  const [w, h, l] = size;
  const groundY = -h / 2;
  const bedX = 0.38;
  const wheelR = 0.28;

  return (
    <group>
      {/* Left-side hauling motorcycle */}
      <group position={[-0.46, -0.05, 0]}>
        <TmxMesh size={[0.7, 1.2, l * 0.9]} color="#dc2626" />
      </group>

      {/* Connecting chassis crossbars */}
      <mesh position={[0, groundY + 0.3, 0.05]} castShadow>
        <boxGeometry args={[w * 0.65, 0.1, 1.0]} />
        <meshStandardMaterial color="#334155" flatShading />
      </mesh>

      {/* Flatbed cargo floor */}
      <mesh position={[bedX, groundY + 0.44, 0.06]} castShadow receiveShadow>
        <boxGeometry args={[0.92, 0.12, 1.65]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>

      {/* Front & side low cargo railings */}
      <mesh position={[bedX, groundY + 0.64, -0.72]} castShadow>
        <boxGeometry args={[0.92, 0.3, 0.08]} />
        <meshStandardMaterial color="#475569" flatShading />
      </mesh>
      {[bedX - 0.42, bedX + 0.42].map((x, idx) => (
        <mesh key={idx} position={[x, groundY + 0.64, 0.06]} castShadow>
          <boxGeometry args={[0.08, 0.3, 1.65]} />
          <meshStandardMaterial color="#475569" flatShading />
        </mesh>
      ))}

      {/* 3rd outer cargo wheel (+X) */}
      <mesh
        position={[w / 2 - 0.08, groundY + wheelR, 0.25]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow
      >
        <cylinderGeometry args={[wheelR, wheelR, 0.16, 12]} />
        <meshStandardMaterial color="#111827" flatShading />
      </mesh>
    </group>
  );
}
