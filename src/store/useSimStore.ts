import { create } from 'zustand';
import { ENTITY_PRESETS } from '../data/presets';
import { ROAD_PRESETS, SCENARIO_PRESETS } from '../data/roads';
import type {
  AppScreen,
  CameraMode,
  DriverStatus,
  EntityKind,
  ImpactReport,
  RoadConfig,
  RoadPresetId,
  SimEntity,
} from '../types/simulation';

/**
 * Helper to compute the center X coordinate of a 0-indexed lane.
 * Example (2 lanes, 3.5m wide): lane 0 -> -1.75m, lane 1 -> +1.75m.
 */
export function getLaneCenterX(laneIndex: number, road: RoadConfig): number {
  const totalWidth = road.laneCount * road.laneWidth;
  return -totalWidth / 2 + road.laneWidth * (laneIndex + 0.5);
}

function makeEntity(
  id: string,
  kind: EntityKind,
  laneIndex: number,
  z: number,
  road: RoadConfig,
  speed = 0,
  isDashcamHost = false,
  isTargetPovHost = false,
): SimEntity {
  const x = getLaneCenterX(laneIndex, road);
  const y = ENTITY_PRESETS[kind].size[1] / 2 + 0.05;
  return {
    id,
    kind,
    startPosition: [x, y, z],
    speed,
    isDashcamHost,
    isTargetPovHost,
  };
}

function buildEntities(
  road: RoadConfig,
  vehicle: EntityKind,
  target: EntityKind,
  speedKmh: number,
): SimEntity[] {
  const activeLane = road.laneCount - 1;
  const speedMs = speedKmh / 3.6;

  return [
    makeEntity('driver-vehicle', vehicle, activeLane, 34, road, speedMs, true),
    makeEntity('target-entity', target, activeLane, 6, road, 0, false, true),
  ];
}

const INITIAL_ROAD_ID: RoadPresetId = 'barangay_2lane';
const INITIAL_ROAD = ROAD_PRESETS[INITIAL_ROAD_ID];
const INITIAL_VEHICLE: EntityKind = 'sedan';
const INITIAL_TARGET: EntityKind = 'child';
const INITIAL_SPEED_KMH = 45;

interface SimState {
  screen: AppScreen;
  cameraMode: CameraMode;
  isRunning: boolean;
  /** Incrementing this forces React to remount physics bodies back at startPosition */
  resetCount: number;
  selectedRoadId: RoadPresetId;
  selectedVehicle: EntityKind;
  selectedTarget: EntityKind;
  vehicleSpeedKmh: number;
  selectedScenarioId: string | null;
  road: RoadConfig;
  entities: SimEntity[];
  lastImpact: ImpactReport | null;
  lastImpactAtMs: number | null;
  liveSpeedKmh: number;
  driverStatus: DriverStatus;

  setCameraMode: (mode: CameraMode) => void;
  toggleCamera: () => void;
  toggleRunning: () => void;
  resetSimulation: () => void;
  selectRoad: (roadId: RoadPresetId) => void;
  selectVehicle: (kind: EntityKind) => void;
  selectTarget: (kind: EntityKind) => void;
  setVehicleSpeedKmh: (kmh: number) => void;
  applyScenario: (scenarioId: string) => void;
  launchSimulation: () => void;
  openTitleScreen: () => void;
  recordImpact: (report: ImpactReport) => void;
  setDriverTelemetry: (speedKmh: number, status: DriverStatus) => void;
}

export const useSimStore = create<SimState>((set) => ({
  screen: 'title',
  cameraMode: 'orbit',
  isRunning: false,
  resetCount: 0,
  selectedRoadId: INITIAL_ROAD_ID,
  selectedVehicle: INITIAL_VEHICLE,
  selectedTarget: INITIAL_TARGET,
  vehicleSpeedKmh: INITIAL_SPEED_KMH,
  selectedScenarioId: 'child-crossing',
  road: INITIAL_ROAD,
  entities: buildEntities(
    INITIAL_ROAD,
    INITIAL_VEHICLE,
    INITIAL_TARGET,
    INITIAL_SPEED_KMH,
  ),
  lastImpact: null,
  lastImpactAtMs: null,
  liveSpeedKmh: INITIAL_SPEED_KMH,
  driverStatus: 'ready',

  setCameraMode: (cameraMode) => set({ cameraMode }),

  toggleCamera: () =>
    set((state) => ({
      cameraMode:
        state.cameraMode === 'orbit'
          ? 'dashcam'
          : state.cameraMode === 'dashcam'
            ? 'target'
            : 'orbit',
    })),

  toggleRunning: () =>
    set((state) => ({
      isRunning: !state.isRunning,
    })),

  resetSimulation: () =>
    set((state) => ({
      isRunning: false,
      resetCount: state.resetCount + 1,
      lastImpact: null,
      lastImpactAtMs: null,
      liveSpeedKmh: state.vehicleSpeedKmh,
      driverStatus: 'ready',
      entities: buildEntities(
        state.road,
        state.selectedVehicle,
        state.selectedTarget,
        state.vehicleSpeedKmh,
      ),
    })),

  selectRoad: (roadId) =>
    set((state) => {
      const road = ROAD_PRESETS[roadId];
      return {
        selectedRoadId: roadId,
        selectedScenarioId: null,
        road,
        isRunning: false,
        resetCount: state.resetCount + 1,
        lastImpact: null,
        lastImpactAtMs: null,
        liveSpeedKmh: state.vehicleSpeedKmh,
        driverStatus: 'ready',
        entities: buildEntities(
          road,
          state.selectedVehicle,
          state.selectedTarget,
          state.vehicleSpeedKmh,
        ),
      };
    }),

  selectVehicle: (kind) =>
    set((state) => {
      const speedKmh = Math.round(ENTITY_PRESETS[kind].defaultSpeed * 3.6);
      return {
        selectedVehicle: kind,
        vehicleSpeedKmh: speedKmh,
        selectedScenarioId: null,
        isRunning: false,
        resetCount: state.resetCount + 1,
        lastImpact: null,
        lastImpactAtMs: null,
        liveSpeedKmh: speedKmh,
        driverStatus: 'ready',
        entities: buildEntities(state.road, kind, state.selectedTarget, speedKmh),
      };
    }),

  selectTarget: (kind) =>
    set((state) => ({
      selectedTarget: kind,
      selectedScenarioId: null,
      isRunning: false,
      resetCount: state.resetCount + 1,
      lastImpact: null,
      lastImpactAtMs: null,
      liveSpeedKmh: state.vehicleSpeedKmh,
      driverStatus: 'ready',
      entities: buildEntities(
        state.road,
        state.selectedVehicle,
        kind,
        state.vehicleSpeedKmh,
      ),
    })),

  setVehicleSpeedKmh: (kmh) =>
    set((state) => ({
      vehicleSpeedKmh: kmh,
      selectedScenarioId: null,
      isRunning: false,
      resetCount: state.resetCount + 1,
      lastImpact: null,
      lastImpactAtMs: null,
      liveSpeedKmh: kmh,
      driverStatus: 'ready',
      entities: buildEntities(
        state.road,
        state.selectedVehicle,
        state.selectedTarget,
        kmh,
      ),
    })),

  applyScenario: (scenarioId) =>
    set((state) => {
      const scenario = SCENARIO_PRESETS.find((s) => s.id === scenarioId);
      if (!scenario) return state;

      const road = ROAD_PRESETS[scenario.roadId];
      return {
        selectedScenarioId: scenario.id,
        selectedRoadId: scenario.roadId,
        selectedVehicle: scenario.vehicle,
        selectedTarget: scenario.target,
        vehicleSpeedKmh: scenario.speedKmh,
        road,
        isRunning: false,
        resetCount: state.resetCount + 1,
        lastImpact: null,
        lastImpactAtMs: null,
        liveSpeedKmh: scenario.speedKmh,
        driverStatus: 'ready',
        entities: buildEntities(
          road,
          scenario.vehicle,
          scenario.target,
          scenario.speedKmh,
        ),
      };
    }),

  launchSimulation: () =>
    set((state) => ({
      screen: 'simulator',
      isRunning: false,
      resetCount: state.resetCount + 1,
      lastImpact: null,
      lastImpactAtMs: null,
      liveSpeedKmh: state.vehicleSpeedKmh,
      driverStatus: 'ready',
    })),

  openTitleScreen: () =>
    set((state) => ({
      screen: 'title',
      isRunning: false,
      resetCount: state.resetCount + 1,
      lastImpact: null,
      lastImpactAtMs: null,
      liveSpeedKmh: state.vehicleSpeedKmh,
      driverStatus: 'ready',
      entities: buildEntities(
        state.road,
        state.selectedVehicle,
        state.selectedTarget,
        state.vehicleSpeedKmh,
      ),
    })),

  recordImpact: (report) =>
    set({ lastImpact: report, lastImpactAtMs: performance.now() }),

  setDriverTelemetry: (speedKmh, status) =>
    set((state) => {
      if (state.liveSpeedKmh === speedKmh && state.driverStatus === status) {
        return state;
      }
      return { liveSpeedKmh: speedKmh, driverStatus: status };
    }),
}));
