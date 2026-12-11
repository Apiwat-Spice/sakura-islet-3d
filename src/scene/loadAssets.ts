import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { SeasonWeights } from './seasons';

export interface IsletAssetsResult {
  group: THREE.Group;
  updateSeason: (weights: SeasonWeights) => void;
}

/**
 * Extracts a named child mesh/group from a loaded GLTF, clones it,
 * re-centers its bottom-center to (0, 0, 0), and configures shadows.
 */
function extractCenteredPart(
  root: THREE.Object3D,
  name: string,
  options?: {
    tint?: string;
    roughnessScale?: number;
    alphaTest?: number;
    doubleSide?: boolean;
  }
): THREE.Group | null {
  const source = root.getObjectByName(name);
  if (!source) return null;

  const clone = source.clone(true);
  clone.position.set(0, 0, 0);
  clone.rotation.set(0, 0, 0);
  clone.scale.set(1, 1, 1);
  clone.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(clone);
  const center = box.getCenter(new THREE.Vector3());

  const wrapper = new THREE.Group();
  clone.position.set(-center.x, -box.min.y, -center.z);

  clone.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      if (mesh.material) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const clonedMats = mats.map((m) => {
          const mat = m.clone() as THREE.MeshStandardMaterial;
          if (options?.tint && mat.color) {
            mat.color.multiply(new THREE.Color(options.tint));
          }
          if (options?.roughnessScale !== undefined && typeof mat.roughness === 'number') {
            mat.roughness = THREE.MathUtils.clamp(mat.roughness * options.roughnessScale, 0.15, 1.0);
          }
          if (options?.alphaTest !== undefined) {
            mat.alphaTest = options.alphaTest;
            mat.transparent = false;
          }
          if (options?.doubleSide) {
            mat.side = THREE.DoubleSide;
          }
          mat.needsUpdate = true;
          return mat;
        });
        mesh.material = Array.isArray(mesh.material) ? clonedMats : clonedMats[0];
      }
    }
  });

  wrapper.add(clone);
  return wrapper;
}

function placePart(
  parent: THREE.Group,
  template: THREE.Group | null,
  pos: [number, number, number],
  rot: [number, number, number],
  scale: [number, number, number]
): void {
  if (!template) return;
  const inst = template.clone(true);
  inst.position.set(pos[0], pos[1], pos[2]);
  inst.rotation.set(rot[0], rot[1], rot[2]);
  inst.scale.set(scale[0], scale[1], scale[2]);
  parent.add(inst);
}

/**
 * Loads free CC0 Poly Haven models (rocks, shrubs, weathered driftwood branch)
 * and composes the serene rocky islet matching the reference composition.
 */
export async function loadIsletAssets(
  onProgress?: (label: string) => void
): Promise<IsletAssetsResult> {
  const loader = new GLTFLoader();
  const group = new THREE.Group();
  group.name = 'RockyIsletAssets';

  onProgress?.('Loading mossy rock formations (Poly Haven CC0)...');
  const [rockSet1, rockSet2] = await Promise.all([
    loader.loadAsync('./assets/models/rock_moss_set_01/rock_moss_set_01_1k.gltf'),
    loader.loadAsync('./assets/models/rock_moss_set_02/rock_moss_set_02_1k.gltf'),
  ]);

  onProgress?.('Loading foliage & driftwood (Poly Haven CC0)...');
  const [shrub2, shrub3, deadBranch] = await Promise.all([
    loader.loadAsync('./assets/models/shrub_02/shrub_02_1k.gltf'),
    loader.loadAsync('./assets/models/shrub_03/shrub_03_1k.gltf'),
    loader.loadAsync('./assets/models/dead_quiver_branch_01/dead_quiver_branch_01_1k.gltf'),
  ]);

  const rockSnowUniform = { value: 0 };
  const shrubMaterials: { mat: THREE.MeshStandardMaterial; baseColor: THREE.Color }[] = [];

  const attachSnowShader = (mat: THREE.MeshStandardMaterial, strength = 0.72) => {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWinter = rockSnowUniform;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vWorldNormIslet;`)
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>\nvWorldNormIslet = normalize(mat3(modelMatrix) * objectNormal);`
        );
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform float uWinter;\nvarying vec3 vWorldNormIslet;`)
        .replace(
          '#include <dithering_fragment>',
          `float snowMask = smoothstep(0.44, 0.85, vWorldNormIslet.y) * uWinter * ${strength.toFixed(2)};
          gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.92, 0.96, 1.0), snowMask);
          #include <dithering_fragment>`
        );
    };
  };

  // Extract rocks with slightly cool wet-slate toning matching the reference islet
  const rockStyle = { tint: '#868d9b', roughnessScale: 0.85 };
  const r1 = extractCenteredPart(rockSet1.scene, 'rock_moss_set_01_rock01', rockStyle);
  const r2 = extractCenteredPart(rockSet1.scene, 'rock_moss_set_01_rock02', rockStyle);
  const r3 = extractCenteredPart(rockSet1.scene, 'rock_moss_set_01_rock03', rockStyle);
  const r4 = extractCenteredPart(rockSet1.scene, 'rock_moss_set_01_rock04', rockStyle);
  const r5 = extractCenteredPart(rockSet1.scene, 'rock_moss_set_01_rock05', rockStyle);
  const r6 = extractCenteredPart(rockSet1.scene, 'rock_moss_set_01_rock06', rockStyle);

  const r7 = extractCenteredPart(rockSet2.scene, 'rock_moss_set_02_rock07', rockStyle);
  const r8 = extractCenteredPart(rockSet2.scene, 'rock_moss_set_02_rock08', rockStyle);
  const r9 = extractCenteredPart(rockSet2.scene, 'rock_moss_set_02_rock09', rockStyle);
  const r10 = extractCenteredPart(rockSet2.scene, 'rock_moss_set_02_rock10', rockStyle);

  // Attach winter snow dusting shader to all rock templates
  for (const r of [r1, r2, r3, r4, r5, r6, r7, r8, r9, r10]) {
    r?.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        const mats = Array.isArray((c as THREE.Mesh).material)
          ? ((c as THREE.Mesh).material as THREE.MeshStandardMaterial[])
          : [(c as THREE.Mesh).material as THREE.MeshStandardMaterial];
        mats.forEach((m) => attachSnowShader(m, 0.78));
      }
    });
  }

  // Normalize rock scale helper so every rock has predictable world scale (~1m)
  const normalizeToSize = (obj: THREE.Group | null, targetMaxDim: number) => {
    if (!obj) return;
    obj.updateMatrixWorld(true);
    const size = new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    obj.scale.multiplyScalar(targetMaxDim / maxDim);
  };

  [r1, r2, r3, r4, r5, r6, r7, r8, r9, r10].forEach((r) => normalizeToSize(r, 1.0));

  // Compose a sleek, low-profile rocky islet mound (peaks around y ~ 0.62) matching the reference
  // Central low mossy mound under the sakura root flares
  placePart(group, r1, [0.05, -0.08, 0.0], [0.03, 0.4, -0.04], [2.35, 0.68, 1.95]);
  placePart(group, r8, [-0.65, -0.1, 0.14], [-0.04, 1.8, 0.03], [2.05, 0.56, 1.7]);
  placePart(group, r2, [0.82, -0.1, 0.1], [0.02, -0.7, 0.04], [2.1, 0.58, 1.7]);
  placePart(group, r7, [0.08, -0.12, -0.52], [0.05, 2.5, -0.03], [2.2, 0.54, 1.65]);

  // Low broad tapering rock skirts hugging the waterline (left, right, front, back)
  placePart(group, r3, [-1.42, -0.1, 0.2], [0.03, 0.85, 0.03], [1.65, 0.42, 1.35]);
  placePart(group, r9, [1.62, -0.1, 0.08], [-0.03, 2.15, -0.04], [1.85, 0.46, 1.38]);
  placePart(group, r4, [-0.22, -0.1, 0.68], [0.03, -1.2, 0.02], [1.55, 0.36, 1.2]);
  placePart(group, r5, [0.82, -0.1, 0.62], [-0.02, 0.4, 0.03], [1.45, 0.34, 1.15]);
  placePart(group, r6, [-0.88, -0.12, -0.48], [0.04, 1.4, -0.03], [1.55, 0.4, 1.25]);
  placePart(group, r10, [1.08, -0.12, -0.48], [-0.04, -2.3, 0.02], [1.6, 0.42, 1.25]);

  // Detached small low-profile stepping stones off the far left & right edges (like reference!)
  placePart(group, r4, [-2.35, -0.08, 0.28], [0.02, 0.45, -0.02], [0.95, 0.28, 0.78]);
  placePart(group, r6, [2.38, -0.08, 0.16], [0.02, 1.9, 0.02], [0.82, 0.24, 0.68]);

  // Extract natural bushes (Poly Haven shrub_02 & shrub_03)
  const bushStyle = { tint: '#769560', roughnessScale: 0.95, alphaTest: 0.34, doubleSide: true };
  const s2a = extractCenteredPart(shrub2.scene, 'shrub_02_a', bushStyle);
  const s2b = extractCenteredPart(shrub2.scene, 'shrub_02_b', bushStyle);
  const s2c = extractCenteredPart(shrub2.scene, 'shrub_02_c', bushStyle);
  const s3a = extractCenteredPart(shrub3.scene, 'shrub_03_a', bushStyle);
  const s3b = extractCenteredPart(shrub3.scene, 'shrub_03_b', bushStyle);
  const s3c = extractCenteredPart(shrub3.scene, 'shrub_03_c', bushStyle);

  [s2a, s2b, s2c, s3a, s3b, s3c].forEach((s) => {
    normalizeToSize(s, 0.92);
    s?.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        const mats = Array.isArray((c as THREE.Mesh).material)
          ? ((c as THREE.Mesh).material as THREE.MeshStandardMaterial[])
          : [(c as THREE.Mesh).material as THREE.MeshStandardMaterial];
        mats.forEach((m) => {
          shrubMaterials.push({ mat: m, baseColor: m.color.clone() });
        });
      }
    });
  });

  // Bushes tucked cleanly on top of the mossy rock shoulders flanking the bonsai trunk
  placePart(group, s2a, [-1.38, 0.18, -0.18], [0, 0.5, 0.08], [1.15, 0.98, 1.15]);
  placePart(group, s3b, [-1.72, 0.12, 0.14], [0, 2.2, 0.05], [0.9, 0.8, 0.9]);
  placePart(group, s2b, [0.96, 0.32, -0.06], [0, -0.8, -0.05], [1.05, 0.92, 1.05]);
  placePart(group, s3a, [1.48, 0.22, 0.08], [0, 1.1, -0.08], [1.28, 1.1, 1.22]);
  placePart(group, s2c, [1.86, 0.12, 0.16], [0, 2.9, -0.06], [0.92, 0.8, 0.92]);
  placePart(group, s3c, [-0.52, 0.3, -0.4], [0, -1.6, 0.04], [1.0, 0.88, 1.0]);
  placePart(group, s2a, [0.68, 0.28, -0.45], [0, 0.9, -0.04], [0.98, 0.85, 0.98]);

  // Delicate small foliage tuft emerging from the calm water on the left (matching reference!)
  placePart(group, s3a, [-4.15, -0.08, 0.28], [0.04, 0.7, 0.04], [1.15, 0.95, 1.05]);
  placePart(group, s2b, [-4.48, -0.1, 0.36], [-0.03, 2.5, -0.04], [0.85, 0.72, 0.85]);

  // Small weathered dead branch poking clearly out of the calm water on the right (matching reference!)
  const branch = extractCenteredPart(deadBranch.scene, 'dead_quiver_branch_01', {
    tint: '#444850',
    roughnessScale: 0.9,
  });
  normalizeToSize(branch, 1.05);
  placePart(group, branch, [3.62, -0.1, 0.18], [0.14, 0.75, -0.18], [0.95, 0.95, 0.95]);

  const autumnShrubTint = new THREE.Color('#c2773e');
  const winterShrubTint = new THREE.Color('#cfe1ef');
  const springShrubTint = new THREE.Color('#97ba7e');
  const tmpShrub = new THREE.Color();

  return {
    group,
    updateSeason(weights: SeasonWeights) {
      rockSnowUniform.value = weights.winter;
      for (const entry of shrubMaterials) {
        tmpShrub.copy(entry.baseColor);
        if (weights.spring > 0.001) tmpShrub.lerp(springShrubTint, weights.spring * 0.35);
        if (weights.autumn > 0.001) tmpShrub.lerp(autumnShrubTint, weights.autumn * 0.72);
        if (weights.winter > 0.001) tmpShrub.lerp(winterShrubTint, weights.winter * 0.78);
        entry.mat.color.copy(tmpShrub);
      }
    },
  };
}
