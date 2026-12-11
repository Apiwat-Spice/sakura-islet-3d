import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export interface JapaneseLanternHandle {
  group: THREE.Group;
  hitMeshes: THREE.Object3D[];
  isOn: () => boolean;
  toggle: () => boolean;
  setOn: (on: boolean) => void;
  update: (delta: number, elapsed: number, nightFactor: number) => void;
}

function createLanternGlowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 232, 165, 0.95)');
  grad.addColorStop(0.24, 'rgba(255, 174, 76, 0.55)');
  grad.addColorStop(0.58, 'rgba(255, 128, 42, 0.16)');
  grad.addColorStop(1, 'rgba(255, 100, 20, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Loads the Sketchfab Japanese Lantern ("japanese latern" by Latte113, CC BY 4.0),
 * seats it flush on the rock islet via raycasting, and equips it with click-to-toggle
 * warm emissive paper glow, halo sprite, and shadow-casting PointLight.
 */
export async function createJapaneseLantern(
  rockRoot: THREE.Object3D,
  positionXZ: [number, number] = [-1.18, 0.48],
  targetHeight = 0.88
): Promise<JapaneseLanternHandle> {
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync('./assets/models/japanese_lantern/japanese_latern.glb');

  const group = new THREE.Group();
  group.name = 'JapaneseLantern';

  const modelRoot = gltf.scene;
  modelRoot.updateMatrixWorld(true);

  // Measure and normalize scale so bottom sits cleanly at local y = 0
  const rawBox = new THREE.Box3().setFromObject(modelRoot);
  const rawSize = rawBox.getSize(new THREE.Vector3());
  const rawCenter = rawBox.getCenter(new THREE.Vector3());
  const scaleFactor = targetHeight / Math.max(rawSize.y, 0.001);

  const innerHolder = new THREE.Group();
  modelRoot.position.set(-rawCenter.x, -rawBox.min.y, -rawCenter.z);
  innerHolder.add(modelRoot);
  innerHolder.scale.setScalar(scaleFactor);
  group.add(innerHolder);

  // Slight organic angle facing gracefully toward the viewer
  group.rotation.y = 0.32;

  // Raycast downward onto the mossy rock islet to seat the lantern base cleanly on the stone
  rockRoot.updateMatrixWorld(true);
  const raycaster = new THREE.Raycaster();
  const rayOrigin = new THREE.Vector3(positionXZ[0], 5.0, positionXZ[1]);
  raycaster.set(rayOrigin, new THREE.Vector3(0, -1, 0));
  const hits = raycaster.intersectObject(rockRoot, true);
  // Slight 0.03m sink so uneven stone curvature never leaves a gap under the lantern base
  const groundY = hits.length > 0 ? hits[0].point.y - 0.03 : 0.34;
  group.position.set(positionXZ[0], groundY, positionXZ[1]);

  const hitMeshes: THREE.Object3D[] = [];
  const paperMaterials: THREE.MeshStandardMaterial[] = [];
  const paperBox = new THREE.Box3();
  let foundPaper = false;

  group.updateMatrixWorld(true);
  innerHolder.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      hitMeshes.push(mesh);

      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const isPaperMesh =
        mesh.name.includes('Material.001') ||
        mats.some((m) => m.name === 'Material.001');

      // Let solid frame/roof cast shadows, while the glowing paper diffuser lets internal PointLight pass cleanly out
      mesh.castShadow = !isPaperMesh;
      mesh.receiveShadow = true;

      const updatedMats = mats.map((m) => {
        const std = m.clone() as THREE.MeshStandardMaterial;
        if (isPaperMesh) {
          std.emissive = new THREE.Color('#ff9d3b');
          std.emissiveIntensity = 2.4;
          std.roughness = 0.65;
          paperMaterials.push(std);
        } else {
          std.roughness = Math.min(0.85, std.roughness ?? 0.7);
        }
        std.needsUpdate = true;
        return std;
      });
      mesh.material = Array.isArray(mesh.material) ? updatedMats : updatedMats[0];

      if (isPaperMesh) {
        mesh.updateWorldMatrix(true, false);
        const mBox = new THREE.Box3().setFromObject(mesh);
        paperBox.union(mBox);
        foundPaper = true;
      }
    }
  });

  // Compute local light center right inside the lantern's glowing paper chamber
  const lightLocalPos = new THREE.Vector3(0, targetHeight * 0.52, 0);
  if (foundPaper) {
    const worldCenter = paperBox.getCenter(new THREE.Vector3());
    group.worldToLocal(worldCenter);
    lightLocalPos.copy(worldCenter);
  }

  // Soft warm PointLight illuminating nearby rocks, shrubs, and tree trunk cleanly
  // (castShadow disabled so turning on the lantern never casts harsh black shadows)
  const lanternLight = new THREE.PointLight('#ff9e42', 4.5, 11.5, 1.75);
  lanternLight.position.copy(lightLocalPos);
  lanternLight.castShadow = false;
  group.add(lanternLight);

  // Soft warm glow sprite around the lantern chamber
  const glowSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createLanternGlowTexture(),
      color: new THREE.Color('#ffb55a'),
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
    })
  );
  glowSprite.position.copy(lightLocalPos);
  glowSprite.scale.set(1.15, 1.15, 1);
  group.add(glowSprite);

  let lit = true;
  let currentStrength = 1; // smoothly animated 0..1

  return {
    group,
    hitMeshes,
    isOn: () => lit,
    toggle() {
      lit = !lit;
      return lit;
    },
    setOn(on: boolean) {
      lit = on;
    },
    update(delta: number, elapsed: number, nightFactor: number) {
      const target = lit ? 1 : 0;
      const ease = 1 - Math.exp(-delta * 10);
      currentStrength += (target - currentStrength) * ease;

      // Subtle natural candle/oil-lamp flicker when lit
      const flicker =
        1 +
        0.045 * Math.sin(elapsed * 6.4) +
        0.03 * Math.sin(elapsed * 13.7 + 1.2) +
        0.02 * Math.cos(elapsed * 21.1);

      const level = currentStrength * flicker;

      // Richer light throw & glow presence at dusk/night while still visibly glowing warm in daytime
      const lightIntensity = THREE.MathUtils.lerp(2.4, 7.2, nightFactor) * level;
      lanternLight.intensity = lightIntensity;
      lanternLight.visible = currentStrength > 0.008;

      const emissivePower = THREE.MathUtils.lerp(2.1, 3.4, nightFactor) * level;
      for (const mat of paperMaterials) {
        mat.emissiveIntensity = emissivePower;
      }

      const spriteOpacity = THREE.MathUtils.lerp(0.28, 0.85, nightFactor) * level;
      (glowSprite.material as THREE.SpriteMaterial).opacity = spriteOpacity;
      glowSprite.visible = currentStrength > 0.008;
      const pulseScale = THREE.MathUtils.lerp(0.95, 1.38, nightFactor) * (0.96 + 0.04 * flicker);
      glowSprite.scale.set(pulseScale, pulseScale, 1);
    },
  };
}
