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

// TODO (YOUR TURN #1):
// Fix the "inflatable balloon" feel!
// Lower air drag (`linearDamping` ~ 0.04, `angularDamping` ~ 0.08) so gravity
// pulls the body down heavily, raise asphalt grip (`friction` ~ 0.75) so sliding
// limbs catch the road and ROLL, and lower bounce (`restitution` ~ 0.06) for a heavy thud.
export const RAGDOLL_PHYSICS = {
  linearDamping: 0.35,
  angularDamping: 0.45,
  friction: 0.25,
  restitution: 0.45,
};

/**
 * Decides which crash-test ragdoll joints snap apart based on impact force (kN).
 *
 * Typical KamoteView impact forces to calibrate against:
 *   - Sedan (45 km/h) vs Child (30 kg)       ≈ 4.7 kN
 *   - Truck (65 km/h) vs Child (30 kg)       ≈ 6.7 kN
 *   - Truck (100 km/h) vs Child (30 kg)      ≈ 10.4 kN
 *   - Truck (65 km/h) vs Pedestrian (70 kg)  ≈ 15.6 kN
 */
export function getBrokenJoints(impactForceKn: number): BrokenJoints {
  const LIMB_TIP_THRESHOLD_KN = 6.5;
  const CORE_LIMB_THRESHOLD_KN = 10;
  const NECK_THRESHOLD_KN = 14;

  return {
    neck: impactForceKn >= NECK_THRESHOLD_KN,
    leftShoulder: impactForceKn >= CORE_LIMB_THRESHOLD_KN,
    rightShoulder: impactForceKn >= CORE_LIMB_THRESHOLD_KN,
    leftElbow: impactForceKn >= LIMB_TIP_THRESHOLD_KN,
    rightElbow: impactForceKn >= LIMB_TIP_THRESHOLD_KN,
    leftHip: impactForceKn >= CORE_LIMB_THRESHOLD_KN,
    rightHip: impactForceKn >= CORE_LIMB_THRESHOLD_KN,
    leftKnee: impactForceKn >= LIMB_TIP_THRESHOLD_KN,
    rightKnee: impactForceKn >= LIMB_TIP_THRESHOLD_KN,
  };
}

/**
 * Returns angular tumble velocity [rx, ry, rz] (rad/s) applied to the torso on impact.
 */
export function computeRagdollSpin(
  impactForceKn: number,
): [number, number, number] {
  const intensity = Math.min(18, Math.max(4, impactForceKn * 1.2));
  return [intensity, intensity * 0.4, -intensity * 0.6];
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
  // TODO (YOUR TURN #2):
  // Give different body zones different launch speeds so the person folds over
  // the hood instead of flying in a stiff T-pose!
  //   - Low bumper (`attackerHeight < 1.8`, e.g. sedan/scooter):
  //     'legs' get hit hardest (`vz * 1.25`, `vy * 1.1`), 'torso' lags (`vz * 0.85`),
  //     'arms' / 'head' lag further (`vz * 0.65`, `vy * 0.8`).
  //   - Tall front (`attackerHeight >= 1.8`, e.g. truck):
  //     'torso' & 'head' get slammed (`vz * 1.1`), 'legs' drag behind (`vz * 0.8`).
  void zone;
  void attackerHeight;
  return baseVelocity;
}

/**
 * Computes asymmetric flail angular velocity [rx, ry, rz] (rad/s) for each limb
 * and head on impact so arms whip, legs scissor, and the head rolls naturally.
 */
export function computeLimbFlailSpin(
  limb: RagdollLimbId,
  impactForceKn: number,
): [number, number, number] {
  // TODO (YOUR TURN #3):
  // Return distinct `[rx, ry, rz]` spin per limb using `power`:
  //   const power = Math.min(14, Math.max(3, impactForceKn * 0.9));
  // Ideas:
  //   - `leftUpperArm` / `leftForearm`: whip outward/upward (e.g. `[power * 0.7, power * 0.5, -power]`)
  //   - `rightUpperArm` / `rightForearm`: mirror asymmetrically (`[power * 0.5, -power * 0.6, power * 0.9]`)
  //   - `leftThigh` / `leftShin` vs `rightThigh` / `rightShin`: scissor in opposite Z/X signs
  //   - `head`: gentle whiplash roll (`[power * 0.3, power * 0.45, power * 0.35]`) so it settles sideways on the road!
  void limb;
  void impactForceKn;
  return [0, 0, 0];
}
