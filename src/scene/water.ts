import * as THREE from 'three';
import { Water } from 'three/examples/jsm/objects/Water.js';

export interface WaterHandle {
  group: THREE.Group;
  water: Water;
  update: (
    delta: number,
    sunDir: THREE.Vector3,
    waterColor: THREE.Color,
    specularColor: THREE.Color,
    distortion: number,
    nightFactor: number,
    winterFactor: number
  ) => void;
}

/**
 * Generates a delicate translucent frozen lake ice surface texture (512x512 RGBA):
 * hairline glacial fractures, soft frost grain, and pale icy sheen so clear tree
 * reflections shine straight through the ice surface underneath.
 */
function createFrozenIceOverlayTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  let s = 314159;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  // Subtle pale glacial sheen tint across the ice sheet (very low alpha so mirror reflection stays crisp!)
  ctx.fillStyle = 'rgba(218, 240, 255, 0.22)';
  ctx.fillRect(0, 0, size, size);

  // Soft wispy snow-drift frost clouds dusted lightly across the ice
  for (let i = 0; i < 36; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const r = 28 + rand() * 72;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    grad.addColorStop(0, 'rgba(242, 250, 255, 0.22)');
    grad.addColorStop(0.6, 'rgba(225, 242, 255, 0.08)');
    grad.addColorStop(1, 'rgba(225, 242, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Delicate crisp ice fractures kept clear of tile edges so tiling has zero straight seams
  ctx.lineCap = 'round';
  const margin = 36;
  for (let i = 0; i < 32; i++) {
    let x = margin + rand() * (size - margin * 2);
    let y = margin + rand() * (size - margin * 2);
    let angle = rand() * Math.PI * 2;
    const segs = 3 + Math.floor(rand() * 5);
    ctx.strokeStyle = `rgba(245, 252, 255, ${(0.22 + rand() * 0.28).toFixed(2)})`;
    ctx.lineWidth = 0.65 + rand() * 0.95;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let k = 0; k < segs; k++) {
      angle += (rand() - 0.5) * 0.85;
      const len = 14 + rand() * 34;
      const nx = x + Math.cos(angle) * len;
      const ny = y + Math.sin(angle) * len;
      if (nx < margin || nx > size - margin || ny < margin || ny > size - margin) break;
      x = nx;
      y = ny;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Tiny trapped air bubbles & sparkling frost specks
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = `rgba(255, 255, 255, ${(0.18 + rand() * 0.38).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, 0.6 + rand() * 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.anisotropy = 4;
  return tex;
}

export async function createReflectiveWater(textureLoader: THREE.TextureLoader): Promise<WaterHandle> {
  const group = new THREE.Group();
  group.name = 'ReflectiveWaterGroup';

  const waterNormals = await textureLoader.loadAsync('./assets/textures/water/waternormals.jpg');
  waterNormals.wrapS = THREE.RepeatWrapping;
  waterNormals.wrapT = THREE.RepeatWrapping;

  const waterGeometry = new THREE.PlaneGeometry(360, 360);
  const water = new Water(waterGeometry, {
    textureWidth: 1024,
    textureHeight: 1024,
    waterNormals,
    sunDirection: new THREE.Vector3(0.4, 0.7, 0.4).normalize(),
    sunColor: 0xffffff,
    waterColor: 0x89d1e0,
    distortionScale: 0.36,
    fog: true,
  });

  water.rotation.x = -Math.PI / 2;
  water.position.y = 0;

  // Fine calm mirror-like shimmer so tree, lantern & moon reflections stay crisp
  const uniforms = water.material.uniforms;
  uniforms['size'].value = 3.2;

  // Translucent frozen ice crust overlay (visible only in Winter):
  // Hairline ice cracks & subtle glacial frost while keeping mirror tree reflections crystal-clear!
  // Single-sided FrontSide (+Y) so it does not obstruct the mirrored reflection pass underneath.
  const iceOverlayMat = new THREE.MeshStandardMaterial({
    map: createFrozenIceOverlayTexture(),
    color: new THREE.Color('#eef7ff'),
    transparent: true,
    opacity: 0,
    roughness: 0.14,
    metalness: 0.08,
    depthWrite: false,
    fog: true,
  });
  const iceOverlayPlane = new THREE.Mesh(new THREE.PlaneGeometry(320, 320), iceOverlayMat);
  iceOverlayPlane.rotation.x = -Math.PI / 2;
  iceOverlayPlane.position.y = 0.004;
  iceOverlayPlane.receiveShadow = true;
  iceOverlayPlane.visible = false;
  iceOverlayPlane.renderOrder = 1;

  // Soft shadow receiver on the water/ice surface for Moon (and subtle Sun) shadows only.
  // The Japanese lantern has castShadow = false, so it never creates dark shadows here.
  const shadowMat = new THREE.ShadowMaterial({
    color: new THREE.Color('#040c1e'),
    opacity: 0.14,
    transparent: true,
    depthWrite: false,
  });
  const waterShadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(72, 72), shadowMat);
  waterShadowPlane.rotation.x = -Math.PI / 2;
  waterShadowPlane.position.y = 0.009;
  waterShadowPlane.receiveShadow = true;
  waterShadowPlane.renderOrder = 2;

  group.add(water, iceOverlayPlane, waterShadowPlane);

  const dayShadowColor = new THREE.Color('#1c485a');
  const nightShadowColor = new THREE.Color('#030918');

  return {
    group,
    water,
    update(delta, sunDir, waterColor, specularColor, distortion, nightFactor, winterFactor) {
      // Freeze ripple movement smoothly to zero as water turns to ice in Winter
      const rippleSpeed = THREE.MathUtils.lerp(0.22, 0.0, winterFactor);
      uniforms['time'].value += delta * rippleSpeed;
      uniforms['sunDirection'].value.copy(sunDir).normalize();
      uniforms['waterColor'].value.copy(waterColor);
      uniforms['sunColor'].value.copy(specularColor);
      uniforms['distortionScale'].value = distortion;

      // Subtle crystalline ice overlay with clear tree reflections shining straight through
      iceOverlayPlane.visible = winterFactor > 0.01;
      iceOverlayMat.opacity = winterFactor * THREE.MathUtils.lerp(0.46, 0.34, nightFactor);

      // Soft translucent moonlight shadow over the water/ice so mirror reflections remain visible underneath
      shadowMat.color.copy(dayShadowColor).lerp(nightShadowColor, nightFactor);
      shadowMat.opacity = THREE.MathUtils.lerp(0.12, 0.36, nightFactor);
    },
  };
}
