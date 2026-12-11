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
    nightFactor: number
  ) => void;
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

  group.add(water);

  return {
    group,
    water,
    update(delta, sunDir, waterColor, specularColor, distortion) {
      uniforms['time'].value += delta * 0.22;
      uniforms['sunDirection'].value.copy(sunDir).normalize();
      uniforms['waterColor'].value.copy(waterColor);
      uniforms['sunColor'].value.copy(specularColor);
      uniforms['distortionScale'].value = distortion;
    },
  };
}
