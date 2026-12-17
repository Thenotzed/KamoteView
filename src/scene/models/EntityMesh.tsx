import type { EntityKind } from '../../types/simulation';
import { SedanMesh } from './SedanMesh';
import { ScooterMesh, TmxMesh } from './BikeMeshes';
import { CargoTricycleMesh, CommuterTricycleMesh } from './TricycleMeshes';
import { TruckMesh } from './TruckMesh';
import { HumanMesh } from './HumanMesh';

interface EntityMeshProps {
  kind: EntityKind;
  size: [number, number, number];
  color: string;
  /** Structural crumple factor [0..1] applied after a crash */
  crumple?: number;
}

const ORGANIC_KINDS = new Set<EntityKind>([
  'child',
  'pedestrian',
  'dog',
  'goat',
]);

function renderModel(
  kind: EntityKind,
  size: [number, number, number],
  color: string,
) {
  switch (kind) {
    case 'sedan':
      return <SedanMesh size={size} color={color} />;
    case 'scooter':
      return <ScooterMesh size={size} color={color} />;
    case 'motorcycle_tmx':
      return <TmxMesh size={size} color={color} />;
    case 'tricycle_commuter':
      return <CommuterTricycleMesh size={size} color={color} />;
    case 'tricycle_cargo':
      return <CargoTricycleMesh size={size} color={color} />;
    case 'truck':
      return <TruckMesh size={size} color={color} />;
    case 'child':
    case 'pedestrian':
      return <HumanMesh height={size[1]} color={color} />;
    default:
      return (
        <mesh castShadow receiveShadow>
          <boxGeometry args={size} />
          <meshStandardMaterial color={color} flatShading />
        </mesh>
      );
  }
}

/**
 * Selects the visual mesh for each EntityKind and applies low-poly chassis
 * crumpling for vehicles/barriers without altering Rapier's collider.
 */
export function EntityMesh({
  kind,
  size,
  color,
  crumple = 0,
}: EntityMeshProps) {
  const model = renderModel(kind, size, color);

  if (crumple <= 0 || ORGANIC_KINDS.has(kind)) {
    return model;
  }

  return (
    <group
      scale={[1 + crumple * 0.1, 1 + crumple * 0.06, 1 - crumple * 0.32]}
      rotation={[crumple * 0.06, 0, crumple * 0.04]}
    >
      {model}
    </group>
  );
}
