import { useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  CuboidCollider,
  RigidBody,
  type CollisionEnterPayload,
  type RapierRigidBody,
} from '@react-three/rapier';
import * as THREE from 'three';
import { ENTITY_PRESETS } from '../data/presets';
import { useSimStore } from '../store/useSimStore';
import type { SimEntity } from '../types/simulation';
import { EntityMesh } from './models/EntityMesh';
import { RagdollBody } from './RagdollBody';

interface EntityBoxProps {
  entity: SimEntity;
}

interface RagdollActivation {
  position: [number, number, number];
  velocity: [number, number, number];
}

// Reusable vectors created once outside useFrame so we don't allocate memory 60 times/sec
const tempPos = new THREE.Vector3();
const tempForward = new THREE.Vector3();
const tempQuat = new THREE.Quaternion();
const tempLookTarget = new THREE.Vector3();

/**
 * A single physics-enabled entity (vehicle, barrier, pedestrian, etc.).
 * Trace the loop:
 *   1. Rapier owns the real position/rotation of this RigidBody via 1 cheap CuboidCollider.
 *   2. useFrame runs every frame (~60 FPS) to apply driving velocity
 *      and (if dashcam mode is active) sync the Three.js camera to the windshield.
 *   3. Humans (child / pedestrian) stay a single stable box until impact,
 *      then swap into a 6-limb jointed RagdollBody.
 */
export function EntityBox({ entity }: EntityBoxProps) {
  const bodyRef = useRef<RapierRigidBody>(null);
  const { camera } = useThree();
  const preset = ENTITY_PRESETS[entity.kind];
  const [w, h, l] = preset.size;

  const isHuman = entity.kind === 'child' || entity.kind === 'pedestrian';
  const [ragdollState, setRagdollState] = useState<RagdollActivation | null>(null);

  useFrame(() => {
    const body = bodyRef.current;
    if (!body || ragdollState) return;

    // Read state directly from Zustand (.getState()) inside useFrame
    // so we NEVER trigger React re-renders 60 times a second!
    const { isRunning, cameraMode } = useSimStore.getState();

    // 1. Apply simple forward velocity along -Z when simulation is running
    if (isRunning && entity.speed > 0) {
      const currentVel = body.linvel();
      // Keep current Y velocity so gravity still works naturally
      body.setLinvel({ x: currentVel.x, y: currentVel.y, z: -entity.speed }, true);
    }

    // 2. If this entity carries the dashcam, place the camera at its windshield
    if (entity.isDashcamHost && cameraMode === 'dashcam') {
      const t = body.translation();
      const r = body.rotation();

      tempPos.set(t.x, t.y, t.z);
      tempQuat.set(r.x, r.y, r.z, r.w);

      // Local forward direction (-Z) rotated by the vehicle's current orientation
      tempForward.set(0, 0, -1).applyQuaternion(tempQuat);

      // Position camera slightly above center and near the front windshield
      camera.position
        .copy(tempPos)
        .addScaledVector(tempForward, l * 0.15);
      camera.position.y += h * 0.35;

      // Look 20 meters straight ahead of the vehicle
      tempLookTarget.copy(camera.position).addScaledVector(tempForward, 20);
      camera.lookAt(tempLookTarget);
    }
  });

  const handleCollisionEnter = (payload: CollisionEnterPayload) => {
    if (!isHuman || ragdollState) return;
    // Ignore normal standing contact with the asphalt road
    if (payload.other.rigidBodyObject?.name === 'road') return;

    const body = bodyRef.current;
    if (!body) return;

    const t = body.translation();
    const otherVel = payload.other.rigidBody?.linvel() ?? { x: 0, y: 0, z: -10 };

    setRagdollState({
      position: [t.x, t.y, t.z],
      velocity: [
        otherVel.x * 0.9,
        Math.max(3.2, Math.abs(otherVel.z) * 0.3),
        otherVel.z * 1.1,
      ],
    });
  };

  if (ragdollState) {
    return (
      <RagdollBody
        position={ragdollState.position}
        initialVelocity={ragdollState.velocity}
        height={h}
        mass={preset.mass}
        color={preset.color}
      />
    );
  }

  return (
    <RigidBody
      ref={bodyRef}
      position={entity.startPosition}
      colliders={false}
      onCollisionEnter={handleCollisionEnter}
    >
      <CuboidCollider
        args={[w / 2, h / 2, l / 2]}
        mass={preset.mass}
        friction={0.6}
      />
      <EntityMesh kind={entity.kind} size={preset.size} color={preset.color} />
    </RigidBody>
  );
}
