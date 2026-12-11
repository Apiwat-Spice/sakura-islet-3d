import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import './ui/styles.css';
import { createReflectiveWater } from './scene/water';
import { createDayNightSystem } from './scene/dayNight';
import { loadIsletAssets } from './scene/loadAssets';
import { createSakuraBonsaiTree } from './scene/sakuraTree';
import { createJapaneseLantern } from './scene/lantern';
import { createPerchedYellowBird } from './scene/yellowBird';
import { createAmbientParticles } from './scene/particles';
import { createSeasonWeights, stepSeasonWeights, type Season } from './scene/seasons';
import { createPortfolioCameraTour } from './scene/cameraTour';
import { createDayNightControlPanel } from './ui/controlPanel';
import { createPortfolioOverlay } from './ui/portfolioOverlay';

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

  // Camera starts at Stage 1: distant low-angle perspective capturing both reflections/shadows and full tree
  const camera = new THREE.PerspectiveCamera(
    42,
    window.innerWidth / window.innerHeight,
    0.1,
    600
  );
  camera.position.set(0.15, 1.62, 13.8);

  // Smooth damped OrbitControls: zoom in/out + full 360° rotation, clamped above water
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 1.32, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.enablePan = false;
  controls.minDistance = 2.6;
  controls.maxDistance = 26;
  controls.minPolarAngle = 0.08;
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

  scene.add(waterHandle.group);
  scene.add(isletAssets.group);
  scene.add(sakuraTree.group);

  // Cute yellow songbird perched on the inner branch tucked beneath the cherry blossom canopy
  const yellowBird = createPerchedYellowBird(sakuraTree.group, [1.34, 0.09]);
  scene.add(yellowBird.group);

  if (loadingText) loadingText.textContent = 'Placing Japanese lantern...';
  const lantern = await createJapaneseLantern(isletAssets.group, [-1.14, 0.44], 0.88);
  scene.add(lantern.group);

  const particles = createAmbientParticles();
  scene.add(particles.group);

  // Interactive click & hover raycasting for toggling the Japanese lantern light
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let pointerDownX = 0;
  let pointerDownY = 0;
  let isHoveringLantern = false;

  const hitTestLantern = (clientX: number, clientY: number): boolean => {
    const rect = canvas.getBoundingClientRect();
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    return raycaster.intersectObjects(lantern.hitMeshes, true).length > 0;
  };

  canvas.addEventListener(
    'pointermove',
    (e) => {
      const hovered = hitTestLantern(e.clientX, e.clientY);
      if (hovered !== isHoveringLantern) {
        isHoveringLantern = hovered;
        document.body.classList.toggle('hover-interactive', hovered);
      }
    },
    { passive: true }
  );

  canvas.addEventListener('pointerdown', (e) => {
    pointerDownX = e.clientX;
    pointerDownY = e.clientY;
  });

  canvas.addEventListener('pointerup', (e) => {
    const moved = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
    if (moved < 6 && hitTestLantern(e.clientX, e.clientY)) {
      lantern.toggle();
    }
  });

  // Camera mode: checkbox unchecked (0) = Scroll-only 6-stage portfolio camera tour;
  // checkbox checked (1) = Free OrbitControls camera (still able to view sections via top nav).
  let freeCamera = false;
  controls.enabled = freeCamera;
  document.body.classList.toggle('mode-scroll', !freeCamera);

  // 6-stage cinematic portfolio camera choreography:
  // 0.0 Overview -> 0.2 Lantern (About Me) -> 0.4 Bird (Experience) ->
  // 0.6 Behind Tree (Projects) -> 0.8 Climb Trunk (Education) -> 1.0 Bird's-Eye (Skills)
  const cameraTour = createPortfolioCameraTour();

  let targetScrollProgress = 0;
  let currentScrollProgress = 0;
  // First visit: Overview (0.0) cannot scroll backwards until user has completed at least one full loop past Skills (1.0).
  let hasCompletedCycle = false;
  let lastWrapTime = 0;
  let endEdgeAccum = 0;
  let startEdgeAccum = 0;
  const WRAP_COOLDOWN_MS = 650;
  const WRAP_THRESHOLD = 0.035;

  const desiredCamPos = new THREE.Vector3();
  const desiredLookAt = new THREE.Vector3();

  const applyScrollDelta = (step: number) => {
    const now = performance.now();
    if (now - lastWrapTime < WRAP_COOLDOWN_MS) return;

    const next = targetScrollProgress + step;

    // Scrolling forward past Skills (1.0) loops back to Overview (0.0) and unlocks backward looping from Overview
    if (step > 0 && targetScrollProgress >= 0.995) {
      endEdgeAccum += step;
      startEdgeAccum = 0;
      if (endEdgeAccum >= WRAP_THRESHOLD) {
        hasCompletedCycle = true;
        targetScrollProgress = 0;
        currentScrollProgress = 0;
        endEdgeAccum = 0;
        lastWrapTime = now;
      }
      return;
    }

    // Scrolling backward at Overview (0.0): blocked on initial visit; allowed to wrap to Skills (1.0) only after completing a cycle
    if (step < 0 && targetScrollProgress <= 0.005) {
      endEdgeAccum = 0;
      if (!hasCompletedCycle) {
        targetScrollProgress = 0;
        startEdgeAccum = 0;
        return;
      }
      startEdgeAccum += -step;
      if (startEdgeAccum >= WRAP_THRESHOLD) {
        targetScrollProgress = 1;
        currentScrollProgress = 1;
        startEdgeAccum = 0;
        lastWrapTime = now;
      }
      return;
    }

    endEdgeAccum = 0;
    startEdgeAccum = 0;
    targetScrollProgress = THREE.MathUtils.clamp(next, 0, 1);
  };

  const portfolioOverlay = createPortfolioOverlay({
    onSelectStage(_stageId, progress) {
      // Clicking any station on the top navigation map exits Free Camera mode (if active)
      // and smoothly zooms/flies the camera to the selected section normally.
      if (freeCamera) {
        freeCamera = false;
        controls.enabled = false;
        document.body.classList.add('mode-scroll');
      }
      targetScrollProgress = progress;
      endEdgeAccum = 0;
      startEdgeAccum = 0;
    },
  });

  // Mouse wheel is dedicated exclusively to 3D camera movement in Scroll Mode (0),
  // even when hovering over portfolio cards (only paused inside the bottom-right config or full-screen modal).
  window.addEventListener(
    'wheel',
    (e) => {
      if (freeCamera || portfolioOverlay.isModalOpen()) return;
      if ((e.target as HTMLElement | null)?.closest('.dn-panel')) return;
      e.preventDefault();
      applyScrollDelta(e.deltaY * 0.00024);
    },
    { passive: false }
  );

  // Touch vertical swipe also drives scroll camera on mobile in Scroll Mode (0)
  let lastTouchY: number | null = null;
  canvas.addEventListener(
    'touchstart',
    (e) => {
      if (freeCamera || portfolioOverlay.isModalOpen() || e.touches.length !== 1) return;
      lastTouchY = e.touches[0].clientY;
    },
    { passive: true }
  );
  canvas.addEventListener(
    'touchmove',
    (e) => {
      if (freeCamera || portfolioOverlay.isModalOpen() || e.touches.length !== 1 || lastTouchY === null) return;
      e.preventDefault();
      const dy = lastTouchY - e.touches[0].clientY;
      lastTouchY = e.touches[0].clientY;
      applyScrollDelta(dy * 0.00095);
    },
    { passive: false }
  );
  canvas.addEventListener(
    'touchend',
    () => {
      lastTouchY = null;
    },
    { passive: true }
  );

  // Smooth preset transition, season & auto-cycle state (Summer = default current state)
  let autoCycle = false;
  let presetTargetTime: number | null = null;
  let activeSeason: Season = 'summer';
  const seasonWeights = createSeasonWeights(activeSeason);
  let seasonDirty = true;

  const panel = createDayNightControlPanel(
    dayNight.state.timeHours,
    dayNight.state.azimuthDeg,
    freeCamera,
    activeSeason,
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
      onFreeCameraChange(enabled) {
        freeCamera = enabled;
        controls.enabled = enabled;
        document.body.classList.toggle('mode-scroll', !enabled);
        if (enabled) {
          // Preserve current camera framing & sync current scroll stage into Free Cam viewer
          cameraTour.sample(currentScrollProgress, desiredCamPos, controls.target);
          controls.update();
          const stages = ['intro', 'about', 'experience', 'projects', 'education', 'skills'] as const;
          const idx = Math.round(currentScrollProgress * (stages.length - 1));
          portfolioOverlay.setActiveStageForFreeCam(stages[Math.max(0, Math.min(stages.length - 1, idx))]);
        }
      },
      onSeasonChange(season) {
        activeSeason = season;
        seasonDirty = true;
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

    // Smooth season cross-fade
    const stillTransitioning = stepSeasonWeights(seasonWeights, activeSeason, delta);
    if (stillTransitioning || seasonDirty) {
      dayNight.setSeasonWeights(seasonWeights);
      isletAssets.updateSeason(seasonWeights);
    }

    dayNight.update(elapsed, renderer);
    waterHandle.update(
      delta,
      dayNight.state.activeLightDir,
      dayNight.state.waterColor,
      dayNight.state.waterSpecularColor,
      dayNight.state.waterDistortion,
      dayNight.state.nightFactor,
      seasonWeights.winter
    );
    sakuraTree.update(
      elapsed,
      dayNight.state.nightFactor,
      dayNight.state.sunDir,
      seasonWeights,
      stillTransitioning || seasonDirty
    );
    seasonDirty = stillTransitioning;
    yellowBird.update(elapsed);
    lantern.update(delta, elapsed, dayNight.state.nightFactor);
    particles.update(delta, elapsed, dayNight.state.nightFactor, seasonWeights);
    panel.sync(
      dayNight.state.timeHours,
      dayNight.state.azimuthDeg,
      dayNight.state.nightFactor,
      autoCycle,
      freeCamera,
      activeSeason
    );

    if (freeCamera) {
      controls.update();
    } else {
      // Smooth damped camera travel along the 6-stage portfolio camera tour
      const ease = 1 - Math.exp(-delta * 5.2);
      currentScrollProgress += (targetScrollProgress - currentScrollProgress) * ease;
      cameraTour.sample(currentScrollProgress, desiredCamPos, desiredLookAt);
      camera.position.lerp(desiredCamPos, Math.min(1, delta * 7.2));
      controls.target.lerp(desiredLookAt, Math.min(1, delta * 7.2));
      camera.lookAt(controls.target);
    }

    portfolioOverlay.update(currentScrollProgress, freeCamera);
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
