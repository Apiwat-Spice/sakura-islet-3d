import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import './ui/styles.css';
import { createReflectiveWater } from './scene/water';
import { createDayNightSystem } from './scene/dayNight';
import { loadIsletAssets } from './scene/loadAssets';
import { createSakuraBonsaiTree } from './scene/sakuraTree';
import { createAmbientParticles } from './scene/particles';
import { createDayNightControlPanel } from './ui/controlPanel';

async function bootstrap(): Promise<void> {
  const canvas = document.getElementById('scene-canvas') as HTMLCanvasElement;
  const loadingOverlay = document.getElementById('loading-overlay');
  const loadingText = document.getElementById('loading-text');

  // Renderer with high-quality soft shadows & ACES Filmic tone mapping
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();

  // Camera framed to echo the iconic symmetrical reflection composition
  const camera = new THREE.PerspectiveCamera(
    42,
    window.innerWidth / window.innerHeight,
    0.1,
    600
  );
  camera.position.set(0.15, 2.35, 11.4);

  // Smooth damped OrbitControls: zoom in/out + full 360° rotation, clamped above water
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 1.55, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.enablePan = false;
  controls.minDistance = 4.2;
  controls.maxDistance = 24;
  controls.minPolarAngle = 0.14;
  controls.maxPolarAngle = Math.PI * 0.492; // Stay above water surface for clean mirror reflections
  controls.rotateSpeed = 0.72;
  controls.zoomSpeed = 0.9;
  controls.update();

  // Day/Night sky, sun/moon shadow lights, starfield, fog & PMREM environment
  const dayNight = createDayNightSystem(scene, renderer);
  const textureLoader = new THREE.TextureLoader();

  // Load calm mirror reflective water, free CC0 Poly Haven islet assets, and sakura bonsai tree
  if (loadingText) loadingText.textContent = 'Preparing reflective water & sky...';
  const [waterHandle, isletAssets, sakuraTree] = await Promise.all([
    createReflectiveWater(textureLoader),
    loadIsletAssets((label) => {
      if (loadingText) loadingText.textContent = label;
    }),
    createSakuraBonsaiTree(textureLoader),
  ]);

  scene.add(waterHandle.water);
  scene.add(isletAssets.group);
  scene.add(sakuraTree.group);

  const particles = createAmbientParticles();
  scene.add(particles.group);

  // Smooth preset transition & auto-cycle state
  let autoCycle = false;
  let presetTargetTime: number | null = null;

  const panel = createDayNightControlPanel(
    dayNight.state.timeHours,
    dayNight.state.azimuthDeg,
    {
      onTimeChange(timeHours) {
        autoCycle = false;
        presetTargetTime = null;
        dayNight.setTime(timeHours);
      },
      onAzimuthChange(azimuthDeg) {
        dayNight.setTime(dayNight.state.timeHours, azimuthDeg);
      },
      onPresetSelect(targetTime) {
        autoCycle = false;
        presetTargetTime = targetTime;
      },
      onAutoCycleToggle(enabled) {
        autoCycle = enabled;
        if (enabled) presetTargetTime = null;
      },
    }
  );

  // Dismiss loading overlay smoothly
  if (loadingOverlay) {
    loadingOverlay.classList.add('is-loaded');
  }

  // Handle viewport resize cleanly
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // Main render loop
  const clock = new THREE.Clock();
  const animate = () => {
    requestAnimationFrame(animate);
    const delta = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    // Gentle auto-cycle (~45s per full 24h cycle)
    if (autoCycle) {
      dayNight.setTime(dayNight.state.timeHours + delta * 0.55);
    } else if (presetTargetTime !== null) {
      // Shortest-path smooth interpolation around the 24-hour clock
      let diff = presetTargetTime - dayNight.state.timeHours;
      if (diff > 12) diff -= 24;
      if (diff < -12) diff += 24;
      if (Math.abs(diff) < 0.03) {
        dayNight.setTime(presetTargetTime);
        presetTargetTime = null;
      } else {
        dayNight.setTime(dayNight.state.timeHours + diff * Math.min(1, delta * 4.5));
      }
    }

    dayNight.update(elapsed, renderer);
    waterHandle.update(
      delta,
      dayNight.state.activeLightDir,
      dayNight.state.waterColor,
      dayNight.state.waterSpecularColor,
      dayNight.state.waterDistortion
    );
    sakuraTree.update(elapsed, dayNight.state.nightFactor, dayNight.state.sunDir);
    particles.update(delta, elapsed, dayNight.state.nightFactor);
    panel.sync(
      dayNight.state.timeHours,
      dayNight.state.azimuthDeg,
      dayNight.state.nightFactor,
      autoCycle
    );

    controls.update();
    renderer.render(scene, camera);
  };

  animate();
}

bootstrap().catch((err) => {
  console.error('Failed to initialize 3D scene:', err);
  const loadingText = document.getElementById('loading-text');
  if (loadingText) {
    loadingText.textContent = 'Failed to load 3D assets. Please refresh.';
  }
});
