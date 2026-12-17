import { ENTITY_PRESETS } from '../data/presets';
import { ROAD_PRESETS } from '../data/roads';
import { useSimStore } from '../store/useSimStore';
import type { CameraMode } from '../types/simulation';
import { DashcamOverlay } from './DashcamOverlay';
import { ImpactTelemetry } from './ImpactTelemetry';

const CAMERA_OPTIONS: Array<{ mode: CameraMode; label: string }> = [
  { mode: 'orbit', label: '3D Orbit' },
  { mode: 'dashcam', label: 'Dashcam' },
  { mode: 'target', label: 'Target POV' },
];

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
  const setCameraMode = useSimStore((s) => s.setCameraMode);
  const resetSimulation = useSimStore((s) => s.resetSimulation);
  const openTitleScreen = useSimStore((s) => s.openTitleScreen);

  if (screen !== 'simulator') return null;

  const roadName = ROAD_PRESETS[selectedRoadId].name;
  const vehicleLabel = ENTITY_PRESETS[selectedVehicle].label;
  const targetLabel = ENTITY_PRESETS[selectedTarget].label;

  return (
    <>
      <DashcamOverlay />

      <div className="pointer-events-none fixed inset-0 flex flex-col justify-between p-4">
        {/* Top bar: Active Scene Summary + Impact Telemetry */}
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

          <div className="ml-1 flex items-center gap-1 rounded bg-slate-950/70 p-1">
            {CAMERA_OPTIONS.map((opt) => (
              <button
                key={opt.mode}
                onClick={() => setCameraMode(opt.mode)}
                className={`rounded px-2.5 py-1 text-xs font-medium transition ${
                  cameraMode === opt.mode
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
