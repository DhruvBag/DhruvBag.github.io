import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import {
  Bloom,
  ChromaticAberration,
  EffectComposer,
  HueSaturation,
  SMAA,
  ToneMapping,
  Vignette,
} from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { ACESFilmicToneMapping, NoToneMapping, Vector2 } from 'three';
import { usePortfolio } from '../store/usePortfolioStore';
import { useQuality } from '../store/useQuality';

/**
 * Bloom on emissive/neon (anything brighter than 1.0), a gentle grade, vignette and — on
 * High only — a hint of chromatic aberration. ACES runs as the last pass, so the renderer's
 * own tone mapping is switched off while the composer is active. Low quality, or
 * settings.enablePostProcessing = false, renders without any of this.
 */
export function PostFX() {
  const { settings } = usePortfolio();
  const quality = useQuality();
  const gl = useThree((s) => s.gl);
  const enabled = settings.enablePostProcessing && quality !== 'low';
  const caOffset = useMemo(() => new Vector2(0.0005, 0.0005), []);
  const noOffset = useMemo(() => new Vector2(0, 0), []);

  useEffect(() => {
    gl.toneMapping = enabled ? NoToneMapping : ACESFilmicToneMapping;
  }, [gl, enabled]);

  if (!enabled) return null;
  const high = quality === 'high';

  return (
    // MSAA on the composer's half-float buffers washed the frame out after camera jumps
    // (seen with SwiftShader); SMAA gives the same edge quality without that risk.
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <Bloom
        mipmapBlur
        luminanceThreshold={1}
        luminanceSmoothing={0.2}
        intensity={high ? 0.9 : 0.7}
      />
      {/* BrightnessContrast is left out on purpose: merged with HueSaturation in one pass it
          crushed some materials to near-black (seen on a skinned GLB avatar). */}
      <HueSaturation saturation={0.1} />
      <ChromaticAberration
        offset={high ? caOffset : noOffset}
        radialModulation
        modulationOffset={0.35}
      />
      <Vignette offset={0.3} darkness={0.55} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <SMAA />
    </EffectComposer>
  );
}
