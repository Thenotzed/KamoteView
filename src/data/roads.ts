import type { EntityKind, RoadPreset, RoadPresetId, ScenarioPreset } from '../types/simulation';

/** Road configurations modeled after common Philippine road types. */
export const ROAD_PRESETS: Record<RoadPresetId, RoadPreset> = {
  barangay_2lane: {
    id: 'barangay_2lane',
    name: 'Barangay Street (2-Lane)',
    description: 'Narrow residential street with tight sightlines',
    laneCount: 2,
    laneWidth: 3.0,
    roadLength: 100,
  },
  provincial_2lane: {
    id: 'provincial_2lane',
    name: 'Provincial Highway (2-Lane)',
    description: 'Wide rural road with fast overtaking & stray animals',
    laneCount: 2,
    laneWidth: 3.6,
    roadLength: 180,
  },
  national_highway_4lane: {
    id: 'national_highway_4lane',
    name: 'National Highway (4-Lane)',
    description: 'High-speed 4-lane highway with U-turn & truck hazards',
    laneCount: 4,
    laneWidth: 3.5,
    roadLength: 160,
  },
  city_avenue_6lane: {
    id: 'city_avenue_6lane',
    name: 'Metro Avenue (6-Lane)',
    description: 'Wide urban boulevard with heavy multi-lane weaving',
    laneCount: 6,
    laneWidth: 3.5,
    roadLength: 180,
  },
};

export const DRIVABLE_VEHICLES: EntityKind[] = [
  'sedan',
  'scooter',
  'motorcycle_tmx',
  'tricycle_commuter',
  'tricycle_cargo',
  'ebike',
  'suv',
  'van',
  'truck',
];

export const ALL_TARGETS: EntityKind[] = [
  'child',
  'pedestrian',
  'tricycle_commuter',
  'scooter',
  'goat',
  'dog',
  'barrier',
  'sedan',
  'motorcycle_tmx',
  'tricycle_cargo',
  'ebike',
  'suv',
  'van',
  'truck',
];

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'child-crossing',
    title: 'Child Crossing',
    description: 'Residential street surprise crossing ahead',
    roadId: 'barangay_2lane',
    vehicle: 'sedan',
    target: 'child',
    speedKmh: 45,
  },
  {
    id: 'highway-uturn',
    title: 'Blind U-Turn',
    description: 'Scooter meets a slow tricycle on a 4-lane highway',
    roadId: 'national_highway_4lane',
    vehicle: 'scooter',
    target: 'tricycle_commuter',
    speedKmh: 55,
  },
  {
    id: 'truck-brake-fail',
    title: 'Truck Brake Failure',
    description: 'Heavy closed-van truck bearing down on traffic',
    roadId: 'national_highway_4lane',
    vehicle: 'truck',
    target: 'sedan',
    speedKmh: 65,
  },
  {
    id: 'provincial-goat',
    title: 'Stray Livestock',
    description: 'TMX rider encounters a goat on a provincial road',
    roadId: 'provincial_2lane',
    vehicle: 'motorcycle_tmx',
    target: 'goat',
    speedKmh: 60,
  },
  {
    id: 'unmarked-barrier',
    title: 'Unmarked Roadwork',
    description: 'Fast SUV approaches a barrier on Metro Avenue',
    roadId: 'city_avenue_6lane',
    vehicle: 'suv',
    target: 'barrier',
    speedKmh: 70,
  },
];
