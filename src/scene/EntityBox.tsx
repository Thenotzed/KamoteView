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
import {
  computeCollisionReport,
  getBrakingDeceleration,
} from '../physics/collisionMath';
import { useSimStore } from '../store/useSimStore';
import type { DriverStatus, EntityKind, SimEntity } from '../types/simulation';
import { EntityMesh } from './models/EntityMesh';
import { RagdollBody } from './RagdollBody';

interface EntityBoxProps {
  entity: SimEntity;
}

interface RagdollActivation {
  position: [number, number, number];
  velocity: [number, number, number];
  impactForceKn: number;
  attackerHeight: number;
}

interface BodyUserData {
  kind?: EntityKind;
  mass?: number;
  label?: string;
  height?: number;
}

// Reusable vectors created once outside useFrame so we don't allocate memory 60 times/sec
const tempPos = new THREE.Vector3();
const tempForward = new THREE.Vector3();
const tempQuat = new THREE.Quaternion();
const tempLookTarget = new THREE.Vector3();
const FACE_ONCOMING_QUAT = new THREE.Quaternion().setFromAxisAngle(
  new THREE.Vector3(0, 1, 0),
  Math.PI,
);

/** Driver reaction delay (seconds) after impact before emergency braking kicks in */
const BRAKE_REACTION_SEC = 0.25;

/**
 * A single physics-enabled entity (vehicle, barrier, pedestrian, etc.).
 * Trace the loop:
 *   1. Before impact, moving vehicles cruise at `entity.speed` along -Z.
 *   2. On first non-road collision, cruise force cuts off so Rapier transfers
 *      momentum naturally by mass, then emergency braking slows the vehicle.
 *   3. Humans (child / pedestrian) swap into a 6-limb RagdollBody on impact.
 */
export function EntityBox({ entity }: EntityBoxProps) {
  const bodyRef = useRef<RapierRigidBody>(null);
  const { camera, clock } = useThree();
  const preset = ENTITY_PRESETS[entity.kind];
  const [w, h, l] = preset.size;

  const isHuman = entity.kind === 'child' || entity.kind === 'pedestrian';
  const [ragdollState, setRagdollState] = useState<RagdollActivation | null>(null);
  const [crumple, setCrumple] = useState(0);

  const hasCollidedRef = useRef(false);
  const impactTimeRef = useRef<number | null>(null);
  const preImpactSpeedRef = useRef(entity.speed);
  const lastReportedSpeedRef = useRef(-1);
  const lastReportedStatusRef = useRef<DriverStatus>('ready');

  useFrame((state, delta) => {
    const body = bodyRef.current;
    if (!body || ragdollState) return;

    // Transient Zustand read inside useFrame: zero React re-renders per frame
    const { isRunning, cameraMode, setDriverTelemetry } = useSimStore.getState();
    const currentVel = body.linvel();

    if (isRunning && entity.speed > 0) {
      if (!hasCollidedRef.current) {
        // Phase 1 (Cruising): maintain forward velocity along -Z
        body.setLinvel({ x: currentVel.x, y: currentVel.y, z: -entity.speed }, true);
        preImpactSpeedRef.current =
          Math.hypot(currentVel.x, currentVel.z) || entity.speed;
      } else if (impactTimeRef.current !== null) {
        // Phase 2 & 3 (Post-impact reaction + Emergency braking)
        const elapsedSinceHit = state.clock.getElapsedTime() - impactTimeRef.current;
        if (elapsedSinceHit >= BRAKE_REACTION_SEC) {
          const horizSpeed = Math.hypot(currentVel.x, currentVel.z);
          if (horizSpeed > 0.05) {
            const decel = getBrakingDeceleration(preset.mass);
            const nextSpeed = Math.max(0, horizSpeed - decel * delta);
            const ratio = nextSpeed / horizSpeed;
            body.setLinvel(
              { x: currentVel.x * ratio, y: currentVel.y, z: currentVel.z * ratio },
              true,
            );
          } else {
            body.setLinvel({ x: 0, y: currentVel.y, z: 0 }, true);
          }
        }
      }
    }

    // Update live HUD speedometer only when the rounded km/h or status changes
    if (entity.isDashcamHost) {
      const velNow = body.linvel();
      const speedKmh = Math.round(Math.hypot(velNow.x, velNow.z) * 3.6);
      const status: DriverStatus = !isRunning
        ? 'ready'
        : !hasCollidedRef.current
          ? 'cruising'
          : speedKmh > 1
            ? 'braking'
            : 'stopped';

      if (
        speedKmh !== lastReportedSpeedRef.current ||
        status !== lastReportedStatusRef.current
      ) {
        lastReportedSpeedRef.current = speedKmh;
        lastReportedStatusRef.current = status;
        setDriverTelemetry(speedKmh, status);
      }
    }

    // Sync windshield camera when Dashcam POV is active
    if (entity.isDashcamHost && cameraMode === 'dashcam') {
      const t = body.translation();
      const r = body.rotation();

      tempPos.set(t.x, t.y, t.z);
      tempQuat.set(r.x, r.y, r.z, r.w);
      tempForward.set(0, 0, -1).applyQuaternion(tempQuat);

      camera.position
        .copy(tempPos)
        .addScaledVector(tempForward, l * 0.15);
      camera.position.y += h * 0.35;

      tempLookTarget.copy(camera.position).addScaledVector(tempForward, 20);
      camera.up.set(0, 1, 0);
      camera.lookAt(tempLookTarget);
    }

    // Sync head-level camera when Target / Pedestrian POV is active (pre-ragdoll)
    if (entity.isTargetPovHost && cameraMode === 'target') {
      const t = body.translation();
      const r = body.rotation();

      tempPos.set(t.x, t.y, t.z);
      tempQuat.set(r.x, r.y, r.z, r.w);
      tempForward.set(0, 0, 1).applyQuaternion(tempQuat);

      camera.position
        .copy(tempPos)
        .addScaledVector(tempForward, l * 0.35);
      camera.position.y += h * 0.35;

      camera.quaternion.copy(tempQuat).multiply(FACE_ONCOMING_QUAT);
    }
  });

  const handleCollisionEnter = (payload: CollisionEnterPayload) => {
    // Ignore normal standing contact with the asphalt road
    if (payload.other.rigidBodyObject?.name === 'road') return;

    const body = bodyRef.current;
    if (!body) return;

    const otherData = payload.other.rigidBodyObject?.userData as
      | BodyUserData
      | undefined;
    const otherVel = payload.other.rigidBody?.linvel() ?? { x: 0, y: 0, z: 0 };
    const otherSpeed = Math.hypot(otherVel.x, otherVel.z);
    const mySpeed =
      preImpactSpeedRef.current || Math.hypot(body.linvel().x, body.linvel().z);

    let impactForceKn = 5;

    if (!hasCollidedRef.current) {
      hasCollidedRef.current = true;
      impactTimeRef.current = clock.getElapsedTime();

      if (otherData?.mass) {
        if (entity.speed > 0) {
          const report = computeCollisionReport({
            attackerLabel: preset.label,
            targetLabel: otherData.label ?? 'Target',
            attackerMass: preset.mass,
            targetMass: otherData.mass,
            attackerSpeedMs: mySpeed,
            targetSpeedMs: otherSpeed,
          });
          impactForceKn = report.peakForceKn;
          useSimStore.getState().recordImpact(report);
          setCrumple(report.attackerCrumplePct / 100);
        } else {
          const report = computeCollisionReport({
            attackerLabel: otherData.label ?? 'Vehicle',
            targetLabel: preset.label,
            attackerMass: otherData.mass,
            targetMass: preset.mass,
            attackerSpeedMs: otherSpeed,
            targetSpeedMs: mySpeed,
          });
          impactForceKn = report.peakForceKn;
          setCrumple(report.targetCrumplePct / 100);
        }
      }
    }

    if (!isHuman || ragdollState) return;

    const t = body.translation();
    const attackerHeight = otherData?.height ?? 1.45;
    setRagdollState({
      position: [t.x, t.y, t.z],
      velocity: [
        otherVel.x * 0.9 + 0.45,
        Math.min(3.0, Math.max(1.1, Math.abs(otherVel.z) * 0.14)),
        otherVel.z * 1.05,
      ],
      impactForceKn,
      attackerHeight,
    });
  };

  if (ragdollState) {
    return (
      <RagdollBody
        position={ragdollState.position}
        initialVelocity={ragdollState.velocity}
        impactForceKn={ragdollState.impactForceKn}
        height={h}
        mass={preset.mass}
        color={preset.color}
        isTargetPovHost={entity.isTargetPovHost}
        attackerHeight={ragdollState.attackerHeight}
      />
    );
  }

  return (
    <RigidBody
      ref={bodyRef}
      name={entity.id}
      position={entity.startPosition}
      colliders={false}
      userData={{
        kind: entity.kind,
        mass: preset.mass,
        label: preset.label,
        height: h,
      }}
      onCollisionEnter={handleCollisionEnter}
    >
      <CuboidCollider
        args={[w / 2, h / 2, l / 2]}
        mass={preset.mass}
        friction={0.65}
        restitution={0.12}
      />
      <EntityMesh
        kind={entity.kind}
        size={preset.size}
        color={preset.color}
        crumple={crumple}
      />
    </RigidBody>
  );
}
