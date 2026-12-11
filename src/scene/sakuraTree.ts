import * as THREE from 'three';
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js';
import type { SeasonWeights } from './seasons';

export interface SakuraTreeHandle {
  group: THREE.Group;
  update: (
    elapsed: number,
    nightFactor: number,
    sunDir: THREE.Vector3,
    seasonWeights: SeasonWeights,
    seasonDirty: boolean
  ) => void;
}

interface BranchSpec {
  points: [number, number, number][];
  radiusStart: number;
  radiusEnd: number;
  tubularSegments?: number;
  radialSegments?: number;
  twists?: number;
}

interface CanopyPadSpec {
  center: [number, number, number];
  radiusX: number;
  radiusY: number;
  radiusZ: number;
  count: number;
  scaleRange: [number, number];
}

function createSeededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Builds an organically tapered, slightly gnarled 3D tube along a CatmullRomCurve3.
 */
function createTaperedBranchGeometry(spec: BranchSpec, rand: () => number): THREE.BufferGeometry {
  const curvePoints = spec.points.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(curvePoints, false, 'catmullrom', 0.5);
  const tubularSegments = spec.tubularSegments ?? 26;
  const radialSegments = spec.radialSegments ?? 10;
  const frames = curve.computeFrenetFrames(tubularSegments, false);

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const vertex = new THREE.Vector3();
  const normal = new THREE.Vector3();

  const phaseOffset = rand() * Math.PI * 2;
  const twistRate = spec.twists ?? 1.2;

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, P);
    N.copy(frames.normals[i]);
    B.copy(frames.binormals[i]);

    // Smooth root flare near t=0 and gradual natural taper
    const baseRadius = THREE.MathUtils.lerp(spec.radiusStart, spec.radiusEnd, Math.pow(t, 0.85));
    const rootFlare = spec.radiusStart > 0.14 ? Math.pow(Math.max(0, 1 - t * 4.2), 2.2) * 0.11 : 0;

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const twistedV = v + t * twistRate + phaseOffset;
      const ridge =
        1 +
        0.075 * Math.sin(twistedV * 3 + t * 5) +
        0.04 * Math.cos(twistedV * 5 - t * 3);
      const r = (baseRadius + rootFlare * (0.7 + 0.5 * Math.sin(v * 4 + phaseOffset))) * ridge;

      const sin = Math.sin(v);
      const cos = -Math.cos(v);

      normal.x = cos * N.x + sin * B.x;
      normal.y = cos * N.y + sin * B.y;
      normal.z = cos * N.z + sin * B.z;
      normal.normalize();

      vertex.copy(P).addScaledVector(normal, r);

      positions.push(vertex.x, vertex.y, vertex.z);
      normals.push(normal.x, normal.y, normal.z);
      uvs.push(j / radialSegments, t * 4.0);
    }
  }

  for (let i = 1; i <= tubularSegments; i++) {
    for (let j = 1; j <= radialSegments; j++) {
      const a = (radialSegments + 1) * (i - 1) + (j - 1);
      const b = (radialSegments + 1) * i + (j - 1);
      const c = (radialSegments + 1) * i + j;
      const d = (radialSegments + 1) * (i - 1) + j;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Generates a high-detail neutral-luminance cherry blossom cluster texture (512x512 RGBA)
 * so instance colors tint accurately for Summer pink, Spring blush, and Winter snow-caps.
 */
function createSakuraClusterTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const rand = createSeededRandom(4207);

  // Soft neutral interior base for fullness without hard holes
  const baseGrad = ctx.createRadialGradient(size * 0.5, size * 0.5, 22, size * 0.5, size * 0.5, size * 0.44);
  baseGrad.addColorStop(0, 'rgba(232, 228, 230, 0.72)');
  baseGrad.addColorStop(0.55, 'rgba(244, 242, 244, 0.34)');
  baseGrad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.arc(size * 0.5, size * 0.5, size * 0.44, 0, Math.PI * 2);
  ctx.fill();

  const drawFlower = (cx: number, cy: number, radius: number, rot: number, brightness: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    // 5 notched sakura petals (neutral bright white-to-light-grey shading so instance color drives exact hue)
    for (let p = 0; p < 5; p++) {
      ctx.save();
      ctx.rotate((p * Math.PI * 2) / 5);

      const grad = ctx.createRadialGradient(0, radius * 0.25, radius * 0.05, 0, radius * 0.65, radius * 0.95);
      const outer = Math.min(255, Math.round(252 * brightness));
      const mid = Math.min(255, Math.round(238 * brightness));
      const inner = Math.min(255, Math.round(206 * brightness));

      grad.addColorStop(0, `rgba(${inner}, ${inner}, ${inner}, 0.96)`);
      grad.addColorStop(0.55, `rgba(${mid}, ${mid}, ${mid}, 0.95)`);
      grad.addColorStop(1, `rgba(${outer}, ${outer}, ${outer}, 0.92)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-radius * 0.48, radius * 0.28, -radius * 0.52, radius * 0.88, -radius * 0.1, radius * 0.98);
      ctx.lineTo(0, radius * 0.82); // sakura petal notch
      ctx.lineTo(radius * 0.1, radius * 0.98);
      ctx.bezierCurveTo(radius * 0.52, radius * 0.88, radius * 0.48, radius * 0.28, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Subtle shaded blossom core & light stamens
    const core = ctx.createRadialGradient(0, 0, 1, 0, 0, radius * 0.24);
    core.addColorStop(0, 'rgba(148, 138, 144, 0.78)');
    core.addColorStop(1, 'rgba(210, 205, 208, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.24, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 250, 236, 0.88)';
    for (let s = 0; s < 5; s++) {
      const a = (s * Math.PI * 2) / 5 + 0.3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * radius * 0.17, Math.sin(a) * radius * 0.17, Math.max(1.2, radius * 0.045), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  };

  for (let i = 0; i < 28; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = Math.pow(rand(), 0.65) * size * 0.34;
    const cx = size * 0.5 + Math.cos(angle) * dist;
    const cy = size * 0.5 + Math.sin(angle) * dist;
    const radius = 26 + rand() * 30;
    const brightness = 0.84 + rand() * 0.2;
    drawFlower(cx, cy, radius, rand() * Math.PI * 2, brightness);
  }

  for (let i = 0; i < 18; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = size * (0.31 + rand() * 0.12);
    const cx = size * 0.5 + Math.cos(angle) * dist;
    const cy = size * 0.5 + Math.sin(angle) * dist;
    const radius = 14 + rand() * 14;
    drawFlower(cx, cy, radius, rand() * Math.PI * 2, 0.92 + rand() * 0.12);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a pointed autumn foliage leaf cluster texture (512x512 RGBA, neutral luminance)
 * matching the lance-shaped leaves in the user's autumn palette image.
 */
function createAutumnLeafClusterTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const rand = createSeededRandom(8811);

  // Soft interior fill
  const baseGrad = ctx.createRadialGradient(size * 0.5, size * 0.5, 20, size * 0.5, size * 0.5, size * 0.42);
  baseGrad.addColorStop(0, 'rgba(215, 205, 198, 0.68)');
  baseGrad.addColorStop(0.6, 'rgba(235, 228, 222, 0.28)');
  baseGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.arc(size * 0.5, size * 0.5, size * 0.42, 0, Math.PI * 2);
  ctx.fill();

  const drawLeaf = (cx: number, cy: number, len: number, width: number, rot: number, shade: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    const grad = ctx.createLinearGradient(0, -len * 0.5, 0, len * 0.5);
    const vTop = Math.min(255, Math.round(252 * shade));
    const vBot = Math.min(255, Math.round(186 * shade));
    grad.addColorStop(0, `rgba(${vTop}, ${vTop}, ${vTop}, 0.96)`);
    grad.addColorStop(1, `rgba(${vBot}, ${vBot}, ${vBot}, 0.94)`);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -len * 0.5);
    ctx.bezierCurveTo(width * 0.65, -len * 0.2, width * 0.6, len * 0.25, 0, len * 0.5);
    ctx.bezierCurveTo(-width * 0.6, len * 0.25, -width * 0.65, -len * 0.2, 0, -len * 0.5);
    ctx.closePath();
    ctx.fill();

    // Subtle midrib vein
    ctx.strokeStyle = `rgba(${Math.round(135 * shade)}, ${Math.round(125 * shade)}, ${Math.round(118 * shade)}, 0.45)`;
    ctx.lineWidth = Math.max(1.2, width * 0.06);
    ctx.beginPath();
    ctx.moveTo(0, -len * 0.42);
    ctx.lineTo(0, len * 0.46);
    ctx.stroke();

    ctx.restore();
  };

  for (let i = 0; i < 42; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = Math.pow(rand(), 0.62) * size * 0.35;
    const cx = size * 0.5 + Math.cos(angle) * dist;
    const cy = size * 0.5 + Math.sin(angle) * dist;
    const len = 48 + rand() * 44;
    const width = len * (0.42 + rand() * 0.16);
    const shade = 0.72 + rand() * 0.3;
    drawLeaf(cx, cy, len, width, rand() * Math.PI * 2, shade);
  }

  for (let i = 0; i < 20; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = size * (0.32 + rand() * 0.12);
    const cx = size * 0.5 + Math.cos(angle) * dist;
    const cy = size * 0.5 + Math.sin(angle) * dist;
    const len = 30 + rand() * 24;
    drawLeaf(cx, cy, len, len * 0.45, rand() * Math.PI * 2, 0.85 + rand() * 0.18);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Crossed 3-card foliage cluster geometry so blossom sprays look volumetric from every orbit angle.
 */
function createCrossedClusterGeometry(): THREE.BufferGeometry {
  const planes: THREE.PlaneGeometry[] = [];
  const p1 = new THREE.PlaneGeometry(1, 1);
  p1.rotateY(0);
  planes.push(p1);

  const p2 = new THREE.PlaneGeometry(1, 1);
  p2.rotateY(Math.PI / 3);
  p2.rotateX(0.24);
  planes.push(p2);

  const p3 = new THREE.PlaneGeometry(1, 1);
  p3.rotateY((Math.PI * 2) / 3);
  p3.rotateZ(-0.22);
  planes.push(p3);

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let indexOffset = 0;

  for (const p of planes) {
    const pos = p.attributes.position;
    const uv = p.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      positions.push(vx, vy, vz);
      // Soft spherical outward normal so lighting wraps gently around blossom clouds
      const n = new THREE.Vector3(vx, vy + 0.55, vz).normalize();
      normals.push(n.x, n.y, n.z);
      uvs.push(uv.getX(i), uv.getY(i));
    }
    const idx = p.index!;
    for (let i = 0; i < idx.count; i++) {
      indices.push(idx.getX(i) + indexOffset);
    }
    indexOffset += pos.count;
    p.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  merged.setIndex(indices);
  return merged;
}

/**
 * Generates a realistic knife-scratched wood carving texture + recessed bump map:
 * a rustic hand-carved heart with "I Love You" etched inside, revealing warm inner wood.
 */
function createLoveCarvingTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  const rand = createSeededRandom(1402);

  // Helper to draw scratchy, hand-etched multi-pass carved strokes
  const drawCarvedPath = (
    points: [number, number][],
    baseWidth: number,
    passes = 4
  ) => {
    // Subtle dark groove rim shadow first
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(22, 14, 10, 0.55)';
    ctx.lineWidth = baseWidth + 4;
    ctx.beginPath();
    points.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
    ctx.restore();

    // Recessed groove in bump map
    bctx.save();
    bctx.lineCap = 'round';
    bctx.lineJoin = 'round';
    bctx.strokeStyle = '#181818';
    bctx.lineWidth = baseWidth + 2;
    bctx.beginPath();
    points.forEach(([x, y], idx) => (idx === 0 ? bctx.moveTo(x, y) : bctx.lineTo(x, y)));
    bctx.stroke();
    bctx.restore();

    // Multi-pass pale exposed wood scratches
    for (let p = 0; p < passes; p++) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const tone = p % 2 === 0 ? 'rgba(228, 182, 122, 0.82)' : 'rgba(202, 148, 86, 0.72)';
      ctx.strokeStyle = tone;
      ctx.lineWidth = Math.max(1.5, baseWidth * (0.45 + rand() * 0.45));
      ctx.beginPath();
      points.forEach(([x, y], idx) => {
        const jx = x + (rand() - 0.5) * 4.5;
        const jy = y + (rand() - 0.5) * 4.5;
        if (idx === 0) ctx.moveTo(jx, jy);
        else ctx.lineTo(jx, jy);
      });
      ctx.stroke();
      ctx.restore();
    }
  };

  // 1. Hand-carved heart outline (slightly organic asymmetric shape like the reference photo)
  const heartPts: [number, number][] = [];
  const steps = 44;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const hx = 16 * Math.pow(Math.sin(t), 3);
    const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    const px = size * 0.5 + hx * 11.4 + (rand() - 0.5) * 3.5;
    const py = size * 0.47 + hy * 11.8 + (rand() - 0.5) * 3.5;
    heartPts.push([px, py]);
  }
  drawCarvedPath(heartPts, 7.5, 5);

  // Subtle double-etched outer scratch line along top-left & bottom-right of heart
  const heartEcho: [number, number][] = heartPts.map(([x, y]) => [x + 4, y + 3]);
  drawCarvedPath(heartEcho.slice(4, 24), 3.2, 2);

  // 2. Hand-scratched "I / Love / You" tilted inside the heart (matching the reference photo)
  const drawCarvedLetters = (targetCtx: CanvasRenderingContext2D, stroke: string, width: number, jitter: number) => {
    targetCtx.save();
    targetCtx.translate(size * 0.5, size * 0.51);
    targetCtx.rotate(-0.42);
    targetCtx.lineCap = 'round';
    targetCtx.lineJoin = 'round';
    targetCtx.strokeStyle = stroke;
    targetCtx.lineWidth = width;

    const strokePoly = (pts: [number, number][]) => {
      targetCtx.beginPath();
      pts.forEach(([x, y], i) => {
        const jx = x + (rand() - 0.5) * jitter;
        const jy = y + (rand() - 0.5) * jitter;
        if (i === 0) targetCtx.moveTo(jx, jy);
        else targetCtx.lineTo(jx, jy);
      });
      targetCtx.stroke();
    };

    // "I" (top-left inside heart)
    strokePoly([[-54, -98], [-22, -98]]);
    strokePoly([[-38, -98], [-38, -46]]);
    strokePoly([[-54, -46], [-22, -46]]);

    // "L o v e" (middle line)
    // L
    strokePoly([[-92, -32], [-90, 22], [-60, 20]]);
    // o
    strokePoly([[-46, -6], [-50, 8], [-42, 20], [-28, 20], [-20, 8], [-24, -6], [-36, -12], [-46, -6]]);
    // v
    strokePoly([[-10, -8], [4, 20], [18, -10]]);
    // e
    strokePoly([[28, 6], [56, 2], [54, -10], [40, -14], [28, -4], [28, 14], [42, 22], [58, 18]]);

    // "Y o u" (lower line)
    // Y
    strokePoly([[-56, 38], [-38, 64], [-20, 36]]);
    strokePoly([[-38, 64], [-40, 96]]);
    // o
    strokePoly([[-12, 58], [-14, 74], [-4, 86], [10, 84], [16, 70], [10, 56], [-4, 54], [-12, 58]]);
    // u
    strokePoly([[28, 54], [28, 82], [40, 86], [54, 78], [56, 52], [58, 86]]);

    targetCtx.restore();
  };

  // Dark carved groove outline + bump groove
  drawCarvedLetters(ctx, 'rgba(22, 14, 10, 0.58)', 9.5, 1.5);
  drawCarvedLetters(bctx, '#181818', 7.5, 1.0);
  // Layered warm exposed inner-wood scratch strokes
  drawCarvedLetters(ctx, 'rgba(226, 178, 118, 0.85)', 5.6, 2.8);
  drawCarvedLetters(ctx, 'rgba(242, 204, 148, 0.72)', 3.0, 3.8);

  // 3. Subtle vertical wood-grain distress lines cutting across the carving so it blends into bark
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.24)';
  for (let i = 0; i < 65; i++) {
    const x = rand() * size;
    ctx.lineWidth = 0.8 + rand() * 1.8;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (rand() - 0.5) * 14, size);
    ctx.stroke();
  }
  ctx.restore();

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

export async function createSakuraBonsaiTree(textureLoader: THREE.TextureLoader): Promise<SakuraTreeHandle> {
  const group = new THREE.Group();
  group.name = 'SakuraBonsaiTree';
  const rand = createSeededRandom(20261211);

  // Load Poly Haven CC0 bark PBR textures
  const [barkDiff, barkNor, barkRough] = await Promise.all([
    textureLoader.loadAsync('./assets/textures/bark/bark_diff.jpg'),
    textureLoader.loadAsync('./assets/textures/bark/bark_nor.jpg'),
    textureLoader.loadAsync('./assets/textures/bark/bark_rough.jpg'),
  ]);

  barkDiff.colorSpace = THREE.SRGBColorSpace;
  for (const t of [barkDiff, barkNor, barkRough]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1.5, 2.5);
    t.anisotropy = 4;
  }

  const uWinterBark = { value: 0 };

  const barkMaterial = new THREE.MeshStandardMaterial({
    map: barkDiff,
    normalMap: barkNor,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: barkRough,
    roughness: 0.86,
    metalness: 0.04,
    // Deep weathered slate-charcoal bonsai bark tint matching the reference
    color: new THREE.Color('#47525e'),
  });

  // Delicate snow dusting along the upper surfaces of branches in Winter
  barkMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.uWinter = uWinterBark;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWorldNormBark;`)
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>\nvWorldNormBark = normalize(mat3(modelMatrix) * objectNormal);`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uWinter;\nvarying vec3 vWorldNormBark;`)
      .replace(
        '#include <dithering_fragment>',
        `float barkSnow = smoothstep(0.45, 0.86, vWorldNormBark.y) * uWinter * 0.72;
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.90, 0.95, 1.0), barkSnow);
        #include <dithering_fragment>`
      );
  };

  // Sculpted S-curve trunk, root buttresses, and sweeping cloud-pruned bonsai branches
  const branchSpecs: BranchSpec[] = [
    // Main sculptural S-curve trunk
    {
      points: [
        [0.18, 0.24, 0.02],
        [0.14, 0.65, 0.05],
        [-0.36, 1.12, 0.1],
        [-0.58, 1.48, 0.04],
        [-0.32, 1.98, -0.05],
        [-0.52, 2.52, -0.1],
        [-0.18, 3.02, -0.06],
        [0.18, 3.38, -0.02],
      ],
      radiusStart: 0.26,
      radiusEnd: 0.045,
      tubularSegments: 40,
      radialSegments: 14,
      twists: 1.8,
    },
    // Exposed bonsai root flares gripping the mossy rock mound
    {
      points: [
        [0.14, 0.56, 0.02],
        [-0.22, 0.42, 0.25],
        [-0.64, 0.22, 0.36],
        [-0.98, 0.06, 0.42],
      ],
      radiusStart: 0.13,
      radiusEnd: 0.032,
      tubularSegments: 16,
    },
    {
      points: [
        [0.2, 0.52, 0.04],
        [0.52, 0.38, 0.24],
        [0.92, 0.2, 0.34],
        [1.26, 0.06, 0.38],
      ],
      radiusStart: 0.12,
      radiusEnd: 0.03,
      tubularSegments: 16,
    },
    {
      points: [
        [0.18, 0.55, -0.05],
        [-0.08, 0.36, -0.34],
        [-0.38, 0.16, -0.58],
        [-0.66, 0.04, -0.78],
      ],
      radiusStart: 0.11,
      radiusEnd: 0.028,
      tubularSegments: 14,
    },
    {
      points: [
        [0.22, 0.5, -0.06],
        [0.56, 0.32, -0.28],
        [0.95, 0.12, -0.48],
      ],
      radiusStart: 0.11,
      radiusEnd: 0.026,
      tubularSegments: 14,
    },
    // Sweeping far-left main bough (signature silhouette)
    {
      points: [
        [-0.44, 1.86, 0.02],
        [-1.08, 2.02, 0.12],
        [-1.82, 2.16, 0.18],
        [-2.58, 2.26, 0.12],
        [-3.05, 2.38, 0.05],
      ],
      radiusStart: 0.125,
      radiusEnd: 0.024,
      tubularSegments: 26,
    },
    // Left-mid sub-branch rising toward upper-left cloud pad
    {
      points: [
        [-1.25, 2.06, 0.1],
        [-1.58, 2.48, -0.08],
        [-1.92, 2.86, -0.18],
      ],
      radiusStart: 0.072,
      radiusEnd: 0.02,
      tubularSegments: 18,
    },
    // Left front sweeping twig
    {
      points: [
        [-1.95, 2.18, 0.16],
        [-2.32, 2.32, 0.56],
        [-2.62, 2.44, 0.72],
      ],
      radiusStart: 0.052,
      radiusEnd: 0.016,
      tubularSegments: 14,
    },
    // Upper-left crown branch
    {
      points: [
        [-0.45, 2.52, -0.08],
        [-0.92, 2.94, 0.04],
        [-1.42, 3.24, 0.08],
      ],
      radiusStart: 0.082,
      radiusEnd: 0.02,
      tubularSegments: 18,
    },
    // Apex right crown branch
    {
      points: [
        [-0.12, 3.04, -0.05],
        [0.42, 3.28, 0.12],
        [0.98, 3.34, 0.16],
      ],
      radiusStart: 0.068,
      radiusEnd: 0.018,
      tubularSegments: 16,
    },
    // Apex back crown branch for 360° depth
    {
      points: [
        [-0.28, 2.88, -0.08],
        [-0.12, 3.16, -0.58],
        [0.14, 3.24, -0.92],
      ],
      radiusStart: 0.064,
      radiusEnd: 0.018,
      tubularSegments: 16,
    },
    // Sweeping lower-right dramatic horizontal bough emerging cleanly from the trunk above the rock
    {
      points: [
        [-0.08, 1.02, 0.06],
        [0.65, 1.24, 0.08],
        [1.55, 1.48, 0.1],
        [2.42, 1.66, 0.04],
        [3.04, 1.74, -0.04],
      ],
      radiusStart: 0.125,
      radiusEnd: 0.025,
      tubularSegments: 28,
    },
    // Mid-right tiered bough rising into the upper-right sakura pad
    {
      points: [
        [0.78, 1.28, 0.06],
        [1.08, 1.88, -0.12],
        [1.44, 2.38, -0.18],
        [1.92, 2.66, -0.12],
      ],
      radiusStart: 0.086,
      radiusEnd: 0.022,
      tubularSegments: 22,
    },
    // Mid-right secondary front limb
    {
      points: [
        [1.36, 1.42, 0.1],
        [1.68, 1.88, 0.42],
        [2.05, 2.16, 0.56],
      ],
      radiusStart: 0.062,
      radiusEnd: 0.018,
      tubularSegments: 16,
    },
    // Mid-right inner connecting limb
    {
      points: [
        [-0.26, 2.15, -0.04],
        [0.36, 2.36, 0.1],
        [0.98, 2.52, 0.16],
      ],
      radiusStart: 0.072,
      radiusEnd: 0.02,
      tubularSegments: 16,
    },
    // Back-right sweeping branch for full 360° silhouette
    {
      points: [
        [0.64, 1.22, 0.0],
        [1.26, 1.56, -0.52],
        [1.82, 1.88, -0.82],
      ],
      radiusStart: 0.066,
      radiusEnd: 0.018,
      tubularSegments: 16,
    },
    // Delicate small dry accent twig on inner trunk bend (just like the reference!)
    {
      points: [
        [-0.34, 1.44, 0.08],
        [-0.18, 1.66, 0.14],
        [-0.24, 1.86, 0.16],
      ],
      radiusStart: 0.018,
      radiusEnd: 0.005,
      tubularSegments: 10,
      radialSegments: 6,
    },
  ];

  const woodGroup = new THREE.Group();
  woodGroup.name = 'BonsaiTrunkAndBranches';

  let mainTrunkMesh: THREE.Mesh | null = null;
  branchSpecs.forEach((spec, index) => {
    const geom = createTaperedBranchGeometry(spec, rand);
    const mesh = new THREE.Mesh(geom, barkMaterial);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (index === 0) {
      mainTrunkMesh = mesh;
    }
    woodGroup.add(mesh);
  });
  group.add(woodGroup);

  // Project the rustic hand-carved "I Love You" heart scratch directly onto the BACK (-Z)
  // of the main bonsai trunk — positioned to the right (rear POV) on the broad unobstructed
  // S-curve belly, completely clear of all branch forks.
  if (mainTrunkMesh) {
    (mainTrunkMesh as THREE.Mesh).updateMatrixWorld(true);
    const trunkRay = new THREE.Raycaster();
    // Aim straight into the wide, branch-free rear curve of the main trunk
    trunkRay.set(new THREE.Vector3(-0.42, 1.24, -2.5), new THREE.Vector3(0, 0, 1));
    const hits = trunkRay.intersectObject(mainTrunkMesh, false);
    if (hits.length > 0) {
      const hit = hits[0];
      const worldNormal = hit.face
        ? hit.face.normal.clone().transformDirection((mainTrunkMesh as THREE.Mesh).matrixWorld).normalize()
        : new THREE.Vector3(0, 0, -1);

      const orientHelper = new THREE.Object3D();
      orientHelper.position.copy(hit.point);
      orientHelper.lookAt(hit.point.clone().add(worldNormal));

      const carvingTextures = createLoveCarvingTextures();
      const decalMat = new THREE.MeshStandardMaterial({
        map: carvingTextures.map,
        bumpMap: carvingTextures.bumpMap,
        bumpScale: 0.028,
        transparent: true,
        depthTest: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        roughness: 0.92,
        metalness: 0.02,
      });

      const decalGeom = new DecalGeometry(
        mainTrunkMesh,
        hit.point,
        orientHelper.rotation,
        new THREE.Vector3(0.31, 0.31, 0.36)
      );
      const decalMesh = new THREE.Mesh(decalGeom, decalMat);
      decalMesh.name = 'LoveBarkCarving';
      decalMesh.receiveShadow = true;
      woodGroup.add(decalMesh);
    }
  }

  // Cloud-pruned horizontal pink sakura blossom tiers matching reference silhouette
  const canopyPads: CanopyPadSpec[] = [
    // Far-left signature pad
    { center: [-2.62, 2.46, 0.16], radiusX: 1.08, radiusY: 0.36, radiusZ: 0.88, count: 310, scaleRange: [0.34, 0.56] },
    // Upper-left mid tier
    { center: [-1.52, 3.02, 0.02], radiusX: 1.05, radiusY: 0.38, radiusZ: 0.88, count: 310, scaleRange: [0.36, 0.58] },
    // Central-top main crown
    { center: [-0.22, 3.46, -0.08], radiusX: 1.48, radiusY: 0.46, radiusZ: 1.18, count: 480, scaleRange: [0.38, 0.62] },
    // Upper-right cloud tier
    { center: [1.56, 2.74, -0.14], radiusX: 1.12, radiusY: 0.38, radiusZ: 0.92, count: 330, scaleRange: [0.35, 0.58] },
    // Mid-center connecting pad
    { center: [0.68, 2.66, 0.24], radiusX: 0.95, radiusY: 0.34, radiusZ: 0.82, count: 250, scaleRange: [0.32, 0.52] },
    // Far-right lower sweeping cloud pad
    { center: [2.56, 1.92, 0.04], radiusX: 1.06, radiusY: 0.33, radiusZ: 0.84, count: 310, scaleRange: [0.33, 0.54] },
    // Back-right depth pad (for seamless 360° orbiting)
    { center: [1.66, 2.04, -0.78], radiusX: 0.85, radiusY: 0.32, radiusZ: 0.68, count: 210, scaleRange: [0.32, 0.52] },
  ];

  const totalInstances = canopyPads.reduce((acc, pad) => acc + pad.count, 0);
  const sakuraTex = createSakuraClusterTexture();
  const autumnLeafTex = createAutumnLeafClusterTexture();
  const clusterGeom = createCrossedClusterGeometry();

  const uTime = { value: 0 };
  const uNightFactor = { value: 0 };
  const uSunDir = { value: new THREE.Vector3(0.4, 0.8, 0.3) };
  const uAutumn = { value: 0 };
  const uWinter = { value: 0 };

  const blossomMat = new THREE.MeshStandardMaterial({
    map: sakuraTex,
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.72,
    metalness: 0.0,
    emissive: new THREE.Color('#3b1a28'),
    emissiveIntensity: 0.06,
  });

  blossomMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uTime;
    shader.uniforms.uNightFactor = uNightFactor;
    shader.uniforms.uSunDir = uSunDir;
    shader.uniforms.uAutumn = uAutumn;
    shader.uniforms.uWinter = uWinter;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        varying float vUpFacing;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 instWorld = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float swayPhase = instWorld.x * 1.3 + instWorld.z * 1.1 + instWorld.y * 0.7;
        float swayAmt = 0.032 * (0.4 + 0.6 * clamp((instWorld.y - 1.5) / 2.2, 0.0, 1.0));
        transformed.x += sin(uTime * 1.45 + swayPhase) * swayAmt;
        transformed.y += cos(uTime * 1.1 + swayPhase * 1.3) * swayAmt * 0.45;
        transformed.z += sin(uTime * 1.25 - swayPhase) * swayAmt * 0.7;
        vUpFacing = clamp(normal.y, 0.0, 1.0);`
      );

    // Subtle sunlit subsurface scattering glow + winter powdery snow cap along upper canopy surfaces
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uNightFactor;
        uniform vec3 uSunDir;
        uniform float uAutumn;
        uniform float uWinter;
        varying float vUpFacing;`
      )
      .replace(
        '#include <dithering_fragment>',
        `vec3 seasonalDaySss = mix(vec3(0.95, 0.56, 0.72), vec3(0.98, 0.58, 0.24), uAutumn);
        seasonalDaySss = mix(seasonalDaySss, vec3(0.84, 0.93, 1.0), uWinter);
        vec3 sssTint = mix(seasonalDaySss, vec3(0.54, 0.72, 0.96), uNightFactor);
        float sunUp = clamp(uSunDir.y * 1.6 + 0.25, 0.0, 1.0);
        gl_FragColor.rgb += diffuseColor.rgb * sssTint * (0.038 * sunUp * (1.0 - uNightFactor) + 0.055 * uNightFactor);
        // Fresh accumulated snow highlight along upper leaf surfaces in Winter
        float snowCap = smoothstep(0.32, 0.85, vUpFacing) * uWinter * 0.42;
        vec3 snowTone = mix(vec3(0.96, 0.98, 1.0), vec3(0.56, 0.68, 0.88), uNightFactor);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, snowTone, snowCap);
        #include <dithering_fragment>`
      );
  };

  // Matching alpha-tested depth material so foliage casts realistic dappled shadows
  const blossomDepthMat = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: sakuraTex,
    alphaTest: 0.38,
  });

  const blossomMesh = new THREE.InstancedMesh(clusterGeom, blossomMat, totalInstances);
  blossomMesh.name = 'SakuraBlossomCanopy';
  blossomMesh.castShadow = true;
  blossomMesh.receiveShadow = true;
  blossomMesh.customDepthMaterial = blossomDepthMat;

  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();

  // Precompute per-instance seasonal colors for silky-smooth real-time season blending
  const summerColors = new Float32Array(totalInstances * 3);
  const springColors = new Float32Array(totalInstances * 3);
  const autumnColors = new Float32Array(totalInstances * 3);
  const winterColors = new Float32Array(totalInstances * 3);

  // Summer palette (current iconic pink sakura)
  const sumTop = new THREE.Color('#ffdbe7');
  const sumMid = new THREE.Color('#eb82a5');
  const sumUnder = new THREE.Color('#923f5d');

  // Spring palette (softer pastel blush sakura)
  const sprTop = new THREE.Color('#fff1f6');
  const sprMid = new THREE.Color('#f6b7cc');
  const sprUnder = new THREE.Color('#b66a85');

  // Autumn palette strictly matching the user's 2nd reference image (rich enough to stay deep under ACES tone mapping):
  // Vibrant golden marigold-orange, burnt terracotta rust, deep burgundy underside, warm umber, parchment accents
  const autGold = new THREE.Color('#d97d18');
  const autOrange = new THREE.Color('#b64216');
  const autRust = new THREE.Color('#7a2416');
  const autBurgundy = new THREE.Color('#38141a');
  const autParchment = new THREE.Color('#ada28a');
  const autTaupe = new THREE.Color('#6f4c3f');

  // Winter palette (fresh powdery snow piled thick on top of frosted pale blossoms/leaves)
  const winSnowBright = new THREE.Color('#f7fbff');
  const winSnowSoft = new THREE.Color('#d8e9fa');
  const winFrostMid = new THREE.Color('#b6a7bc');
  const winFrostUnder = new THREE.Color('#6a5b73');

  const writeColor = (arr: Float32Array, index: number, c: THREE.Color) => {
    arr[index * 3] = c.r;
    arr[index * 3 + 1] = c.g;
    arr[index * 3 + 2] = c.b;
  };

  let idx = 0;
  for (const pad of canopyPads) {
    for (let i = 0; i < pad.count; i++) {
      const u = rand();
      const v = rand();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = Math.pow(rand(), 0.42);

      let lx = r * Math.sin(phi) * Math.cos(theta) * pad.radiusX;
      let ly = r * Math.cos(phi) * pad.radiusY;
      let lz = r * Math.sin(phi) * Math.sin(theta) * pad.radiusZ;

      if (ly < 0) {
        ly *= 0.58;
      } else {
        ly += Math.sin(lx * 3.1 + lz * 2.7) * 0.06;
      }

      dummy.position.set(pad.center[0] + lx, pad.center[1] + ly, pad.center[2] + lz);
      dummy.rotation.set(
        (rand() - 0.5) * 0.9,
        rand() * Math.PI * 2,
        (rand() - 0.5) * 0.9
      );
      const scale = THREE.MathUtils.lerp(pad.scaleRange[0], pad.scaleRange[1], rand());
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      blossomMesh.setMatrixAt(idx, dummy.matrix);

      const heightRatio = THREE.MathUtils.clamp((ly / pad.radiusY + 0.65) / 1.65, 0, 1);
      const hJit = (rand() - 0.5) * 0.015;
      const sJit = (rand() - 0.5) * 0.06;
      const lJit = (rand() - 0.5) * 0.05;
      const leafRoll = rand();

      // 1. Summer
      if (heightRatio > 0.52) {
        tmpColor.copy(sumMid).lerp(sumTop, (heightRatio - 0.52) / 0.48);
      } else {
        tmpColor.copy(sumUnder).lerp(sumMid, heightRatio / 0.52);
      }
      tmpColor.offsetHSL(hJit, sJit, lJit);
      writeColor(summerColors, idx, tmpColor);
      blossomMesh.setColorAt(idx, tmpColor);

      // 2. Spring (softer, paler blush)
      if (heightRatio > 0.5) {
        tmpColor.copy(sprMid).lerp(sprTop, (heightRatio - 0.5) / 0.5);
      } else {
        tmpColor.copy(sprUnder).lerp(sprMid, heightRatio / 0.5);
      }
      tmpColor.offsetHSL(hJit, sJit * 0.7, lJit * 0.8);
      writeColor(springColors, idx, tmpColor);

      // 3. Autumn (orange, golden marigold, rust terracotta, deep burgundy underside, soft parchment accents)
      if (leafRoll < 0.14 && heightRatio > 0.38) {
        tmpColor.copy(autParchment).lerp(autGold, 0.22);
      } else if (leafRoll < 0.24 && heightRatio < 0.55) {
        tmpColor.copy(autTaupe).lerp(autRust, 0.35);
      } else if (heightRatio > 0.58) {
        tmpColor.copy(autOrange).lerp(autGold, (heightRatio - 0.58) / 0.42);
      } else if (heightRatio > 0.28) {
        tmpColor.copy(autRust).lerp(autOrange, (heightRatio - 0.28) / 0.3);
      } else {
        tmpColor.copy(autBurgundy).lerp(autRust, heightRatio / 0.28);
      }
      tmpColor.offsetHSL((rand() - 0.5) * 0.022, (rand() - 0.5) * 0.07, (rand() - 0.5) * 0.05);
      writeColor(autumnColors, idx, tmpColor);

      // 4. Winter (thick snow accumulated on upper canopy pads, frosted cool plum/blush underneath)
      if (heightRatio > 0.54) {
        tmpColor.copy(winSnowSoft).lerp(winSnowBright, (heightRatio - 0.54) / 0.46);
      } else if (heightRatio > 0.32) {
        tmpColor.copy(winFrostMid).lerp(winSnowSoft, (heightRatio - 0.32) / 0.22);
      } else {
        tmpColor.copy(winFrostUnder).lerp(winFrostMid, heightRatio / 0.32);
      }
      tmpColor.offsetHSL(0, (rand() - 0.5) * 0.03, (rand() - 0.5) * 0.04);
      writeColor(winterColors, idx, tmpColor);

      idx++;
    }
  }

  blossomMesh.instanceMatrix.needsUpdate = true;
  if (blossomMesh.instanceColor) {
    blossomMesh.instanceColor.needsUpdate = true;
  }

  group.add(blossomMesh);

  let usingAutumnTex = false;
  const emissiveSakura = new THREE.Color('#3b1a28');
  const emissiveAutumn = new THREE.Color('#421d0c');
  const emissiveWinter = new THREE.Color('#1f2f46');

  return {
    group,
    update(
      elapsed: number,
      nightFactor: number,
      sunDir: THREE.Vector3,
      seasonWeights: SeasonWeights,
      seasonDirty: boolean
    ) {
      uTime.value = elapsed;
      uNightFactor.value = nightFactor;
      uSunDir.value.copy(sunDir);
      uAutumn.value = seasonWeights.autumn;
      uWinter.value = seasonWeights.winter;
      uWinterBark.value = seasonWeights.winter;

      // Swap between blossom cluster sprite and pointed autumn leaf spray sprite
      const wantAutumnTex = seasonWeights.autumn > 0.5;
      if (wantAutumnTex !== usingAutumnTex) {
        usingAutumnTex = wantAutumnTex;
        const activeTex = wantAutumnTex ? autumnLeafTex : sakuraTex;
        blossomMat.map = activeTex;
        blossomMat.needsUpdate = true;
        blossomDepthMat.map = activeTex;
        blossomDepthMat.needsUpdate = true;
      }

      // Blend per-instance foliage colors smoothly during season transitions
      if (seasonDirty && blossomMesh.instanceColor) {
        const arr = blossomMesh.instanceColor.array as Float32Array;
        const wSpr = seasonWeights.spring;
        const wSum = seasonWeights.summer;
        const wAut = seasonWeights.autumn;
        const wWin = seasonWeights.winter;
        for (let i = 0; i < totalInstances * 3; i++) {
          arr[i] =
            springColors[i] * wSpr +
            summerColors[i] * wSum +
            autumnColors[i] * wAut +
            winterColors[i] * wWin;
        }
        blossomMesh.instanceColor.needsUpdate = true;
      }

      // Match emissive night bounce color to the active season
      blossomMat.emissive
        .copy(emissiveSakura)
        .lerp(emissiveAutumn, seasonWeights.autumn)
        .lerp(emissiveWinter, seasonWeights.winter);
      blossomMat.emissiveIntensity = THREE.MathUtils.lerp(0.015, 0.28, nightFactor);
    },
  };
}
