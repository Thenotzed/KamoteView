/**
 * Core data shapes for KamoteView.
 * Convention: 1 Three.js unit = 1 meter.
 *   X = left (-) / right (+) across lanes
 *   Y = up (+) / down (-)
 *   Z = backward (+) / forward (-) down the road
 */

export type AppScreen = 'title' | 'simulator';

export type CameraMode = 'orbit' | 'dashcam' | 'target';

export type RoadPresetId =
  | 'barangay_2lane'
  | 'provincial_2lane'
  | 'national_highway_4lane'
  | 'city_avenue_6lane';

/** All supported road entities in KamoteView. */
export type EntityKind =
  | 'sedan'
  | 'scooter'
  | 'motorcycle_tmx'
  | 'tricycle_commuter'
  | 'tricycle_cargo'
  | 'ebike'
  | 'suv'
  | 'van'
  | 'truck'
  | 'pedestrian'
  | 'child'
  | 'dog'
  | 'goat'
  | 'barrier';

export interface EntityPreset {
  label: string;
  /** Dimensions in meters: [width (X), height (Y), length (Z)] */
  size: [number, number, number];
  /** Mass in kilograms (used by Rapier physics) */
  mass: number;
  color: string;
  /** Default forward speed in meters per second (10 m/s = 36 km/h) */
  defaultSpeed: number;
}

export interface RoadConfig {
  laneCount: number;
  laneWidth: number;
  roadLength: number;
}

export interface RoadPreset extends RoadConfig {
  id: RoadPresetId;
  name: string;
  description: string;
}

export interface ScenarioPreset {
  id: string;
  title: string;
  description: string;
  roadId: RoadPresetId;
  vehicle: EntityKind;
  target: EntityKind;
  speedKmh: number;
}

export interface SimEntity {
  id: string;
  kind: EntityKind;
  /** Starting world position [x, y, z] in meters */
  startPosition: [number, number, number];
  /** Forward speed in m/s (0 for stationary obstacles) */
  speed: number;
  /** If true, the dashcam attaches to this entity's windshield */
  isDashcamHost?: boolean;
  /** If true, Target POV tracks this entity's head (including ragdoll tumble) */
  isTargetPovHost?: boolean;
}

export type DriverStatus = 'ready' | 'cruising' | 'braking' | 'stopped';

export interface ImpactReport {
  attackerLabel: string;
  targetLabel: string;
  attackerMass: number;
  targetMass: number;
  closingSpeedKmh: number;
  momentumSpeedDropKmh: number;
  impactEnergyKj: number;
  peakForceKn: number;
  targetPeakG: number;
  attackerCrumplePct: number;
  targetCrumplePct: number;
  estBrakingMeters: number;
}
