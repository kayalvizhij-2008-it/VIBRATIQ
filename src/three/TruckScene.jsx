import React, { Component, Suspense, useMemo } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer, ContactShadows, Grid } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import TruckModel from './TruckModel.jsx';
import RoadSurface from './RoadSurface.jsx';
import CameraRig from './CameraRig.jsx';

export const QUALITY_CFG = {
  low: { dpr: 1, shadows: false, shadowMap: 512, bloom: false, contact: false, envRes: 64, grid: false, vignette: false },
  medium: { dpr: 1.5, shadows: true, shadowMap: 1024, bloom: true, contact: true, envRes: 128, grid: true, vignette: true },
  high: { dpr: 2, shadows: true, shadowMap: 2048, bloom: true, contact: true, envRes: 256, grid: true, vignette: true },
};

/* Local HDR-style studio environment built from lightformers (no network assets). */
export function StudioEnvironment({ quality = 'medium' }) {
  const cfg = QUALITY_CFG[quality] || QUALITY_CFG.medium;
  return (
    <>
      <Environment resolution={cfg.envRes} frames={1} background={false}>
        <Lightformer form="rect" intensity={2.6} color="#FFE9D2" position={[0, 7, 1]} rotation-x={Math.PI / 2} scale={[10, 5, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#CFA98A" position={[-7, 3, 2]} rotation-y={Math.PI / 2} scale={[6, 4, 1]} />
        <Lightformer form="rect" intensity={1.15} color="#C9764A" position={[7, 2.2, -3]} rotation-y={-Math.PI / 2} scale={[5, 3, 1]} />
        <Lightformer form="ring" intensity={0.8} color="#E6A374" position={[0, -2, 0]} rotation-x={-Math.PI / 2} scale={[8, 8, 1]} />
        <Lightformer form="rect" intensity={0.75} color="#A998A8" position={[0, 3, 9]} rotation-y={Math.PI} scale={[8, 3, 1]} />
      </Environment>
      <ambientLight intensity={0.24} />
      <directionalLight
        position={[6, 10, 6]}
        intensity={2.5}
        color="#FFE9D2"
        castShadow={cfg.shadows}
        shadow-mapSize-width={cfg.shadowMap}
        shadow-mapSize-height={cfg.shadowMap}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={8}
        shadow-camera-bottom={-4}
        shadow-camera-near={1}
        shadow-camera-far={28}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-8, 4.5, -5]} intensity={0.95} color="#CFA98A" />
      <directionalLight position={[1, 4, -9]} intensity={1.1} color="#C9764A" />
      <pointLight position={[0.2, 1.3, 0.4]} intensity={5} distance={5.5} decay={2} color="#C9764A" />
    </>
  );
}

function Scene({
  liveRef, paramsRef, quality, xray, exploded, selected, showLabels, autoRotate, cameraPreset, cameraNonce,
  onSelect, showRoad, storyRef, showRivers, riverVisibilityRef, hudMode, showHud, parallaxRef,
}) {
  const cfg = QUALITY_CFG[quality] || QUALITY_CFG.medium;
  return (
    <>
      <color attach="background" args={['#0E0912']} />
      <fog attach="fog" args={['#0E0912', 19, 50]} />
      <StudioEnvironment quality={quality} />
      {showRoad && <RoadSurface liveRef={liveRef} quality={quality} />}
      {cfg.grid && (
        <Grid
          position={[0, 0.002, 0]}
          args={[70, 70]}
          cellSize={1}
          cellThickness={0.5}
          cellColor="#231530"
          sectionSize={5}
          sectionThickness={0.7}
          sectionColor="#3A2846"
          fadeDistance={32}
          fadeStrength={1.3}
          infiniteGrid
          followCamera={false}
        />
      )}
      <TruckModel
        liveRef={liveRef}
        paramsRef={paramsRef}
        quality={quality}
        xray={xray}
        exploded={exploded}
        selected={selected}
        showLabels={showLabels}
        hudMode={hudMode}
        onSelect={onSelect}
        showRivers={showRivers}
        riverVisibilityRef={riverVisibilityRef}
        showHud={showHud}
      />
      {cfg.contact && (
        <ContactShadows position={[0, 0.014, 0]} opacity={0.55} scale={13} blur={2.4} far={4.5} resolution={512} frames={1} color="#000000" />
      )}
      <CameraRig
        preset={cameraPreset}
        nonce={cameraNonce}
        autoRotate={autoRotate}
        storyRef={storyRef}
        liveRef={liveRef}
        parallaxRef={parallaxRef}
      />
      {cfg.bloom && (
        cfg.vignette ? (
          <EffectComposer multisampling={0} disableNormalPass>
            <Bloom mipmapBlur luminanceThreshold={1.12} luminanceSmoothing={0.28} intensity={0.75} radius={0.68} />
            <Vignette eskil={false} offset={0.28} darkness={0.62} />
          </EffectComposer>
        ) : (
          <EffectComposer multisampling={0} disableNormalPass>
            <Bloom mipmapBlur luminanceThreshold={1.12} luminanceSmoothing={0.28} intensity={0.75} radius={0.68} />
          </EffectComposer>
        )
      )}
    </>
  );
}

class SceneErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err) {
    // eslint-disable-next-line no-console
    console.warn('VIBRATIQ 3D scene fallback:', err?.message || err);
  }
  render() {
    if (this.state.failed) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-xl border border-champagne/20 bg-obsidian/70 px-6 text-center">
          <div className="font-display text-sm font-semibold tracking-wide text-gold">3D VIEW UNAVAILABLE</div>
          <p className="max-w-sm text-xs leading-relaxed text-muted">
            The WebGL scene could not start on this device. All simulation data, charts and exports stay available on this page.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) {
    return false;
  }
}

export function TruckStage({
  liveRef, paramsRef, quality = 'medium', xray = false, exploded = false, selected = null, showLabels = true,
  autoRotate = true, cameraPreset = 'full', cameraNonce = 0, onSelect, onClear = null, showRoad = true, storyRef = null,
  showRivers = true, riverVisibilityRef = null, hudMode = 'core', showHud = true, parallaxRef = null, height = 460, className = '',
}) {
  const supported = useMemo(webglAvailable, []);
  const cfg = QUALITY_CFG[quality] || QUALITY_CFG.medium;

  if (!supported) {
    return (
      <div className={`flex flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border border-champagne/20 bg-obsidian/70 px-6 text-center ${className}`} style={{ height }}>
        <div className="font-display text-sm font-semibold tracking-wide text-gold">WEBGL NOT AVAILABLE</div>
        <p className="max-w-md text-xs leading-relaxed text-muted">
          This browser or device cannot render WebGL. The seeded simulation, telemetry and all engineering modules still run.
        </p>
      </div>
    );
  }

  return (
    <div className={`twin-canvas relative w-full overflow-hidden rounded-xl border border-champagne/10 bg-obsidian ${className}`} style={{ height }}>
      <SceneErrorBoundary>
        <Canvas
          shadows={cfg.shadows}
          dpr={[1, cfg.dpr]}
          gl={{ antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false }}
          camera={{ position: [7.6, 4.1, 7.8], fov: 36, near: 0.1, far: 130 }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.04;
          }}
          onPointerMissed={() => onClear && onClear()}
        >
          <Suspense fallback={null}>
            <Scene
              liveRef={liveRef}
              paramsRef={paramsRef}
              quality={quality}
              xray={xray}
              exploded={exploded}
              selected={selected}
              showLabels={showLabels}
              autoRotate={autoRotate}
              cameraPreset={cameraPreset}
              cameraNonce={cameraNonce}
              onSelect={onSelect}
              showRoad={showRoad}
              storyRef={storyRef}
              showRivers={showRivers}
              riverVisibilityRef={riverVisibilityRef}
              hudMode={hudMode}
              showHud={showHud}
              parallaxRef={parallaxRef}
            />
          </Suspense>
        </Canvas>
      </SceneErrorBoundary>
    </div>
  );
}

export default TruckStage;
