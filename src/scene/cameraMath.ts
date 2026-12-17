import type { CameraMode } from '../types/simulation';

/** Minimum collision peak force (kN) that counts as a "heavy impact" cinematic moment */
export const HEAVY_IMPACT_FORCE_KN = 6.5;

/** How long (ms) after a heavy impact the 3D Orbit camera briefly drops to 24 FPS */
export const HEAVY_IMPACT_WINDOW_MS = 1500;

/**
 * Returns the target visual render FPS for the current camera mode.
 *
 * 3D Orbit normally runs at a smooth 60 FPS, while Dashcam POV, Target POV,
 * and heavy impact moments drop to 24 FPS for authentic retro dashcam footage
 * (physics itself always keeps running at 60 Hz!).
 */
export function getTargetRenderFps(
  cameraMode: CameraMode,
  isHeavyImpact: boolean,
): number {
  // TODO (YOUR TURN #2):
  // Return 24 when `cameraMode === 'dashcam'`, `cameraMode === 'target'`,
  // or `isHeavyImpact` is true; otherwise return 60!
  // Hint:
  //   if (cameraMode === 'dashcam' || cameraMode === 'target' || isHeavyImpact) {
  //     return 24;
  //   }
  //   return 60;
  if (cameraMode === 'dashcam' || cameraMode === 'target' || isHeavyImpact){
    return 24;
  }
  

  return 60;
}
