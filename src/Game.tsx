import { Suspense, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { ACESFilmicToneMapping, SRGBColorSpace } from 'three';
import { World } from './world/World';
import { Player } from './player/Player';
import { DebugOverlay } from './ui/DebugOverlay';
import { HUD } from './ui/HUD';
import { PostFX } from './effects/PostFX';
import { Missions } from './interactables/Missions';
import { NPCs } from './interactables/NPC';
import { Vehicles } from './vehicles/Car';
import { Billboards } from './interactables/Billboard';
import { Collectibles } from './interactables/Collectible';
import { AudioSystem } from './audio/AudioSystem';
import { WaypointBeacon } from './world/WaypointBeacon';
import { InteractionSystem } from './interactables/InteractionSystem';
import { useGameStore } from './store/useGameStore';
import { useLoadStore } from './store/useLoadStore';
import { AssetProgressReporter, FirstFrameReporter } from './world/LoadReporter';
import { isMobileDevice, QUALITY_DPR } from './utils/device';
import { useQuality } from './store/useQuality';
import { AutoQuality } from './effects/AutoQuality';

/**
 * The 3D experience. Lazy-loaded from App so Recruiter Mode never downloads three.js,
 * Rapier or any world code. Mounts behind the loading screen; the HUD appears on "Enter".
 */
export default function Game() {
  const quality = useQuality();
  const entered = useGameStore((s) => s.entered);

  useEffect(() => {
    useLoadStore.getState().set({ chunkLoaded: true });
    const forceTouch = new URLSearchParams(window.location.search).get('touch') === '1';
    useGameStore.getState().setTouch(forceTouch || isMobileDevice());
  }, []);

  // Hand keyboard focus to the canvas once the visitor enters.
  useEffect(() => {
    if (entered) document.querySelector<HTMLElement>('.game-root [tabindex="0"]')?.focus();
  }, [entered]);

  return (
    <div className="game-root">
      <Canvas
        shadows={quality === 'low' ? false : 'percentage'}
        dpr={QUALITY_DPR[quality]}
        camera={{ fov: 60, near: 0.1, far: 400, position: [0, 4, 18] }}
        gl={{ antialias: quality !== 'low', powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = ACESFilmicToneMapping;
          gl.outputColorSpace = SRGBColorSpace;
        }}
        tabIndex={0}
        role="application"
        aria-label="3D city. Use WASD or arrow keys to move."
      >
        <AssetProgressReporter />
        <AutoQuality />
        <Suspense fallback={null}>
          {/* One physics step per rendered frame: the kinematic controllers read the body's
              position every frame, and a fixed step could skip frames and leave it stale. */}
          <Physics gravity={[0, -9.81, 0]} timeStep="vary">
            <World />
            <Player />
            <NPCs />
            <Vehicles />
            <Billboards />
          </Physics>
          <Collectibles />
          <Missions />
          <WaypointBeacon />
          <InteractionSystem />
          <FirstFrameReporter />
        </Suspense>
        <PostFX />
      </Canvas>
      <AudioSystem />
      {entered && <HUD />}
      {import.meta.env.DEV && <DebugOverlay />}
    </div>
  );
}
