import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { createSeasonWeights, type SeasonWeights } from './seasons';

export interface DayNightState {
  timeHours: number; // 0..24
  azimuthDeg: number; // -180..180
  nightFactor: number; // 0 = day, 1 = full night
  twilightFactor: number; // 0..1 peak at dawn/dusk
  activeLightDir: THREE.Vector3;
  sunDir: THREE.Vector3;
  waterColor: THREE.Color;
  waterSpecularColor: THREE.Color;
  waterDistortion: number;
}

export interface DayNightSystem {
  state: DayNightState;
  setTime: (timeHours: number, azimuthDeg?: number) => void;
  setSeasonWeights: (weights: SeasonWeights) => void;
  update: (elapsed: number, renderer: THREE.WebGLRenderer) => void;
}

/**
 * Generates a realistic moon surface texture on an offscreen canvas.
 */
function createMoonTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size * 0.45, size * 0.42, 12, size * 0.5, size * 0.5, size * 0.5);
  grad.addColorStop(0, '#fcfdff');
  grad.addColorStop(0.7, '#dce7f7');
  grad.addColorStop(1, '#b6c7e0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle lunar maria / craters
  const craters: [number, number, number, number][] = [
    [0.35, 0.36, 0.16, 0.16],
    [0.58, 0.44, 0.2, 0.14],
    [0.44, 0.62, 0.14, 0.12],
    [0.68, 0.28, 0.11, 0.11],
    [0.28, 0.56, 0.1, 0.1],
    [0.54, 0.24, 0.09, 0.09],
  ];
  for (const [cx, cy, r, alpha] of craters) {
    const cg = ctx.createRadialGradient(cx * size, cy * size, 2, cx * size, cy * size, r * size);
    cg.addColorStop(0, `rgba(110, 128, 158, ${alpha})`);
    cg.addColorStop(1, 'rgba(110, 128, 158, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(cx * size, cy * size, r * size, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHaloTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(215, 232, 255, 0.85)');
  grad.addColorStop(0.22, 'rgba(165, 200, 255, 0.35)');
  grad.addColorStop(0.6, 'rgba(110, 155, 230, 0.08)');
  grad.addColorStop(1, 'rgba(90, 130, 210, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createDayNightSystem(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer
): DayNightSystem {
  const state: DayNightState = {
    timeHours: 10.75, // 10:45 AM — serene bright cyan daylight matching the reference
    azimuthDeg: -38,
    nightFactor: 0,
    twilightFactor: 0,
    activeLightDir: new THREE.Vector3(0.4, 0.8, 0.4),
    sunDir: new THREE.Vector3(0.4, 0.8, 0.4),
    waterColor: new THREE.Color('#8bd4e4'),
    waterSpecularColor: new THREE.Color('#ffffff'),
    waterDistortion: 0.4,
  };
  let seasonWeights: SeasonWeights = createSeasonWeights('summer');

  // 1. Physically-based Daytime / Sunset Sky
  const sky = new Sky();
  sky.scale.setScalar(420);
  scene.add(sky);

  const skyUniforms = sky.material.uniforms;
  skyUniforms['turbidity'].value = 2.6;
  skyUniforms['rayleigh'].value = 1.25;
  skyUniforms['mieCoefficient'].value = 0.004;
  skyUniforms['mieDirectionalG'].value = 0.82;

  // 2. Smooth Atmospheric Sky Overlay Dome (ensures crisp pale-cyan daylight matching reference & deep indigo night)
  const atmosUniforms = {
    uTopColor: { value: new THREE.Color('#8cd7eb') },
    uMidColor: { value: new THREE.Color('#c2edf6') },
    uHorizonColor: { value: new THREE.Color('#eef9fc') },
    uOpacity: { value: 0.55 },
    uMoonDir: { value: new THREE.Vector3(0, 0.5, -1) },
    uNightFactor: { value: 0 },
  };

  const atmosMat = new THREE.ShaderMaterial({
    uniforms: atmosUniforms,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform float uOpacity;
      uniform vec3 uMoonDir;
      uniform float uNightFactor;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
        col = mix(col, uTopColor, smoothstep(0.22, 0.82, h));
        // Subtle moonlit atmospheric glow at night
        float moonDot = max(dot(dir, normalize(uMoonDir)), 0.0);
        col += vec3(0.24, 0.36, 0.62) * pow(moonDot, 12.0) * 0.35 * uNightFactor;
        gl_FragColor = vec4(col, uOpacity);
      }
    `,
  });

  const atmosDome = new THREE.Mesh(new THREE.SphereGeometry(320, 32, 24), atmosMat);
  scene.add(atmosDome);

  // 3. Twinkling Starfield (visible at dusk & night)
  const starCount = 1500;
  const starPositions = new Float32Array(starCount * 3);
  const starSizes = new Float32Array(starCount);
  const starPhases = new Float32Array(starCount);
  const starColors = new Float32Array(starCount * 3);

  const palette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#d7e8ff'),
    new THREE.Color('#fff1dc'),
    new THREE.Color('#bcd7ff'),
  ];

  let s = 9001;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  for (let i = 0; i < starCount; i++) {
    const theta = rand() * Math.PI * 2;
    const u = rand() * 0.96 + 0.04; // strictly above horizon
    const phi = Math.acos(u);
    const radius = 290;

    starPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = radius * Math.cos(phi);
    starPositions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

    starSizes[i] = 1.1 + Math.pow(rand(), 2.8) * 3.2;
    starPhases[i] = rand() * Math.PI * 2;

    const c = palette[Math.floor(rand() * palette.length)];
    starColors[i * 3] = c.r;
    starColors[i * 3 + 1] = c.g;
    starColors[i * 3 + 2] = c.b;
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhases, 1));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));

  const starUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0 },
  };

  const starMat = new THREE.ShaderMaterial({
    uniforms: starUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
    vertexShader: `
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      varying float vTwinkle;
      varying vec3 vColor;
      void main() {
        vColor = color;
        vTwinkle = 0.62 + 0.38 * sin(uTime * 1.9 + aPhase);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * (260.0 / -mvPos.z);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying float vTwinkle;
      varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float core = smoothstep(0.5, 0.05, d);
        gl_FragColor = vec4(vColor, core * vTwinkle * uOpacity);
      }
    `,
  });

  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // 4. Visible Glowing Full Moon & Atmospheric Halo
  const moonGroup = new THREE.Group();
  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(9.2, 36, 36),
    new THREE.MeshBasicMaterial({
      map: createMoonTexture(),
      color: new THREE.Color('#f6faff'),
      fog: false,
      transparent: true,
      opacity: 0,
    })
  );
  const moonHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createHaloTexture(),
      color: new THREE.Color('#b6d4ff'),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  moonHalo.scale.set(66, 66, 1);
  moonGroup.add(moonMesh, moonHalo);
  scene.add(moonGroup);

  // 5. Real-Time Shadow-Casting Sun DirectionalLight
  const sunLight = new THREE.DirectionalLight('#fff8ee', 2.4);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 52;
  const shadowExtent = 9.5;
  sunLight.shadow.camera.left = -shadowExtent;
  sunLight.shadow.camera.right = shadowExtent;
  sunLight.shadow.camera.top = shadowExtent;
  sunLight.shadow.camera.bottom = -shadowExtent;
  sunLight.shadow.bias = -0.00045;
  sunLight.shadow.normalBias = 0.025;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // 6. Real-Time Shadow-Casting Moon DirectionalLight (wider frustum so long tree shadows stretch cleanly across the water)
  const moonLight = new THREE.DirectionalLight('#b4d2ff', 0);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(2048, 2048);
  moonLight.shadow.camera.near = 2;
  moonLight.shadow.camera.far = 65;
  const moonShadowExtent = 14.5;
  moonLight.shadow.camera.left = -moonShadowExtent;
  moonLight.shadow.camera.right = moonShadowExtent;
  moonLight.shadow.camera.top = moonShadowExtent;
  moonLight.shadow.camera.bottom = -moonShadowExtent;
  moonLight.shadow.bias = -0.00045;
  moonLight.shadow.normalBias = 0.025;
  scene.add(moonLight);
  scene.add(moonLight.target);

  // 7. Hemisphere Ambient Bounce (Sky + Water Reflection Bounce)
  const hemiLight = new THREE.HemisphereLight('#c8eef9', '#7ac4d6', 1.15);
  scene.add(hemiLight);

  // Subtle soft fill to preserve delicate trunk/blossom definition on shadowed sides
  const fillLight = new THREE.DirectionalLight('#d8f0ff', 0.35);
  fillLight.position.set(-8, 4, -6);
  scene.add(fillLight);

  // Distance fog seamlessly dissolving far water edge into the horizon
  const fog = new THREE.FogExp2('#e4f6fb', 0.0115);
  scene.fog = fog;

  // Dynamic PMREM Environment Map generator (throttled for zero stutter)
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();
  let envRT: THREE.WebGLRenderTarget | null = null;
  let lastEnvKey = '';

  const envScene = new THREE.Scene();
  const envSky = new Sky();
  envSky.scale.setScalar(100);
  const envDomeMat = atmosMat.clone();
  const envDome = new THREE.Mesh(new THREE.SphereGeometry(80, 16, 12), envDomeMat);
  envScene.add(envSky, envDome);

  const tmpSunDir = new THREE.Vector3();
  const tmpMoonDir = new THREE.Vector3();

  // Reusable color keyframes
  const cDaySkyTop = new THREE.Color('#8cd7ec');
  const cDaySkyMid = new THREE.Color('#c8eff9');
  const cDayHorizon = new THREE.Color('#f1fbfe');

  const cSunsetSkyTop = new THREE.Color('#3b4c7a');
  const cSunsetSkyMid = new THREE.Color('#df8b78');
  const cSunsetHorizon = new THREE.Color('#ffbe88');

  const cNightSkyTop = new THREE.Color('#040916');
  const cNightSkyMid = new THREE.Color('#0c1830');
  const cNightHorizon = new THREE.Color('#182a4c');

  const cDayWater = new THREE.Color('#89d1e0');
  const cSpringWater = new THREE.Color('#9cd7e3');
  const cAutumnWater = new THREE.Color('#7eb3be');
  const cWinterIceDay = new THREE.Color('#cbe7f8');
  const cSunsetWater = new THREE.Color('#5a5a75');
  const cNightWater = new THREE.Color('#13284a');
  const cWinterIceNight = new THREE.Color('#1f3b64');

  const cDaySun = new THREE.Color('#fffaf0');
  const cSpringSun = new THREE.Color('#f4f9ff');
  const cAutumnSun = new THREE.Color('#ffdeb5');
  const cWinterSun = new THREE.Color('#e2f1ff');
  const cSunsetSun = new THREE.Color('#ff894c');
  const cMoonSpec = new THREE.Color('#dceaff');

  const cSpringSkyTop = new THREE.Color('#a7dceb');
  const cSpringSkyMid = new THREE.Color('#dcf3f8');
  const cSpringHorizon = new THREE.Color('#f6fbfc');

  const cAutumnSkyTop = new THREE.Color('#8ec1d6');
  const cAutumnSkyMid = new THREE.Color('#dce2e0');
  const cAutumnHorizon = new THREE.Color('#f7ede2');

  const cWinterSkyTop = new THREE.Color('#9ebfd9');
  const cWinterSkyMid = new THREE.Color('#d2e4f2');
  const cWinterHorizon = new THREE.Color('#edf5fb');

  const cHemiDaySky = new THREE.Color('#cef0fa');
  const cHemiDayGnd = new THREE.Color('#7fc8da');
  const cHemiSunsetSky = new THREE.Color('#ffb58a');
  const cHemiSunsetGnd = new THREE.Color('#4a3c58');
  const cHemiNightSky = new THREE.Color('#4d72b0');
  const cHemiNightGnd = new THREE.Color('#192c4e');

  const updateEnvironmentMap = () => {
    const seasonKey = `${Math.round(seasonWeights.spring * 4)}_${Math.round(seasonWeights.autumn * 4)}_${Math.round(seasonWeights.winter * 4)}`;
    const key = `${Math.round(state.timeHours * 6)}_${Math.round(state.azimuthDeg / 8)}_${seasonKey}`;
    if (key === lastEnvKey) return;
    lastEnvKey = key;

    envSky.material.uniforms['sunPosition'].value.copy(skyUniforms['sunPosition'].value);
    envSky.material.uniforms['turbidity'].value = skyUniforms['turbidity'].value;
    envSky.material.uniforms['rayleigh'].value = skyUniforms['rayleigh'].value;
    envSky.material.uniforms['mieCoefficient'].value = skyUniforms['mieCoefficient'].value;
    envSky.material.uniforms['mieDirectionalG'].value = skyUniforms['mieDirectionalG'].value;

    envDomeMat.uniforms['uTopColor'].value.copy(atmosUniforms.uTopColor.value);
    envDomeMat.uniforms['uMidColor'].value.copy(atmosUniforms.uMidColor.value);
    envDomeMat.uniforms['uHorizonColor'].value.copy(atmosUniforms.uHorizonColor.value);
    envDomeMat.uniforms['uOpacity'].value = atmosUniforms.uOpacity.value;
    envDomeMat.uniforms['uMoonDir'].value.copy(atmosUniforms.uMoonDir.value);
    envDomeMat.uniforms['uNightFactor'].value = atmosUniforms.uNightFactor.value;

    const nextRT = pmremGenerator.fromScene(envScene, 0.04);
    scene.environment = nextRT.texture;
    if (envRT) envRT.dispose();
    envRT = nextRT;
  };

  const applyTime = () => {
    const h = ((state.timeHours % 24) + 24) % 24;
    // Solar elevation angle: sunrise ~06:00, zenith 12:00 (~62 deg), sunset ~18:00
    const dayAngle = ((h - 6) / 24) * Math.PI * 2;
    const sunElev = Math.sin(dayAngle) * THREE.MathUtils.degToRad(62);
    // Natural east-to-west arc plus user azimuth offset
    const baseAzimuth = Math.PI * 0.15 + ((h - 6) / 12) * Math.PI * 0.85;
    const az = baseAzimuth + THREE.MathUtils.degToRad(state.azimuthDeg);

    const cosElev = Math.cos(sunElev);
    tmpSunDir.set(
      Math.cos(az) * cosElev,
      Math.sin(sunElev),
      Math.sin(az) * cosElev
    ).normalize();

    // Moon arcs cleanly across the upper rear night sky (-Z hemisphere) right inside the default camera framing
    // (~12° elevation at 22:30) so the glowing full moon reflects on the water and casts long tree shadows forward.
    const moonElev = Math.max(-0.32, -Math.sin(dayAngle) * THREE.MathUtils.degToRad(11.5) + 0.028);
    const nightClock = h < 12 ? h + 24 : h; // 18..30 across the night
    const moonAz = -Math.PI * 0.41 + (nightClock - 22.5) * 0.14 + THREE.MathUtils.degToRad(state.azimuthDeg + 38) * 0.65;
    tmpMoonDir.set(
      Math.cos(moonAz) * Math.cos(moonElev),
      Math.sin(moonElev),
      Math.sin(moonAz) * Math.cos(moonElev)
    ).normalize();

    state.sunDir.copy(tmpSunDir);

    const elevDeg = THREE.MathUtils.radToDeg(sunElev);
    // Smooth transitions:
    // dayFactor: 1 during full day (> 14 deg), 0 below -4 deg
    const dayFactor = THREE.MathUtils.smoothstep(elevDeg, -4, 18);
    const nightFactor = 1 - THREE.MathUtils.smoothstep(elevDeg, -10, 6);
    // Twilight peaks around sunrise & sunset (-5 deg to +16 deg)
    const twilightFactor = Math.sin(THREE.MathUtils.clamp((elevDeg + 8) / 26, 0, 1) * Math.PI) * (1 - nightFactor * 0.65);

    state.nightFactor = nightFactor;
    state.twilightFactor = twilightFactor;

    // Sky shader parameters
    skyUniforms['sunPosition'].value.copy(tmpSunDir).multiplyScalar(100);
    skyUniforms['turbidity'].value = THREE.MathUtils.lerp(2.2, 8.5, twilightFactor);
    skyUniforms['rayleigh'].value = THREE.MathUtils.lerp(1.1, 3.0, twilightFactor);
    skyUniforms['mieCoefficient'].value = THREE.MathUtils.lerp(0.003, 0.015, twilightFactor);
    skyUniforms['mieDirectionalG'].value = THREE.MathUtils.lerp(0.78, 0.92, twilightFactor);
    sky.visible = nightFactor < 0.98;

    // Seasonal daytime sky & sunlight profiles:
    // Summer = current crisp bright light; Spring = softer/paler sun & misty pastel sky;
    // Autumn = warm golden amber tone; Winter = crisp cool frosty light
    const seasonTop = cDaySkyTop
      .clone()
      .lerp(cSpringSkyTop, seasonWeights.spring)
      .lerp(cAutumnSkyTop, seasonWeights.autumn)
      .lerp(cWinterSkyTop, seasonWeights.winter);
    const seasonMid = cDaySkyMid
      .clone()
      .lerp(cSpringSkyMid, seasonWeights.spring)
      .lerp(cAutumnSkyMid, seasonWeights.autumn)
      .lerp(cWinterSkyMid, seasonWeights.winter);
    const seasonHor = cDayHorizon
      .clone()
      .lerp(cSpringHorizon, seasonWeights.spring)
      .lerp(cAutumnHorizon, seasonWeights.autumn)
      .lerp(cWinterHorizon, seasonWeights.winter);

    const topCol = seasonTop.lerp(cSunsetSkyTop, twilightFactor).lerp(cNightSkyTop, nightFactor);
    const midCol = seasonMid.lerp(cSunsetSkyMid, twilightFactor).lerp(cNightSkyMid, nightFactor);
    const horCol = seasonHor.lerp(cSunsetHorizon, twilightFactor).lerp(cNightHorizon, nightFactor);

    atmosUniforms.uTopColor.value.copy(topCol);
    atmosUniforms.uMidColor.value.copy(midCol);
    atmosUniforms.uHorizonColor.value.copy(horCol);
    // Keep partial transparency during golden hour so physical sun disc shines through; slightly softer veil in Spring/Winter
    const seasonalVeil = seasonWeights.spring * 0.14 + seasonWeights.winter * 0.18;
    atmosUniforms.uOpacity.value = THREE.MathUtils.clamp(
      (0.56 + seasonalVeil) * dayFactor + 0.22 * twilightFactor + 0.99 * nightFactor,
      0.24,
      0.995
    );
    atmosUniforms.uMoonDir.value.copy(tmpMoonDir);
    atmosUniforms.uNightFactor.value = nightFactor;

    // Stars & Moon visibility
    starUniforms.uOpacity.value = THREE.MathUtils.smoothstep(nightFactor, 0.22, 0.92);
    moonGroup.position.copy(tmpMoonDir).multiplyScalar(235);
    const moonVisible = THREE.MathUtils.smoothstep(tmpMoonDir.y, -0.02, 0.1) * THREE.MathUtils.smoothstep(nightFactor, 0.14, 0.72);
    (moonMesh.material as THREE.MeshBasicMaterial).opacity = moonVisible;
    (moonHalo.material as THREE.SpriteMaterial).opacity = moonVisible * 0.92;
    moonGroup.visible = moonVisible > 0.01;

    // Directional Sun Light & Shadows (Spring has noticeably softer/paler sun than Summer)
    const seasonSunMult =
      1.0 * seasonWeights.summer +
      0.66 * seasonWeights.spring +
      0.9 * seasonWeights.autumn +
      0.78 * seasonWeights.winter;
    const sunIntensity = (Math.pow(dayFactor, 0.85) * 2.55 + twilightFactor * 0.65) * seasonSunMult;
    sunLight.intensity = sunIntensity;

    const seasonSunColor = cDaySun
      .clone()
      .lerp(cSpringSun, seasonWeights.spring)
      .lerp(cAutumnSun, seasonWeights.autumn)
      .lerp(cWinterSun, seasonWeights.winter);
    sunLight.color.copy(seasonSunColor).lerp(cSunsetSun, twilightFactor * 0.92);
    sunLight.position.copy(tmpSunDir).multiplyScalar(20);
    sunLight.castShadow = sunIntensity > 0.18;

    // Directional Moon Light & Shadows (casts crisp moonlit shadows of the sakura tree onto the water!)
    const moonElevFactor = THREE.MathUtils.smoothstep(tmpMoonDir.y, 0.02, 0.22);
    const moonIntensity = nightFactor * moonElevFactor * 2.15;
    moonLight.intensity = moonIntensity;
    moonLight.position.copy(tmpMoonDir).multiplyScalar(24);
    moonLight.castShadow = moonIntensity > 0.12 && !sunLight.castShadow;

    // Active light direction for water specular shimmer
    if (nightFactor > 0.65 && tmpMoonDir.y > 0) {
      state.activeLightDir.copy(tmpMoonDir);
    } else {
      state.activeLightDir.copy(tmpSunDir);
    }

    // Hemisphere ambient & gentle fill (Spring slightly softer ambient fill; Winter bright snow bounce)
    hemiLight.color.copy(cHemiDaySky).lerp(cHemiSunsetSky, twilightFactor).lerp(cHemiNightSky, nightFactor);
    hemiLight.groundColor.copy(cHemiDayGnd).lerp(cHemiSunsetGnd, twilightFactor).lerp(cHemiNightGnd, nightFactor);
    const seasonHemiDay =
      1.22 * seasonWeights.summer +
      1.32 * seasonWeights.spring +
      1.12 * seasonWeights.autumn +
      1.28 * seasonWeights.winter;
    hemiLight.intensity = THREE.MathUtils.lerp(seasonHemiDay, 0.88, nightFactor);

    fillLight.color.copy(hemiLight.color);
    fillLight.intensity = THREE.MathUtils.lerp(0.32, 0.34, nightFactor);

    // Horizon fog matches sky horizon seamlessly (slightly softer spring mist & crisp winter haze)
    fog.color.copy(horCol);
    const seasonFogDay =
      0.0112 * seasonWeights.summer +
      0.0138 * seasonWeights.spring +
      0.0118 * seasonWeights.autumn +
      0.0132 * seasonWeights.winter;
    fog.density = THREE.MathUtils.lerp(seasonFogDay, 0.0075, nightFactor);

    // Water / Frozen Ice colors & distortion (Winter drops ripple distortion near zero for razor-sharp ice reflections!)
    const seasonWaterDay = cDayWater
      .clone()
      .lerp(cSpringWater, seasonWeights.spring)
      .lerp(cAutumnWater, seasonWeights.autumn)
      .lerp(cWinterIceDay, seasonWeights.winter);
    const seasonWaterNight = cNightWater.clone().lerp(cWinterIceNight, seasonWeights.winter);

    state.waterColor
      .copy(seasonWaterDay)
      .lerp(cSunsetWater, twilightFactor * 0.85 * (1 - seasonWeights.winter * 0.35))
      .lerp(seasonWaterNight, nightFactor);
    state.waterSpecularColor.copy(seasonSunColor).lerp(cSunsetSun, twilightFactor).lerp(cMoonSpec, nightFactor);

    const liquidDistortion = THREE.MathUtils.lerp(0.35, 0.18, nightFactor);
    state.waterDistortion = THREE.MathUtils.lerp(liquidDistortion, 0.018, seasonWeights.winter);

    // Exposure tuning for realistic dynamic range (Spring softer/paler exposure)
    const seasonDayExp =
      0.98 * seasonWeights.summer +
      0.93 * seasonWeights.spring +
      0.97 * seasonWeights.autumn +
      0.96 * seasonWeights.winter;
    renderer.toneMappingExposure = THREE.MathUtils.lerp(seasonDayExp, 1.08, nightFactor) + twilightFactor * 0.05;

    updateEnvironmentMap();
  };

  applyTime();

  return {
    state,
    setTime(timeHours: number, azimuthDeg?: number) {
      state.timeHours = ((timeHours % 24) + 24) % 24;
      if (azimuthDeg !== undefined) {
        state.azimuthDeg = azimuthDeg;
      }
      applyTime();
    },
    setSeasonWeights(weights: SeasonWeights) {
      seasonWeights = { ...weights };
      applyTime();
    },
    update(elapsed: number) {
      starUniforms.uTime.value = elapsed;
    },
  };
}
