/**
 * Core data shapes for KamoteView.
 * Convention: 1 Three.js unit = 1 meter.
 *   X = left (-) / right (+) across lanes
 *   Y = up (+) / down (-)
 *   Z = backward (+) / forward (-) down the road
 */

export type CameraMode = 'orbit' | 'dashcam';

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

export interface SimEntity {
  id: string;
  kind: EntityKind;
  /** Starting world position [x, y, z] in meters */
  startPosition: [number, number, number];
  /** Forward speed in m/s (0 for stationary obstacles) */
  speed: number;
  /** If true, the dashcam attaches to this entity's windshield */
  isDashcamHost?: boolean;
}
