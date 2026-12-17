import { useEffect, useState } from 'react';
import { useSimStore } from '../store/useSimStore';

/**
 * Formats a JS Date into a classic Philippine dashcam OSD timestamp:
 * e.g. `"2026-12-17 21:25:08 PH"`.
 */
export function formatDashcamTimestamp(date: Date): string {
  // TODO (YOUR TURN #4):
  // Format `date` as `YYYY-MM-DD HH:MM:SS PH` using `String(...).padStart(2, '0')`!
  // Hint:
  //   const yyyy = date.getFullYear();
  //   const mm = String(date.getMonth() + 1).padStart(2, '0');
  //   const dd = String(date.getDate()).padStart(2, '0');
  //   const hh = String(date.getHours()).padStart(2, '0');
  //   const min = String(date.getMinutes()).padStart(2, '0');
  //   const ss = String(date.getSeconds()).padStart(2, '0');
  //   return `${yyyy}-${mm}-${dd} ${hh}:${min}:${ss} PH`;
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}:${ss} PH`;
}

/**
 * Retro 24 FPS viewfinder & dashcam OSD overlay shown in Dashcam and Target POV.
 * Renders nothing in 3D Orbit mode.
 */
export function DashcamOverlay() {
  const cameraMode = useSimStore((s) => s.cameraMode);
  const liveSpeedKmh = useSimStore((s) => s.liveSpeedKmh);
  const driverStatus = useSimStore((s) => s.driverStatus);
  const isRunning = useSimStore((s) => s.isRunning);

  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (cameraMode === 'orbit') return;
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [cameraMode]);

  if (cameraMode === 'orbit') return null;

  const isDashcam = cameraMode === 'dashcam';
  const channelLabel = isDashcam ? 'CAM-01 • DASHCAM' : 'CAM-02 • TARGET POV';

  return (
    <div className="pointer-events-none fixed inset-0 select-none">
      {/* Subtle CRT scanline texture */}
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'repeating-linear-gradient(to bottom, transparent 0px, transparent 2px, rgba(0, 0, 0, 0.35) 2px, rgba(0, 0, 0, 0.35) 4px)',
        }}
      />

      {/* 4 viewfinder corner brackets */}
      <div className="absolute top-3 left-3 h-5 w-5 border-t-2 border-l-2 border-white/40" />
      <div className="absolute top-3 right-3 h-5 w-5 border-t-2 border-r-2 border-white/40" />
      <div className="absolute bottom-3 left-3 h-5 w-5 border-b-2 border-l-2 border-white/40" />
      <div className="absolute bottom-3 right-3 h-5 w-5 border-b-2 border-r-2 border-white/40" />

      {/* Top-center REC + channel + 24 FPS pill */}
      <div className="absolute top-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded bg-black/75 px-3 py-1.5 font-mono text-xs tracking-wider text-slate-100">
        <span
          className={`h-2.5 w-2.5 rounded-full bg-red-500 ${
            isRunning ? 'animate-pulse' : 'opacity-60'
          }`}
        />
        <span className="font-bold text-red-400">REC</span>
        <span className="text-slate-400">|</span>
        <span>{channelLabel}</span>
        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-amber-300">
          24 FPS
        </span>
      </div>

      {/* Bottom-right retro timestamp + live speed strip */}
      <div className="absolute right-4 bottom-4 flex flex-col items-end gap-1 rounded bg-black/75 px-3 py-2 font-mono text-xs text-emerald-300">
        <div className="tracking-wider">{formatDashcamTimestamp(now)}</div>
        <div className="text-[11px] text-slate-300">
          {isDashcam
            ? `${liveSpeedKmh} KM/H • ${driverStatus.toUpperCase()}`
            : 'HEAD-MOUNTED POV'}
        </div>
      </div>
    </div>
  );
}
