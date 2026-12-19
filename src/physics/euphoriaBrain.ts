export type EuphoriaState = 'ko' | 'brace' | 'protect' | 'writhe' | 'relaxed';

export interface EuphoriaInput {
  elapsedSec: number;
  impactForceKn: number;
  mass: number;
  neckBroken: boolean;
  torsoY: number;
  torsoVy: number;
  hasLanded: boolean;
}

/**
 * Per-joint twitch signals, each already scaled by consciousness (-1..1).
 * RagdollBody turns them into hinge-target jerks and torque impulses.
 * All zeros when unconscious.
 */
export interface SpasmSignals {
  leftElbow: number;
  rightElbow: number;
  leftKnee: number;
  rightKnee: number;
  leftShoulder: number;
  rightShoulder: number;
  leftHip: number;
  rightHip: number;
  headX: number;
  headY: number;
  headZ: number;
  torsoArch: number;
  torsoTwist: number;
}

export interface EuphoriaOutput {
  state: EuphoriaState;
  /** Consciousness level [0..1] */
  muscleStrength: number;
  leftElbowTargetRad: number;
  rightElbowTargetRad: number;
  leftKneeTargetRad: number;
  rightKneeTargetRad: number;
  /** Hinge motor spring (acceleration-based: mass independent, units 1/s^2) */
  stiffness: number;
  /** Hinge motor damper (kept at a constant damping RATIO as strength fades) */
  damping: number;
  /** Downward/forward arm reach while falling (Clip 1 catch-fall brace) */
  reachDownForce: number;
  /** Pulls forearms toward head/chest during roll & writhe (Clip 2 protect head) */
  protectHeadForce: number;
  /** Slow head sway on asphalt (alive in Target POV) */
  headWritheTorque: [number, number, number];
  /** Slow shoulder shift on the ground */
  torsoWritheRoll: number;
  /** Weak upward arm curl/lift on asphalt before relaxing (Mocap Clip 1, 0:04) */
  armLiftForce: number;
  /** Fast irregular twitches layered on top of the slow posture */
  spasm: SpasmSignals;
}

/**
 * Tunable Mini-Euphoria parameters (modeled on your two mocap falls).
 *
 * MEASURED, not guessed (headless Rapier test, hanging forearm vs gravity):
 *   baseStiffness 38   -> held only 11% of a bent pose, tracked 9% of a twitch  (limp!)
 *   baseStiffness 1400 -> holds ~85% of the pose, tracks ~65% of a 5 Hz twitch
 * Rapier's default motor model is AccelerationBased, so stiffness is MASS-INDEPENDENT:
 * a child and an adult need the exact same number (do not multiply by mass).
 */
export const EUPHORIA_TUNING = {
  koStress: 11.5, // Instant KO above this mass-normalized stress (extreme truck slam)
  baseStiffness: 1400, // Muscle spring power (1/s^2). Lower = floppier, higher = rigid
  dampingRatio: 0.5, // 0.5 = snappy twitch, 0.8 = smooth/slow, 1.0 = critically damped
  holdFraction: 0.3, // Fraction of conscious time spent at FULL strength before fading
  braceDownForce: 26, // Catch-fall forearm reach impulse while descending
  protectPullForce: 30, // Hand-to-head curl pull during roll
  headWritheStrength: 1.2, // Slow head sway torque
  torsoRollStrength: 2.4, // Slow shoulder shift torque
  armLiftForce: 14, // Weak left-arm lift off the floor before fading out

  // --- Spasm (fast irregular twitching) ---
  spasmRateHz: 7, // Twitch "beats" per second (each beat may fire or be skipped)
  spasmJerkRad: 0.9, // How far an elbow/knee target snaps per twitch (radians)
  // Torque impulses at CHILD scale; RagdollBody scales by mass * height^2 (inertia)
  shoulderJerkTorque: 0.7,
  hipJerkTorque: 1.0,
  torsoJerkTorque: 10,
  headJerkTorque: 1.9,
};

/** Cheap deterministic hash -> [0, 1). Pure, so spasms are repeatable per timeline. */
function hash01(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * One joint's twitch signal in [-1, 1].
 * Time is cut into beats (rateHz per second). Each beat randomly either rests
 * (`restChance`) or fires a snap of random sign & size that decays quickly:
 *     snap in (first 8% of the beat) -> exponential relax
 * Different `seed`s are independent, so limbs jerk out of sync like a real spasm.
 */
export function spasmPulse(
  tSec: number,
  seed: number,
  rateHz: number,
  restChance: number,
): number {
  const x = tSec * rateHz + seed * 17.13;
  const cell = Math.floor(x);
  const frac = x - cell;
  if (hash01(cell * 1.7 + seed) < restChance) return 0;

  const sign = hash01(cell * 3.1 + seed * 5.3) > 0.5 ? 1 : -1;
  const size = 0.45 + 0.55 * hash01(cell * 7.7 + seed * 2.9);
  const env = frac < 0.08 ? frac / 0.08 : Math.exp(-(frac - 0.08) * 5.5);
  return sign * size * env;
}

/**
 * Consciousness / muscle strength [0..1].
 * Normalizes force by body mass (`stress = impactForceKn * 30 / mass`) so a
 * 70 kg adult and 30 kg child respond realistically at the same crash speed.
 *   - Sedan (40 km/h) vs Pedestrian (70 kg) -> stress ~3.95 -> ~5.0 s conscious
 *   - Extreme hit (>= koStress) or broken neck -> instant KO (0)
 * Profile: FULL strength for `holdFraction` of the time, then a smoothstep fade to limp.
 */
export function computeMuscleStrength(
  elapsedSec: number,
  impactForceKn: number,
  mass: number,
  neckBroken: boolean,
): number {
  const stress = impactForceKn * (30 / Math.max(20, mass));
  if (neckBroken || stress >= EUPHORIA_TUNING.koStress) return 0;

  const durationSec = Math.max(2.0, Math.min(6.2, 6.8 - stress * 0.45));
  const hold = EUPHORIA_TUNING.holdFraction;
  const u = Math.min(1, Math.max(0, (elapsedSec / durationSec - hold) / (1 - hold)));
  return 1 - u * u * (3 - 2 * u);
}

const ZERO_SPASM: SpasmSignals = {
  leftElbow: 0,
  rightElbow: 0,
  leftKnee: 0,
  rightKnee: 0,
  leftShoulder: 0,
  rightShoulder: 0,
  leftHip: 0,
  rightHip: 0,
  headX: 0,
  headY: 0,
  headZ: 0,
  torsoArch: 0,
  torsoTwist: 0,
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
// Keep motor targets inside the hinge limits set in RagdollBody
const ELBOW_MIN = -2.15;
const ELBOW_MAX = -0.05;
const KNEE_MIN = 0.05;
const KNEE_MAX = 2.25;

/**
 * Pure active-ragdoll reflex controller (no React/Three dependencies).
 * Feeds Rapier hinge motors (`configureMotorPosition`) and reflex impulses.
 */
export function computeEuphoriaReflex({
  elapsedSec,
  impactForceKn,
  mass,
  neckBroken,
  torsoY,
  torsoVy,
  hasLanded,
}: EuphoriaInput): EuphoriaOutput {
  const stress = impactForceKn * (30 / Math.max(20, mass));
  const muscleStrength = computeMuscleStrength(
    elapsedSec,
    impactForceKn,
    mass,
    neckBroken,
  );

  if (muscleStrength <= 0.02) {
    return {
      state:
        neckBroken || stress >= EUPHORIA_TUNING.koStress ? 'ko' : 'relaxed',
      muscleStrength: 0,
      leftElbowTargetRad: 0,
      rightElbowTargetRad: 0,
      leftKneeTargetRad: 0,
      rightKneeTargetRad: 0,
      stiffness: 0,
      damping: 0.1,
      reachDownForce: 0,
      protectHeadForce: 0,
      headWritheTorque: [0, 0, 0],
      torsoWritheRoll: 0,
      armLiftForce: 0,
      spasm: ZERO_SPASM,
    };
  }

  const stiffness = EUPHORIA_TUNING.baseStiffness * muscleStrength;
  // Constant damping RATIO: c = 2 * zeta * sqrt(k). Fixed damping would turn
  // mushy-overdamped as k fades; this keeps the same snap all the way down.
  const damping = 2 * EUPHORIA_TUNING.dampingRatio * Math.sqrt(Math.max(stiffness, 1));

  // Phase 1 - Catch-Fall Brace (Mocap Clip 1, 0:02)
  if (!hasLanded && torsoVy < -0.5 && torsoY > 0.42) {
    return {
      state: 'brace',
      muscleStrength,
      leftElbowTargetRad: -0.75,
      rightElbowTargetRad: -0.95,
      leftKneeTargetRad: 0.85,
      rightKneeTargetRad: 1.15,
      stiffness,
      damping,
      reachDownForce: EUPHORIA_TUNING.braceDownForce * muscleStrength,
      protectHeadForce: 0,
      headWritheTorque: [0, 0, 0],
      torsoWritheRoll: 0,
      armLiftForce: 0,
      spasm: ZERO_SPASM,
    };
  }

  // Phase 2 - Protect Head / Curl (Mocap Clip 2, 0:03): tonic clench, no twitching yet
  if (!hasLanded || elapsedSec < 1.0) {
    return {
      state: 'protect',
      muscleStrength,
      leftElbowTargetRad: -1.75,
      rightElbowTargetRad: -1.55,
      leftKneeTargetRad: 1.3,
      rightKneeTargetRad: 1.0,
      stiffness,
      damping,
      reachDownForce: 0,
      protectHeadForce: EUPHORIA_TUNING.protectPullForce * muscleStrength,
      headWritheTorque: [0, 0, 0],
      torsoWritheRoll: 0,
      armLiftForce: 0,
      spasm: ZERO_SPASM,
    };
  }

  // Phase 3 - Writhe + Spasm (Mocap Clips 1 & 2, 0:04-0:06)
  // Slow base posture drift (small) + fast irregular twitches on top.
  const phase = elapsedSec * 2.4;
  const headS = EUPHORIA_TUNING.headWritheStrength * muscleStrength;

  // Neural "storm" peaks right after impact, then settles; twitches get sparser
  // (higher restChance) as consciousness fades, like real fatigue.
  const excite = 0.65 + 0.35 * Math.exp(-(elapsedSec - 1.0) / 2.0);
  const gain = muscleStrength * excite;
  const rest = 0.2 + 0.6 * (1 - muscleStrength);
  const rate = EUPHORIA_TUNING.spasmRateHz;
  const p = (seed: number) => spasmPulse(elapsedSec, seed, rate, rest) * gain;

  const spasm: SpasmSignals = {
    leftElbow: p(1),
    rightElbow: p(2),
    leftKnee: p(3),
    rightKnee: p(4),
    leftShoulder: p(5),
    rightShoulder: p(6),
    leftHip: p(7),
    rightHip: p(8),
    headX: p(9),
    headY: p(10),
    headZ: p(11),
    torsoArch: p(12),
    torsoTwist: p(13),
  };

  const jerk = EUPHORIA_TUNING.spasmJerkRad;

  return {
    state: 'writhe',
    muscleStrength,
    leftElbowTargetRad: clamp(
      -1.35 + Math.sin(phase) * 0.3 + spasm.leftElbow * jerk,
      ELBOW_MIN,
      ELBOW_MAX,
    ),
    rightElbowTargetRad: clamp(
      -0.75 + Math.cos(phase * 0.85) * 0.3 + spasm.rightElbow * jerk,
      ELBOW_MIN,
      ELBOW_MAX,
    ),
    leftKneeTargetRad: clamp(
      0.95 + Math.sin(phase * 0.7) * 0.3 + spasm.leftKnee * jerk,
      KNEE_MIN,
      KNEE_MAX,
    ),
    rightKneeTargetRad: clamp(
      0.55 + Math.cos(phase * 0.65) * 0.3 + spasm.rightKnee * jerk,
      KNEE_MIN,
      KNEE_MAX,
    ),
    stiffness,
    damping,
    reachDownForce: 0,
    protectHeadForce: EUPHORIA_TUNING.protectPullForce * 0.35 * muscleStrength,
    headWritheTorque: [
      Math.sin(phase * 0.9) * headS,
      Math.cos(phase * 0.7) * headS * 1.4,
      Math.sin(phase * 0.6) * headS,
    ],
    torsoWritheRoll:
      Math.sin(phase * 0.8) * EUPHORIA_TUNING.torsoRollStrength * muscleStrength,
    armLiftForce:
      Math.max(0, Math.sin(phase * 0.9)) *
      EUPHORIA_TUNING.armLiftForce *
      muscleStrength,
    spasm,
  };
}
