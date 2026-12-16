import { ENTITY_PRESETS } from '../data/presets';
import { ROAD_PRESETS } from '../data/roads';
import { useSimStore } from '../store/useSimStore';
import { ImpactTelemetry } from './ImpactTelemetry';

/**
 * Minimal 2D UI overlay shown while inside the simulator.
 * Subscribes only to discrete UI state so 3D physics stays at 60 FPS.
 */
export function Hud() {
  const screen = useSimStore((s) => s.screen);
  const isRunning = useSimStore((s) => s.isRunning);
  const cameraMode = useSimStore((s) => s.cameraMode);
  const selectedRoadId = useSimStore((s) => s.selectedRoadId);
  const selectedVehicle = useSimStore((s) => s.selectedVehicle);
  const selectedTarget = useSimStore((s) => s.selectedTarget);
  const vehicleSpeedKmh = useSimStore((s) => s.vehicleSpeedKmh);

  const toggleRunning = useSimStore((s) => s.toggleRunning);
  const toggleCamera = useSimStore((s) => s.toggleCamera);
  const resetSimulation = useSimStore((s) => s.resetSimulation);
  const openTitleScreen = useSimStore((s) => s.openTitleScreen);

  if (screen !== 'simulator') return null;

  const roadName = ROAD_PRESETS[selectedRoadId].name;
  const vehicleLabel = ENTITY_PRESETS[selectedVehicle].label;
  const targetLabel = ENTITY_PRESETS[selectedTarget].label;

  return (
    <div className="pointer-events-none fixed inset-0 flex flex-col justify-between p-4">
      {/* Top bar: Active Scene Summary + Dashcam REC & Telemetry */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto rounded-lg bg-slate-900/80 px-4 py-2 backdrop-blur">
          <h1 className="text-lg font-bold tracking-tight text-white">
            KamoteView
          </h1>
          <p className="text-xs text-slate-300">
            {roadName} • {vehicleLabel} ({vehicleSpeedKmh} km/h) vs {targetLabel}
          </p>
        </div>

        <div className="flex flex-col items-end gap-2">
          {cameraMode === 'dashcam' && (
            <div className="flex items-center gap-2 rounded bg-black/70 px-3 py-1.5 font-mono text-xs text-red-400">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" />
              REC • DASHCAM
            </div>
          )}
          <ImpactTelemetry />
        </div>
      </div>

      {/* Bottom control bar */}
      <div className="pointer-events-auto flex flex-wrap items-center gap-2 self-start rounded-lg bg-slate-900/85 p-2 backdrop-blur">
        <button
          onClick={openTitleScreen}
          className="rounded bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-slate-700"
        >
          ← Menu
        </button>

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
