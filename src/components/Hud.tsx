import { useSimStore } from '../store/useSimStore';

/**
 * Minimal 2D UI overlay on top of the 3D canvas.
 * Subscribes only to discrete UI state (isRunning, cameraMode) so it stays fast.
 */
export function Hud() {
  const isRunning = useSimStore((s) => s.isRunning);
  const cameraMode = useSimStore((s) => s.cameraMode);
  const toggleRunning = useSimStore((s) => s.toggleRunning);
  const toggleCamera = useSimStore((s) => s.toggleCamera);
  const resetSimulation = useSimStore((s) => s.resetSimulation);

  return (
    <div className="pointer-events-none fixed inset-0 flex flex-col justify-between p-4">
      {/* Top bar: Title + Dashcam REC badge */}
      <div className="flex items-start justify-between">
        <div className="pointer-events-auto rounded-lg bg-slate-900/80 px-4 py-2 backdrop-blur">
          <h1 className="text-lg font-bold tracking-tight text-white">
            KamoteView
          </h1>
          <p className="text-xs text-slate-400">
            Minimal learning scaffold • 1 unit = 1 meter
          </p>
        </div>

        {cameraMode === 'dashcam' && (
          <div className="flex items-center gap-2 rounded bg-black/70 px-3 py-1.5 font-mono text-xs text-red-400">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" />
            REC • DASHCAM
          </div>
        )}
      </div>

      {/* Bottom control bar */}
      <div className="pointer-events-auto flex items-center gap-2 self-start rounded-lg bg-slate-900/85 p-2 backdrop-blur">
        <button
          onClick={toggleRunning}
          className="rounded bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-500"
        >
          {isRunning ? 'Pause' : 'Play'}
        </button>

        <button
          onClick={resetSimulation}
          className="rounded bg-slate-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-600"
        >
          Reset
        </button>

        <button
          onClick={toggleCamera}
          className="rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-500"
        >
          Camera: {cameraMode === 'orbit' ? '3D Orbit' : 'Dashcam'}
        </button>
      </div>
    </div>
  );
}
