import * as THREE from 'three';

export interface YellowBirdHandle {
  group: THREE.Group;
  update: (elapsed: number) => void;
}

/**
 * Builds a finely sculpted, animated yellow songbird perched on an inner branch
 * tucked beneath the cherry blossom canopy.
 */
export function createPerchedYellowBird(
  treeGroup: THREE.Object3D,
  perchXZ: [number, number] = [1.34, 0.09]
): YellowBirdHandle {
  const group = new THREE.Group();
  group.name = 'PerchedYellowBird';

  // Rich warm songbird plumage materials
  const bodyYellow = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffd638'),
    roughness: 0.68,
    metalness: 0.02,
    emissive: new THREE.Color('#4a3304'),
    emissiveIntensity: 0.08,
  });

  const bellyYellow = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffec80'),
    roughness: 0.72,
    metalness: 0.0,
    emissive: new THREE.Color('#4a3908'),
    emissiveIntensity: 0.06,
  });

  const wingGold = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e09e18'),
    roughness: 0.62,
    metalness: 0.04,
  });

  const tailDarkGold = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#b87812'),
    roughness: 0.65,
    metalness: 0.04,
  });

  const beakMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2c2420'),
    roughness: 0.4,
    metalness: 0.1,
  });

  const eyeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#0c0c10'),
    roughness: 0.12,
    metalness: 0.25,
  });

  const eyeSpecMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });

  const legMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#4c3828'),
    roughness: 0.78,
  });

  // Pivot for breathing & subtle perched bobbing
  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 0.11, 0);
  group.add(bodyPivot);

  // Plump teardrop body
  const bodyMesh = new THREE.Mesh(new THREE.SphereGeometry(0.082, 20, 16), bodyYellow);
  bodyMesh.scale.set(0.84, 0.94, 1.38);
  bodyMesh.rotation.x = -0.26;
  bodyMesh.position.set(0, 0.02, 0);
  bodyPivot.add(bodyMesh);

  // Soft pale-yellow breast puff
  const bellyMesh = new THREE.Mesh(new THREE.SphereGeometry(0.066, 16, 12), bellyYellow);
  bellyMesh.scale.set(0.82, 0.88, 1.05);
  bellyMesh.position.set(0, -0.005, 0.036);
  bodyPivot.add(bellyMesh);

  // Folded left & right wings hugging the body
  const createWing = (side: 1 | -1) => {
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 12), wingGold);
    wing.scale.set(0.32, 0.64, 1.48);
    wing.position.set(side * 0.056, 0.024, -0.018);
    wing.rotation.set(-0.28, side * 0.14, side * -0.18);
    return wing;
  };
  bodyPivot.add(createWing(1), createWing(-1));

  // Tail pivot for delicate tail flicks
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, -0.015, -0.095);
  bodyPivot.add(tailPivot);

  const tailCenter = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.01, 0.14), tailDarkGold);
  tailCenter.position.set(0, -0.012, -0.06);
  tailCenter.rotation.x = -0.22;
  tailPivot.add(tailCenter);

  const tailLeft = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.009, 0.125), wingGold);
  tailLeft.position.set(-0.016, -0.012, -0.055);
  tailLeft.rotation.set(-0.22, 0.14, 0);
  tailPivot.add(tailLeft);

  const tailRight = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.009, 0.125), wingGold);
  tailRight.position.set(0.016, -0.012, -0.055);
  tailRight.rotation.set(-0.22, -0.14, 0);
  tailPivot.add(tailRight);

  // Articulated head pivot for curious little look-arounds
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.088, 0.072);
  bodyPivot.add(headPivot);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.058, 18, 14), bodyYellow);
  headMesh.scale.set(0.95, 0.94, 1.05);
  headPivot.add(headMesh);

  // Cute pointed beak
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.052, 10), beakMat);
  beak.rotation.x = Math.PI / 2 + 0.08;
  beak.position.set(0, -0.005, 0.074);
  headPivot.add(beak);

  // Glossy dark eyes with crisp white glint specks
  for (const side of [-1, 1] as const) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.0115, 10, 10), eyeMat);
    eye.position.set(side * 0.044, 0.012, 0.028);
    headPivot.add(eye);

    const spec = new THREE.Mesh(new THREE.SphereGeometry(0.0036, 6, 6), eyeSpecMat);
    spec.position.set(side * 0.051, 0.016, 0.034);
    headPivot.add(spec);
  }

  // Slender perched legs & toes gripping the branch
  for (const side of [-1, 1] as const) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.005, 0.082, 6), legMat);
    leg.position.set(side * 0.028, 0.04, 0.008);
    leg.rotation.x = 0.14;
    group.add(leg);

    // Front toes & rear toe hugging the bark
    const toeFront = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.003, 0.036, 5), legMat);
    toeFront.rotation.x = Math.PI / 2;
    toeFront.position.set(side * 0.028, 0.004, 0.026);
    group.add(toeFront);

    const toeBack = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.003, 0.024, 5), legMat);
    toeBack.rotation.x = Math.PI / 2;
    toeBack.position.set(side * 0.028, 0.004, -0.004);
    group.add(toeBack);
  }

  // Scale slightly so the bird reads charmingly at both front and close-up distances
  group.scale.setScalar(1.38);

  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  // Raycast downward onto the inner trunk/branch meshes (below the blossom pads) so the bird
  // perches precisely on the branch surface beneath the pink cherry blossom canopy.
  const woodObj = treeGroup.getObjectByName('BonsaiTrunkAndBranches') ?? treeGroup;
  woodObj.updateMatrixWorld(true);
  const raycaster = new THREE.Raycaster();
  raycaster.set(new THREE.Vector3(perchXZ[0], 2.15, perchXZ[1]), new THREE.Vector3(0, -1, 0));
  const hits = raycaster.intersectObject(woodObj, true);
  const perchY = hits.length > 0 ? hits[0].point.y - 0.008 : 1.49;

  group.position.set(perchXZ[0], perchY, perchXZ[1]);
  // Perched facing slightly inward/front-left tucked under the blossoms
  group.rotation.y = -0.68;

  return {
    group,
    update(elapsed: number) {
      // Gentle living breathing bob
      bodyPivot.position.y = 0.11 + Math.sin(elapsed * 3.1) * 0.004;
      bodyPivot.rotation.x = Math.sin(elapsed * 1.55) * 0.03;

      // Occasional curious head turns & tilts
      const lookWave = Math.sin(elapsed * 0.72) + 0.55 * Math.sin(elapsed * 1.65 + 1.4);
      headPivot.rotation.y = THREE.MathUtils.clamp(lookWave * 0.42, -0.65, 0.65);
      headPivot.rotation.z = Math.sin(elapsed * 1.15 + 0.6) * 0.14;
      headPivot.rotation.x = -0.06 + Math.sin(elapsed * 0.9) * 0.08;

      // Delicate quick tail flicks
      const flick = Math.pow(Math.max(0, Math.sin(elapsed * 1.35)), 12);
      tailPivot.rotation.x = Math.sin(elapsed * 2.4) * 0.04 + flick * 0.24;
    },
  };
}
