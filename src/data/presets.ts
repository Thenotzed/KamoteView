import type { EntityKind, EntityPreset } from '../types/simulation';

/**
 * Real-world approximate dimensions (in meters) and masses (in kg).
 * Start with simple boxes while learning movement & physics,
 * then swap in .glb 3D models later.
 */
export const ENTITY_PRESETS: Record<EntityKind, EntityPreset> = {
  sedan: {
    label: 'Sedan',
    size: [1.8, 1.45, 4.5],
    mass: 1300,
    color: '#3b82f6',
    defaultSpeed: 12, // ~43 km/h
  },
  scooter: {
    label: 'Scooter (Click-style)',
    size: [0.75, 1.15, 1.9],
    mass: 120,
    color: '#ef4444',
    defaultSpeed: 13, // ~47 km/h
  },
  motorcycle_tmx: {
    label: 'TMX Motorcycle',
    size: [0.8, 1.2, 2.0],
    mass: 165,
    color: '#a83250',
    defaultSpeed: 15, // ~54 km/h
  },
  tricycle_commuter: {
    label: 'Commuter Tricycle',
    size: [1.65, 1.65, 2.2],
    mass: 320,
    color: '#eab308',
    defaultSpeed: 9, // ~32 km/h
  },
  tricycle_cargo: {
    label: 'Cargo Tricycle',
    size: [1.7, 1.3, 2.3],
    mass: 420,
    color: '#14b8a6',
    defaultSpeed: 8, // ~29 km/h
  },
  ebike: {
    label: 'E-Bike',
    size: [1.0, 1.5, 2.1],
    mass: 140,
    color: '#06b6d4',
    defaultSpeed: 7, // ~25 km/h
  },
  suv: {
    label: 'SUV',
    size: [1.95, 1.85, 4.8],
    mass: 2100,
    color: '#10b981',
    defaultSpeed: 13, // ~47 km/h
  },
  van: {
    label: 'Van',
    size: [1.9, 2.1, 5.2],
    mass: 2300,
    color: '#f8fafc',
    defaultSpeed: 12, // ~43 km/h
  },
  truck: {
    label: 'Medium Cargo Truck',
    size: [2.2, 2.9, 6.2],
    mass: 5500,
    color: '#f8fafc',
    defaultSpeed: 10, // ~36 km/h
  },
  pedestrian: {
    label: 'Pedestrian',
    size: [0.5, 1.7, 0.4],
    mass: 70,
    color: '#ec4899',
    defaultSpeed: 1.4, // ~5 km/h
  },
  child: {
    label: 'Child',
    size: [0.4, 1.2, 0.35],
    mass: 30,
    color: '#a855f7',
    defaultSpeed: 1.8, // ~6.5 km/h
  },
  dog: {
    label: 'Dog',
    size: [0.35, 0.55, 0.85],
    mass: 18,
    color: '#b45309',
    defaultSpeed: 3.0, // ~11 km/h
  },
  goat: {
    label: 'Goat',
    size: [0.45, 0.75, 1.0],
    mass: 40,
    color: '#e5e7eb',
    defaultSpeed: 2.0, // ~7 km/h
  },
  barrier: {
    label: 'Construction Barrier',
    size: [2.2, 1.0, 0.6],
    mass: 80,
    color: '#f97316',
    defaultSpeed: 0,
  },
};
