import { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Physics } from '@react-three/rapier';
import { useSimStore } from '../store/useSimStore';
import {
  getTargetRenderFps,
  HEAVY_IMPACT_FORCE_KN,
  HEAVY_IMPACT_WINDOW_MS,
} from './cameraMath';
import { Road } from './Road';
import { EntityBox } from './EntityBox';

const ORBIT_CAMERA_POS: [number, number, number] = [14, 10, 48];

/** Resets the camera back to an elevated overview whenever we leave dashcam/target mode. */
function OrbitCameraRig() {
  const { camera } = useThree();

  useEffect(() => {
    camera.up.set(0, 1, 0);
    camera.position.set(...ORBIT_CAMERA_POS);
  }, [camera]);

  return <OrbitControls makeDefault target={[0, 1, 15]} />;
}

/**
 * Takes over WebGL rendering (priority 1) so we can throttle visual frames to
 * 24 FPS in Dashcam/Target POV or during heavy impacts while Rapier physics stays at 60 FPS.
 */
function RetroFrameLimiter() {
  const accumRef = useRef(0);
  const lastKeyRef = useRef('');

  useFrame((state, delta) => {
    const { cameraMode, screen, resetCount, lastImpact, lastImpactAtMs } =
      useSimStore.getState();

    const isHeavyImpact =
      lastImpact !== null &&
      lastImpact.peakForceKn >= HEAVY_IMPACT_FORCE_KN &&
      lastImpactAtMs !== null &&
      performance.now() - lastImpactAtMs < HEAVY_IMPACT_WINDOW_MS;

    const targetFps =
      screen === 'title' ? 60 : getTargetRenderFps(cameraMode, isHeavyImpact);

    const key = `${screen}:${cameraMode}:${resetCount}`;
    if (key !== lastKeyRef.current || targetFps >= 60) {
      lastKeyRef.current = key;
      accumRef.current = 0;
      state.gl.render(state.scene, state.camera);
      return;
    }

    const frameInterval = 1 / targetFps;
    accumRef.current += Math.min(delta, 0.25);

    if (accumRef.current >= frameInterval) {
      accumRef.current %= frameInterval;
      state.gl.render(state.scene, state.camera);
    }
  }, 1);

  return null;
}

/**
 * Root 3D scene: sets up the WebGL Canvas, lighting, camera controls,
 * and the Rapier Physics world containing the road and all entities.
 */
export function Scene() {
  const cameraMode = useSimStore((s) => s.cameraMode);
  const isRunning = useSimStore((s) => s.isRunning);
  const resetCount = useSimStore((s) => s.resetCount);
  const entities = useSimStore((s) => s.entities);

  return (
    <div className="ps1-canvas h-full w-full">
      {/*
        TODO (YOUR TURN #1 — Part 1 of 2):
        Give the 3D Canvas a crisp PS1 low-res look!
        Add these two props to <Canvas> below:
          dpr={0.5}
          gl={{ antialias: false }}
        (Then finish Part 2 by uncommenting `image-rendering: pixelated;` in src/index.css!)
      */}
      <Canvas
        shadows
        camera={{ position: ORBIT_CAMERA_POS, fov: 55 }}
        className="h-full w-full"
        dpr={0.5}
        gl={{ antialias: false}}
      >
        {/* Sky background & soft ambient + sunlight */}
        <color attach="background" args={['#0f172a']} />
        <ambientLight intensity={0.6} />
        <directionalLight position={[20, 35, 25]} intensity={1.4} castShadow />

        {/* Free 3D camera controls (disabled while locked inside Dashcam or Target POV) */}
        {cameraMode === 'orbit' && <OrbitCameraRig />}

        <RetroFrameLimiter />

        {/* key={resetCount} cleanly resets the entire Rapier physics world on Reset */}
        <Physics key={resetCount} gravity={[0, -9.81, 0]} paused={!isRunning}>
          <Road />
          {entities.map((entity) => (
            <EntityBox key={entity.id} entity={entity} />
          ))}
        </Physics>
      </Canvas>
    </div>
  );
}
