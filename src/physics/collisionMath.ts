import type { ImpactReport } from '../types/simulation';

const GRAVITY = 9.81;

/**
 * Shared human brake reaction delay (seconds) after impact.
 * Gives a clear Stage 2 "carry on the hood/windshield" beat before
 * emergency braking kicks in for Stage 3 (inertia brake launch).
 */
export const BRAKE_REACTION_SEC = 0.30;

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Braking deceleration in m/s^2.
 * Heavier vehicles (trucks, vans) take longer to decelerate than light sedans.
 */
export function getBrakingDeceleration(
  massKg: number,
  surfaceFriction = 0.85,
): number {
  const weightFactor = Math.max(
    0.45,
    Math.min(1, 1 - Math.max(0, massKg - 1300) / 9500),
  );
  return GRAVITY * surfaceFriction * weightFactor;
}

/**
 * Normalized structural crumple factor [0..1] from dissipated kinetic energy
 * relative to a vehicle's mass-scaled structural strength.
 */
export function computeCrumpleFactor(
  energyJoules: number,
  massKg: number,
): number {
  const structuralThresholdJ = Math.max(15000, massKg * 110);
  return Math.min(1, energyJoules / structuralThresholdJ);
}

interface CollisionInput {
  attackerLabel: string;
  targetLabel: string;
  attackerMass: number;
  targetMass: number;
  attackerSpeedMs: number;
  targetSpeedMs: number;
}

/**
 * Computes inelastic momentum transfer, kinetic energy, peak impact force,
 * G-force on the target, crumple percentages, and emergency stopping distance.
 */
export function computeCollisionReport({
  attackerLabel,
  targetLabel,
  attackerMass,
  targetMass,
  attackerSpeedMs,
  targetSpeedMs,
}: CollisionInput): ImpactReport {
  const relSpeed = Math.abs(attackerSpeedMs - targetSpeedMs);
  const totalMass = attackerMass + targetMass;

  // Conservation of linear momentum (inelastic approximation)
  const postSpeedMs =
    (attackerMass * attackerSpeedMs + targetMass * targetSpeedMs) / totalMass;

  const attackerDeltaV = Math.abs(attackerSpeedMs - postSpeedMs);
  const targetDeltaV = Math.abs(postSpeedMs - targetSpeedMs);

  // Reduced-mass kinetic energy dissipated into deformation & launch
  const reducedMass = (attackerMass * targetMass) / totalMass;
  const energyJoules = 0.5 * reducedMass * relSpeed * relSpeed;

  // Typical crash pulse duration ~80 ms
  const pulseSeconds = 0.08;
  const peakForceKn = (reducedMass * relSpeed) / pulseSeconds / 1000;
  const targetPeakG = targetDeltaV / (GRAVITY * pulseSeconds);

  // Reaction time + braking distance after impact (matches EntityBox physics)
  const brakingDecel = getBrakingDeceleration(attackerMass);
  const reactionDistance = postSpeedMs * BRAKE_REACTION_SEC;
  const estBrakingMeters =
    reactionDistance + (postSpeedMs * postSpeedMs) / (2 * brakingDecel);

  return {
    attackerLabel,
    targetLabel,
    attackerMass,
    targetMass,
    closingSpeedKmh: round1(relSpeed * 3.6),
    momentumSpeedDropKmh: round1(attackerDeltaV * 3.6),
    impactEnergyKj: round1(energyJoules / 1000),
    peakForceKn: round1(peakForceKn),
    targetPeakG: round1(targetPeakG),
    attackerCrumplePct: Math.round(
      computeCrumpleFactor(energyJoules, attackerMass) * 100,
    ),
    targetCrumplePct: Math.round(
      computeCrumpleFactor(energyJoules, targetMass) * 100,
    ),
    estBrakingMeters: round1(estBrakingMeters),
  };
}
