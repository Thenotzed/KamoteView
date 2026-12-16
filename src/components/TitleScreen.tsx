import { ENTITY_PRESETS } from '../data/presets';
import {
  ALL_TARGETS,
  DRIVABLE_VEHICLES,
  ROAD_PRESETS,
  SCENARIO_PRESETS,
} from '../data/roads';
import { useSimStore } from '../store/useSimStore';
import type { EntityKind, RoadPreset } from '../types/simulation';

const ROAD_LIST: RoadPreset[] = Object.values(ROAD_PRESETS);

/**
 * Title screen & scene configurator layered over the live 3D road preview.
 * Changing Road, Vehicle, or Target updates the 3D world behind it immediately.
 */
export function TitleScreen() {
  const screen = useSimStore((s) => s.screen);
  const selectedRoadId = useSimStore((s) => s.selectedRoadId);
  const selectedVehicle = useSimStore((s) => s.selectedVehicle);
  const selectedTarget = useSimStore((s) => s.selectedTarget);
  const vehicleSpeedKmh = useSimStore((s) => s.vehicleSpeedKmh);
  const selectedScenarioId = useSimStore((s) => s.selectedScenarioId);
  const cameraMode = useSimStore((s) => s.cameraMode);

  const applyScenario = useSimStore((s) => s.applyScenario);
  const selectRoad = useSimStore((s) => s.selectRoad);
  const selectVehicle = useSimStore((s) => s.selectVehicle);
  const selectTarget = useSimStore((s) => s.selectTarget);
  const setVehicleSpeedKmh = useSimStore((s) => s.setVehicleSpeedKmh);
  const setCameraMode = useSimStore((s) => s.setCameraMode);
  const launchSimulation = useSimStore((s) => s.launchSimulation);

  if (screen !== 'title') return null;

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="my-auto w-full max-w-4xl rounded-2xl border border-slate-700/70 bg-slate-900/90 p-5 shadow-2xl md:p-7">
        {/* Header */}
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white md:text-3xl">
              Kamote<span className="text-amber-400">View</span>
            </h1>
            <p className="text-sm text-slate-400">
              Philippine Road Traffic &amp; Accident Simulator • 3D &amp; Dashcam POV
            </p>
          </div>
          <span className="rounded-full bg-slate-800 px-3 py-1 text-xs font-medium text-slate-300">
            Live 3D Preview
          </span>
        </div>

        {/* Quick Scenario Presets */}
        <div className="mb-6">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Quick Scenarios
          </h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {SCENARIO_PRESETS.map((scenario) => {
              const isActive = selectedScenarioId === scenario.id;
              return (
                <button
                  key={scenario.id}
                  onClick={() => applyScenario(scenario.id)}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    isActive
                      ? 'border-amber-400 bg-amber-500/15 text-white'
                      : 'border-slate-700/80 bg-slate-800/60 text-slate-300 hover:border-slate-500 hover:bg-slate-800'
                  }`}
                >
                  <div className="text-xs font-semibold text-white">
                    {scenario.title}
                  </div>
                  <div className="mt-0.5 text-[11px] leading-snug text-slate-400">
                    {scenario.description}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Scene Setup: 3 Columns */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* 1. Road Type */}
          <section className="rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
            <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              1. Pick Road
            </h2>
            <div className="flex flex-col gap-2">
              {ROAD_LIST.map((road) => {
                const isActive = selectedRoadId === road.id;
                return (
                  <button
                    key={road.id}
                    onClick={() => selectRoad(road.id)}
                    className={`rounded-lg border px-3 py-2 text-left transition ${
                      isActive
                        ? 'border-blue-400 bg-blue-500/20 text-white'
                        : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span>{road.name}</span>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                        {road.laneCount}L
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {road.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Driver Vehicle + Speed */}
          <section className="rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
            <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              2. Pick Your Vehicle
            </h2>
            <label className="mb-1 block text-xs text-slate-300">
              Vehicle (Dashcam Host)
            </label>
            <select
              value={selectedVehicle}
              onChange={(e) => selectVehicle(e.target.value as EntityKind)}
              className="mb-4 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-blue-400"
            >
              {DRIVABLE_VEHICLES.map((kind) => (
                <option key={kind} value={kind}>
                  {ENTITY_PRESETS[kind].label} ({ENTITY_PRESETS[kind].mass} kg)
                </option>
              ))}
            </select>

            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="text-slate-300">Impact Speed</span>
              <span className="font-mono font-semibold text-amber-400">
                {vehicleSpeedKmh} km/h
              </span>
            </div>
            <input
              type="range"
              min={15}
              max={120}
              step={5}
              value={vehicleSpeedKmh}
              onChange={(e) => setVehicleSpeedKmh(Number(e.target.value))}
              className="w-full accent-amber-400"
            />
            <div className="mt-1 flex justify-between text-[10px] text-slate-500">
              <span>15 km/h</span>
              <span>60 km/h</span>
              <span>120 km/h</span>
            </div>
          </section>

          {/* 3. Target / Hazard */}
          <section className="rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
            <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              3. Pick Target / Hazard
            </h2>
            <label className="mb-1 block text-xs text-slate-300">
              Entity Ahead in Lane
            </label>
            <select
              value={selectedTarget}
              onChange={(e) => selectTarget(e.target.value as EntityKind)}
              className="mb-3 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-blue-400"
            >
              {ALL_TARGETS.map((kind) => (
                <option key={kind} value={kind}>
                  {ENTITY_PRESETS[kind].label} ({ENTITY_PRESETS[kind].mass} kg)
                </option>
              ))}
            </select>

            <div className="rounded-lg border border-slate-800/80 bg-slate-900/60 p-2.5 text-xs text-slate-300">
              <div className="font-medium text-white">
                {ENTITY_PRESETS[selectedTarget].label}
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                Size: {ENTITY_PRESETS[selectedTarget].size.join('m × ')}m • Mass:{' '}
                {ENTITY_PRESETS[selectedTarget].mass} kg
              </div>
              {(selectedTarget === 'child' || selectedTarget === 'pedestrian') && (
                <div className="mt-1 text-[11px] text-emerald-400">
                  Swap-on-impact ragdoll active
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Footer: Camera Mode + Launch */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-400">
              Starting Camera:
            </span>
            <button
              onClick={() => setCameraMode('orbit')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                cameraMode === 'orbit'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              3D Orbit
            </button>
            <button
              onClick={() => setCameraMode('dashcam')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                cameraMode === 'dashcam'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              Dashcam POV
            </button>
          </div>

          <button
            onClick={launchSimulation}
            className="rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
          >
            Launch Simulation →
          </button>
        </div>
      </div>
    </div>
  );
}
