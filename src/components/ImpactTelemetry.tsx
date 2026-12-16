import { useSimStore } from '../store/useSimStore';
import type { DriverStatus } from '../types/simulation';

const STATUS_BADGE: Record<DriverStatus, { label: string; style: string }> = {
  ready: {
    label: 'READY',
    style: 'bg-slate-700/90 text-slate-200',
  },
  cruising: {
    label: 'CRUISING',
    style: 'bg-emerald-600/90 text-white',
  },
  braking: {
    label: 'EMERGENCY BRAKING',
    style: 'bg-amber-500/90 text-slate-950 animate-pulse',
  },
  stopped: {
    label: 'STOPPED',
    style: 'bg-rose-600/90 text-white',
  },
};

/**
 * Displays live vehicle speed, driver state (cruising / braking / stopped),
 * and the physics collision report once an impact occurs.
 */
export function ImpactTelemetry() {
  const liveSpeedKmh = useSimStore((s) => s.liveSpeedKmh);
  const driverStatus = useSimStore((s) => s.driverStatus);
  const lastImpact = useSimStore((s) => s.lastImpact);

  const badge = STATUS_BADGE[driverStatus];

  return (
    <div className="pointer-events-auto flex w-72 flex-col gap-2">
      {/* Live Speedometer */}
      <div className="flex items-center justify-between rounded-lg bg-slate-900/85 px-3 py-2 backdrop-blur">
        <div className="font-mono">
          <span className="text-xl font-bold text-white">{liveSpeedKmh}</span>{' '}
          <span className="text-xs text-slate-400">km/h</span>
        </div>
        <span
          className={`rounded px-2 py-0.5 text-[10px] font-bold tracking-wider ${badge.style}`}
        >
          {badge.label}
        </span>
      </div>

      {/* Collision Physics Report (appears on impact) */}
      {lastImpact && (
        <div className="rounded-lg border border-rose-500/40 bg-slate-950/90 p-3 text-xs text-slate-200 shadow-lg backdrop-blur">
          <div className="mb-1.5 flex items-center justify-between border-b border-slate-800 pb-1.5">
            <span className="font-bold uppercase tracking-wider text-rose-400">
              Impact Telemetry
            </span>
            <span className="font-mono text-[11px] text-slate-400">
              {lastImpact.closingSpeedKmh} km/h
            </span>
          </div>

          <div className="mb-2 text-[11px] text-slate-300">
            <span className="font-semibold text-white">
              {lastImpact.attackerLabel}
            </span>{' '}
            ({lastImpact.attackerMass.toLocaleString()} kg) →{' '}
            <span className="font-semibold text-white">
              {lastImpact.targetLabel}
            </span>{' '}
            ({lastImpact.targetMass.toLocaleString()} kg)
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 font-mono text-[11px]">
            <div>
              <span className="text-slate-400">Speed Drop:</span>{' '}
              <span className="text-amber-400">
                -{lastImpact.momentumSpeedDropKmh} km/h
              </span>
            </div>
            <div>
              <span className="text-slate-400">Energy:</span>{' '}
              <span className="text-white">{lastImpact.impactEnergyKj} kJ</span>
            </div>
            <div>
              <span className="text-slate-400">Peak Force:</span>{' '}
              <span className="text-white">{lastImpact.peakForceKn} kN</span>
            </div>
            <div>
              <span className="text-slate-400">Target G:</span>{' '}
              <span className="text-rose-400">{lastImpact.targetPeakG} G</span>
            </div>
            <div className="col-span-2">
              <span className="text-slate-400">Est. Braking Distance:</span>{' '}
              <span className="text-sky-400">
                {lastImpact.estBrakingMeters} m
              </span>
            </div>
          </div>

          {/* Crumple Bars */}
          <div className="mt-2.5 space-y-1.5 border-t border-slate-800 pt-2 text-[11px]">
            <div>
              <div className="mb-0.5 flex justify-between">
                <span className="text-slate-400">
                  {lastImpact.attackerLabel} Crumple
                </span>
                <span className="font-mono text-white">
                  {lastImpact.attackerCrumplePct}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded bg-slate-800">
                <div
                  className="h-full bg-amber-400 transition-all"
                  style={{ width: `${lastImpact.attackerCrumplePct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="mb-0.5 flex justify-between">
                <span className="text-slate-400">
                  {lastImpact.targetLabel} Crumple
                </span>
                <span className="font-mono text-white">
                  {lastImpact.targetCrumplePct}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded bg-slate-800">
                <div
                  className="h-full bg-rose-500 transition-all"
                  style={{ width: `${lastImpact.targetCrumplePct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
