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
}

/**
 * Selects the visual mesh for each EntityKind.
 * Completely independent of Rapier physics colliders.
 */
export function EntityMesh({ kind, size, color }: EntityMeshProps) {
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
          <meshStandardMaterial color={color} />
        </mesh>
      );
  }
}
