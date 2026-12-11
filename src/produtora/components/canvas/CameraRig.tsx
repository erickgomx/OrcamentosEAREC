import { memo, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { HARDWARE_RIGS, HardwareItem } from '../../data/portfolioData';
import { experienceState, useExperienceSelector } from '../../hooks/useExperienceStore';
import { getPreloadedModel, usePreloaderSelector } from '../../utils/assetPreloader';
import { ProceduralCinemaLens } from './ProceduralCinemaLens';

interface RigStationProps {
  rig: HardwareItem;
  isMobile: boolean;
  reducedMotion: boolean;
}

const RigStation = memo(function RigStation({ rig, isMobile, reducedMotion }: RigStationProps) {
  const stationGroupRef = useRef<THREE.Group>(null);
  const spinRef = useRef<THREE.Group>(null);

  const isReady = usePreloaderSelector((s) => s.isReady);
  const modelVersion = usePreloaderSelector((s) => s.modelVersion);

  const preloadedScene = useMemo(() => {
    return getPreloadedModel(rig.id);
  }, [rig.id, modelVersion]);

  const posX = isMobile ? 0 : rig.worldPosition[0];
  const posY = isMobile ? rig.worldPosition[1] + 0.85 : rig.worldPosition[1];
  const posZ = rig.worldPosition[2];
  const scaleFactor = isMobile ? 0.64 : 1.05;

  useFrame((state, delta) => {
    // Keep visible during preloader GPU compile, then cull when camera is far away
    const distY = Math.abs(experienceState.cameraWaypoint.y - posY);
    const shouldRender = !isReady || distY < 5.8;

    if (stationGroupRef.current) {
      stationGroupRef.current.visible = shouldRender;
    }

    if (!shouldRender) return;

    const dt = Math.min(delta, 1 / 30);
    const t = reducedMotion ? 0 : state.clock.elapsedTime;
    const lambda = 1 - Math.exp(-5.0 * dt);

    if (spinRef.current) {
      const baseYaw = rig.baseRotationY ?? 0;
      const deltaY = experienceState.cameraWaypoint.y - posY;
      const dir = rig.index % 2 === 0 ? 1 : -1;
      const motionScale = reducedMotion ? 0.35 : 1;
      const scrollRotY =
        THREE.MathUtils.clamp(deltaY * 0.42 * dir, -1.55, 1.55) * motionScale;
      const scrollRotX =
        THREE.MathUtils.clamp(deltaY * 0.06, -0.22, 0.22) * motionScale;
      const scrollRotZ =
        THREE.MathUtils.clamp(deltaY * -0.025 * dir, -0.09, 0.09) * motionScale;

      const targetRotY = isMobile
        ? baseYaw + scrollRotY
        : baseYaw +
          scrollRotY +
          Math.sin(t * 0.65 + rig.index * 1.1) * 0.1 +
          experienceState.smoothedMouse.x * 0.36;
      const targetRotX = isMobile
        ? 0.08 + scrollRotX
        : 0.12 +
          scrollRotX +
          Math.sin(t * 0.6 + rig.index) * 0.05 -
          experienceState.smoothedMouse.y * 0.2;
      const targetRotZ = scrollRotZ;

      spinRef.current.rotation.y = THREE.MathUtils.lerp(
        spinRef.current.rotation.y,
        targetRotY,
        lambda
      );
      spinRef.current.rotation.x = THREE.MathUtils.lerp(
        spinRef.current.rotation.x,
        targetRotX,
        lambda
      );
      spinRef.current.rotation.z = THREE.MathUtils.lerp(
        spinRef.current.rotation.z,
        targetRotZ,
        lambda
      );
    }
  });

  return (
    <group ref={stationGroupRef} position={[posX, posY, posZ]} scale={scaleFactor}>
      <group ref={spinRef} rotation={[0, rig.baseRotationY ?? 0, 0]}>
        {preloadedScene ? (
          <primitive object={preloadedScene} dispose={null} />
        ) : (
          <ProceduralCinemaLens scale={1.0} />
        )}
      </group>
    </group>
  );
});

/**
 * Renders all 3 preloaded, mesh-merged 3D equipment stations along Y
 * (-7.0, -13.5, -20.0) with automatic distance visibility & light culling per station.
 */
export const CameraRig = memo(function CameraRig() {
  const isMobile = useExperienceSelector((s) => s.isMobile);
  const reducedMotion = useExperienceSelector((s) => s.reducedMotion);

  return (
    <group>
      {HARDWARE_RIGS.map((rig) => (
        <RigStation
          key={rig.id}
          rig={rig}
          isMobile={isMobile}
          reducedMotion={reducedMotion}
        />
      ))}
    </group>
  );
});
