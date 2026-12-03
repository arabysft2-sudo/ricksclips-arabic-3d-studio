// engine/post_pipeline.ts
// Ordered Post-Processing Chain: Render -> N8AO -> World Ink (BEFORE DOF!) -> DOF -> Bloom -> ACES -> SMAA
import * as THREE from 'three';
import {
  EffectComposer,
  RenderPass,
  EffectPass,
  DepthOfFieldEffect,
  BloomEffect,
  ToneMappingEffect,
  ToneMappingMode,
  SMAAEffect
} from 'postprocessing';
import { N8AOPostPass } from 'n8ao';

export interface PostPipelineHandles {
  composer: EffectComposer;
  dof: DepthOfFieldEffect;
  aoPass: N8AOPostPass;
}

export function buildPostPipeline(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number,
  worldInkPass: any
): PostPipelineHandles {
  const resScale = width / 1080; // 1.3333 at 2K (1440x2560), 0.6667 at 720p preview
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType });
  composer.addPass(new RenderPass(scene, camera));

  const aoPass = new N8AOPostPass(scene, camera, width, height);
  aoPass.configuration.aoRadius = 1.15;
  aoPass.configuration.intensity = 1.85;
  aoPass.configuration.distanceFalloff = 1.0;
  composer.addPass(aoPass);

  // CRITICAL: Ink pass MUST run before DOF so blur never overwrites outlines
  if (worldInkPass) {
    worldInkPass.uniforms.uThicknessPx.value = 3.0 * resScale;
    composer.addPass(worldInkPass);
  }

  const dof = new DepthOfFieldEffect(camera, {
    focusDistance: 0.02,
    focalLength: 0.035,
    bokehScale: 3.2 * resScale
  });
  const bloom = new BloomEffect({
    luminanceThreshold: 0.88,
    intensity: 0.42,
    mipmapBlur: true
  });
  const toneMap = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC });
  const smaa = new SMAAEffect();

  composer.addPass(new EffectPass(camera, dof, bloom, toneMap, smaa));
  return { composer, dof, aoPass };
}
