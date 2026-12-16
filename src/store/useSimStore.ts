import { create } from 'zustand';
import { ENTITY_PRESETS } from '../data/presets';
import type { CameraMode, EntityKind, RoadConfig, SimEntity } from '../types/simulation';

/**
 * Helper to compute the center X coordinate of a 0-indexed lane.
 * Example (2 lanes, 3.5m wide): lane 0 -> -1.75m, lane 1 -> +1.75m.
 */
export function getLaneCenterX(laneIndex: number, road: RoadConfig): number {
  const totalWidth = road.laneCount * road.laneWidth;
  return -totalWidth / 2 + road.laneWidth * (laneIndex + 0.5);
}

const DEFAULT_ROAD: RoadConfig = {
  laneCount: 2,
  laneWidth: 3.5,
  roadLength: 120,
};

function makeEntity(
  id: string,
  kind: EntityKind,
  laneIndex: number,
  z: number,
  road: RoadConfig,
  speed = 0,
  isDashcamHost = false,
): SimEntity {
  const x = getLaneCenterX(laneIndex, road);
  const y = ENTITY_PRESETS[kind].size[1] / 2 + 0.05;
  return {
    id,
    kind,
    startPosition: [x, y, z],
    speed,
    isDashcamHost,
  };
}

function createStarterEntities(road: RoadConfig): SimEntity[] {
  return [
    // Right lane (1): Dashcam sedan -> child ragdoll -> road barrier
    makeEntity('dashcam-sedan', 'sedan', 1, 35, road, 14, true),
    makeEntity('crossing-child', 'child', 1, 8, road, 0),
    makeEntity('road-barrier', 'barrier', 1, -10, road, 0),

    // Left lane (0): Parked PH vehicle lineup to inspect in 3D Orbit
    makeEntity('showcase-scooter', 'scooter', 0, 24, road),
    makeEntity('showcase-tmx', 'motorcycle_tmx', 0, 18, road),
    makeEntity('showcase-toda', 'tricycle_commuter', 0, 11, road),
    makeEntity('showcase-cargo-trike', 'tricycle_cargo', 0, 4, road),
    makeEntity('showcase-truck', 'truck', 0, -6, road),
  ];
}

interface SimState {
  cameraMode: CameraMode;
  isRunning: boolean;
  /** Incrementing this forces React to remount physics bodies back at startPosition */
  resetCount: number;
  road: RoadConfig;
  entities: SimEntity[];

  toggleCamera: () => void;
  toggleRunning: () => void;
  resetSimulation: () => void;

  // TODO (Exercise 2): Add setLaneCount(count: number)
  // TODO (Exercise 3): Add spawnEntity(kind: EntityKind, laneIndex: number, z: number)
}

export const useSimStore = create<SimState>((set) => ({
  cameraMode: 'orbit',
  isRunning: false,
  resetCount: 0,
  road: DEFAULT_ROAD,
  entities: createStarterEntities(DEFAULT_ROAD),

  toggleCamera: () =>
    set((state) => ({
      cameraMode: state.cameraMode === 'orbit' ? 'dashcam' : 'orbit',
    })),

  toggleRunning: () =>
    set((state) => ({
      isRunning: !state.isRunning,
    })),

  resetSimulation: () =>
    set((state) => ({
      isRunning: false,
      resetCount: state.resetCount + 1,
      entities: createStarterEntities(state.road),
    })),
}));
