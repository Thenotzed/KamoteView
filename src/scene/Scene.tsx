import { useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Physics } from '@react-three/rapier';
import { useSimStore } from '../store/useSimStore';
import { Road } from './Road';
import { EntityBox } from './EntityBox';

const ORBIT_CAMERA_POS: [number, number, number] = [14, 10, 48];

/** Resets the camera back to an elevated overview whenever we leave dashcam mode. */
function OrbitCameraRig() {
  const { camera } = useThree();

  useEffect(() => {
    camera.position.set(...ORBIT_CAMERA_POS);
  }, [camera]);

  return <OrbitControls makeDefault target={[0, 1, 15]} />;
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
    <Canvas
      shadows
      camera={{ position: ORBIT_CAMERA_POS, fov: 55 }}
      className="h-full w-full"
    >
      {/* Sky background & soft ambient + sunlight */}
      <color attach="background" args={['#0f172a']} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[20, 35, 25]} intensity={1.4} castShadow />

      {/* Free 3D camera controls (disabled while locked inside the dashcam) */}
      {cameraMode === 'orbit' && <OrbitCameraRig />}

      {/* key={resetCount} cleanly resets the entire Rapier physics world on Reset */}
      <Physics key={resetCount} gravity={[0, -9.81, 0]} paused={!isRunning}>
        <Road />
        {entities.map((entity) => (
          <EntityBox key={entity.id} entity={entity} />
        ))}
      </Physics>
    </Canvas>
  );
}
