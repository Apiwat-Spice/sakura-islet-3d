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

  // Soft shadow receiver on the water surface for Moon (and subtle Sun) shadows only.
  // The Japanese lantern has castShadow = false, so it never creates dark shadows here.
  // Single-sided FrontSide (+Y) so it does not obstruct the mirrored reflection pass.
  const shadowMat = new THREE.ShadowMaterial({
    color: new THREE.Color('#040c1e'),
    opacity: 0.14,
    transparent: true,
    depthWrite: false,
  });
  const waterShadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(72, 72), shadowMat);
  waterShadowPlane.rotation.x = -Math.PI / 2;
  waterShadowPlane.position.y = 0.008;
  waterShadowPlane.receiveShadow = true;
  waterShadowPlane.renderOrder = 2;

  group.add(water, waterShadowPlane);

  const dayShadowColor = new THREE.Color('#1c485a');
  const nightShadowColor = new THREE.Color('#030918');

  return {
    group,
    water,
    update(delta, sunDir, waterColor, specularColor, distortion, nightFactor) {
      uniforms['time'].value += delta * 0.22;
      uniforms['sunDirection'].value.copy(sunDir).normalize();
      uniforms['waterColor'].value.copy(waterColor);
      uniforms['sunColor'].value.copy(specularColor);
      uniforms['distortionScale'].value = distortion;

      // Soft translucent moonlight shadow over the water so mirror reflections remain visible underneath
      shadowMat.color.copy(dayShadowColor).lerp(nightShadowColor, nightFactor);
      shadowMat.opacity = THREE.MathUtils.lerp(0.12, 0.36, nightFactor);
    },
  };
}
