import type { EntityKind } from '../types/simulation';

export interface BrokenJoints {
  neck: boolean;
  leftShoulder: boolean;
  rightShoulder: boolean;
  leftElbow: boolean;
  rightElbow: boolean;
  leftHip: boolean;
  rightHip: boolean;
  leftKnee: boolean;
  rightKnee: boolean;
}

export type RagdollZone = 'head' | 'torso' | 'arms' | 'legs';

export type RagdollLimbId =
  | 'head'
  | 'leftUpperArm'
  | 'leftForearm'
  | 'rightUpperArm'
  | 'rightForearm'
  | 'leftThigh'
  | 'leftShin'
  | 'rightThigh'
  | 'rightShin';

// Heavy, road-gripping ragdoll tuning (prevents the "inflatable balloon" feel)
export const RAGDOLL_PHYSICS = {
  linearDamping: 0.04, // Low air drag so gravity pulls the body down heavily
  angularDamping: 0.22, // Keeps mid-air tumble responsive without whipping endlessly
  // Moderate-high asphalt grip (0.85): shortens sliding without causing the 2.30 pole-vault
  friction: 0.85,
  restitution: 0.0, // Zero elastic bounce for a dead heavy thud on landing
};

/**
 * Native Rapier damping latched once the ragdoll lands on asphalt.
 * IMPORTANT MATH RULE:
 *   - Keep `linearDamping` modest (1.35) so sliding shortens without stopping
 *     so abruptly that the braking car runs him back over.
 *   - Keep `angularDamping` LOW (0.65) on landing! High angular damping (like 3.0)
 *     freezes his rotation on touchdown into a flat starfish faceplant slide,
 *     whereas 0.65 lets his rounded torso & limbs finish 1-2 gritty rolls.
 */
export const GROUND_SCRUB = {
  minAirTimeSec: 0.45, // Wait until after hood carry + brake launch before latching
  groundHeightM: 0.45, // Latch once torso drops onto asphalt (strictly below hood height 0.80m!)
  linearDamping: 1.35, // Shortens slide distance on asphalt
  angularDamping: 0.65, // Low enough to roll naturally across limbs on landing
};

/**
 * Decides which crash-test ragdoll joints snap apart based on impact force (kN),
 * normalized by body mass (G-load stress relative to a 30 kg baseline).
 *
 * Why normalize? From F = m * a, a 70 kg adult absorbs ~2.3x more raw kN than a
 * 30 kg child at the exact same crash speed!
 * Example: Pedestrian (70 kg) vs Sedan (40 km/h) ≈ 9.2 kN
 *   -> stress = 9.2 * (30 / 70) = 3.95 -> ALL joints stay intact!
 * Example: Truck (65 km/h) vs Pedestrian (70 kg) ≈ 15.6 kN
 *   -> stress = 15.6 * (30 / 70) = 6.7 -> intact / near-break; faster truck snaps limbs!
 */
export function getBrokenJoints(
  impactForceKn: number,
  mass = 30,
): BrokenJoints {
  const stress = impactForceKn * (30 / Math.max(20, mass));
  const LIMB_TIP_THRESHOLD = 7.2;
  const CORE_LIMB_THRESHOLD = 10.5;
  const NECK_THRESHOLD = 14.0;

  return {
    neck: stress >= NECK_THRESHOLD,
    leftShoulder: stress >= CORE_LIMB_THRESHOLD,
    rightShoulder: stress >= CORE_LIMB_THRESHOLD,
    leftElbow: stress >= LIMB_TIP_THRESHOLD,
    rightElbow: stress >= LIMB_TIP_THRESHOLD,
    leftHip: stress >= CORE_LIMB_THRESHOLD,
    rightHip: stress >= CORE_LIMB_THRESHOLD,
    leftKnee: stress >= LIMB_TIP_THRESHOLD,
    rightKnee: stress >= LIMB_TIP_THRESHOLD,
  };
}

/**
 * True for vehicles with a lower front hood + recessed windshield (2-box stepped collider).
 * Flat-front vehicles (truck, van, barrier) stay 1 vertical wall box.
 */
export function isHoodedVehicle(kind?: EntityKind): boolean {
  return kind === 'sedan' || kind === 'suv';
}

/**
 * Computes a non-overlapping spawn position for the ragdoll swap.
 *
 * Why needed?
 *   When `onCollisionEnter` fires on Frame N, React mounts <RagdollBody> on Frame N+1.
 *   During that 1-2 frame gap (~30-45 ms), a 40+ km/h vehicle already moved 35-55 cm
 *   forward into the target's old position `hitPos` — spawning limbs INSIDE the hood!
 *   Leading the spawn position slightly ahead of the advancing bumper keeps every
 *   limb solidly outside the car collider so Rapier resolves the hit cleanly.
 */
export function computeSafeRagdollSpawn(
  hitPos: { x: number; y: number; z: number },
  otherVel: { x: number; y: number; z: number },
  attackerKind?: EntityKind,
): [number, number, number] {
  const leadSec = 0.045;
  const offsetX = otherVel.x * leadSec;
  const offsetZ = otherVel.z * leadSec;
  const offsetY = isHoodedVehicle(attackerKind) ? 0.14 : 0.04;
  return [hitPos.x + offsetX, hitPos.y + offsetY, hitPos.z + offsetZ];
}

/**
 * Computes the base initial ragdoll launch velocity [vx, vy, vz] at the instant of impact.
 *
 * Stage 1 — Wrap-and-Carry (hooded sedan/SUV):
 *   On bumper contact, the person only reaches ~62% of the car's forward speed (`vz * 0.62`).
 *   Because the car is moving faster (`100%`), their relative velocity onto the hood is:
 *     v_rel = v_person - v_car = -0.38 * v_car  (moves backward onto hood -> hits windshield!)
 *   A small upward pop (`vy`) lifts them over the front hood edge.
 *
 * Stage 2 — Carry:
 *   The recessed windshield collider stops their backward slide, bringing them to v_car
 *   while the driver reacts (`BRAKE_REACTION_SEC` = 0.35 s).
 *
 * Stage 3 — Brake Launch:
 *   When the car slams the brakes (`~7.65 m/s^2`), the slick hood (`friction = 0.22`)
 *   only slows the person at `~2.16 m/s^2`, so inertia launches them forward off the hood!
 *
 * Flat-front vehicles (truck/van) have no hood shelf, so they use Forward Projection (`vz * 1.05`).
 */
export function computeBaseRagdollLaunch(
  otherVel: { x: number; y: number; z: number },
  attackerKind?: EntityKind,
  attackerHeight = 1.45,
): [number, number, number] {
  const forwardSpeed = Math.abs(otherVel.z);

  if (isHoodedVehicle(attackerKind)) {
    return [
      otherVel.x * 0.85 + 0.35, // Slight off-center roll so body doesn't balance on hood centerline
      Math.min(3.4, Math.max(2.2, forwardSpeed * 0.22)), // Controlled lift over hood edge (less drop = less slap-bounce)
      otherVel.z * 0.68, // Slower than car -> wraps backward onto hood & windshield
    ];
  }

  if (attackerHeight >= 1.8) {
    // Tall flat cab (truck / van): direct forward slam with no hood shelf
    return [
      otherVel.x * 0.9 + 0.45,
      Math.min(2.8, Math.max(1.1, forwardSpeed * 0.14)),
      otherVel.z * 1.05,
    ];
  }

  // Compact bikes / tricycles (low hit, no long car hood)
  return [
    otherVel.x * 0.9 + 0.45,
    Math.min(3.4, Math.max(1.8, forwardSpeed * 0.2)),
    otherVel.z * 0.9,
  ];
}

/**
 * Returns angular tumble velocity [rx, ry, rz] (rad/s) applied to the torso on impact.
 *
 * Right-hand rule around +X:
 *   Positive `rx` pitches the head (+Y) backward toward +Z (into the windshield)
 *   while kicking the feet (-Y) forward toward -Z — creating the hood wrap flip!
 */
export function computeRagdollSpin(
  impactForceKn: number,
): [number, number, number] {
  const intensity = Math.min(10, Math.max(3.5, impactForceKn * 0.9));
  // Stronger Z barrel-roll pitches him diagonally across shoulder/hip instead of flat faceplant
  return [intensity * 0.95, intensity * 0.45, -intensity * 0.95];
}

/**
 * Computes per-zone initial velocity [vx, vy, vz] based on bumper height so
 * low bumpers sweep the legs out while tall truck cabs slam the upper body.
 */
export function computeLimbLaunchVelocity(
  zone: RagdollZone,
  baseVelocity: [number, number, number],
  attackerHeight: number,
): [number, number, number] {
  const [vx, vy, vz] = baseVelocity;
  const isLowBumper = attackerHeight < 1.8;

  if (isLowBumper) {
    // Low bumper (sedan, scooter, tricycle): paired with base `vz = car * 0.62`,
    // feet sweep forward/up first while head & torso lag backward onto the hood/windshield.
    switch (zone) {
      case 'legs':
        return [vx * 1.05, vy * 1.2, vz * 1.25];
      case 'torso':
        return [vx * 0.95, vy * 1.0, vz * 0.95];
      case 'arms':
        return [vx * 0.85, vy * 0.9, vz * 0.78];
      case 'head':
        return [vx * 0.8, vy * 0.8, vz * 0.7];
    }
  }

  // Tall flat front (truck, van, SUV): slams torso & head while feet drag behind
  switch (zone) {
    case 'torso':
      return [vx * 1.0, vy * 1.05, vz * 1.12];
    case 'head':
      return [vx * 1.0, vy * 1.0, vz * 1.1];
    case 'arms':
      return [vx * 1.1, vy * 1.15, vz * 0.95];
    case 'legs':
      return [vx * 0.85, vy * 0.75, vz * 0.78];
  }
}

/**
 * Computes asymmetric flail angular velocity [rx, ry, rz] (rad/s) for each limb
 * and head on impact so arms whip, legs scissor, and the head rolls naturally.
 */
export function computeLimbFlailSpin(
  limb: RagdollLimbId,
  impactForceKn: number,
): [number, number, number] {
  const power = Math.min(8.5, Math.max(2.5, impactForceKn * 0.65));

  switch (limb) {
    // Shared negative Z bias tucks/rolls limbs *with* the torso barrel-roll
    // instead of splaying them flat like a starfish
    case 'leftUpperArm':
      return [power * 0.85, power * 0.4, -power * 0.7];
    case 'leftForearm':
      return [power * 1.05, power * 0.65, -power * 1.15];
    case 'rightUpperArm':
      return [-power * 0.45, -power * 0.55, -power * 0.9];
    case 'rightForearm':
      return [-power * 0.6, -power * 0.8, power * 1.1];
    case 'leftThigh':
      return [-power * 0.85, power * 0.35, -power * 0.65];
    case 'leftShin':
      return [-power * 1.1, power * 0.25, -power * 0.5];
    case 'rightThigh':
      return [power * 0.75, -power * 0.4, -power * 0.55];
    case 'rightShin':
      return [power * 0.95, -power * 0.3, power * 0.55];
    case 'head':
      return [power * 0.35, power * 0.5, -power * 0.6];
  }
}
