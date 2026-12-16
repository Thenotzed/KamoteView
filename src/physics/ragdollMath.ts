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
  // TODO (YOUR TURN #1):
  // Replace PLACEHOLDER_THRESHOLD_KN with real per-joint breaking thresholds!
  // Idea:
  //   - Smaller joints (elbows, knees) break at lower force (e.g., >= 6.5 kN)
  //   - Shoulders / hips break at medium-high force (e.g., >= 10 kN)
  //   - Neck only separates in extreme high-speed truck impacts (e.g., >= 14 kN)
  const PLACEHOLDER_THRESHOLD_KN = 9999;

  return {
    neck: impactForceKn >= PLACEHOLDER_THRESHOLD_KN,
    leftShoulder: impactForceKn >= PLACEHOLDER_THRESHOLD_KN,
    rightShoulder: impactForceKn >= PLACEHOLDER_THRESHOLD_KN,
    leftElbow: impactForceKn >= PLACEHOLDER_THRESHOLD_KN,
    rightElbow: impactForceKn >= PLACEHOLDER_THRESHOLD_KN,
    leftHip: impactForceKn >= PLACEHOLDER_THRESHOLD_KN,
    rightHip: impactForceKn >= PLACEHOLDER_THRESHOLD_KN,
    leftKnee: impactForceKn >= PLACEHOLDER_THRESHOLD_KN,
    rightKnee: impactForceKn >= PLACEHOLDER_THRESHOLD_KN,
  };
}

/**
 * Returns angular tumble velocity [rx, ry, rz] (rad/s) applied to the torso on impact.
 */
export function computeRagdollSpin(
  impactForceKn: number,
): [number, number, number] {
  // TODO (YOUR TURN #3):
  // Scale the spin with `impactForceKn` instead of using fixed numbers!
  // Hint: const intensity = Math.min(18, Math.max(4, impactForceKn * 1.2));
  //       return [intensity, intensity * 0.4, -intensity * 0.6];
  void impactForceKn;
  return [5, 2.5, -3];
}
