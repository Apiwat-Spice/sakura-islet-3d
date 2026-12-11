import * as THREE from 'three';

export interface AmbientParticlesHandle {
  group: THREE.Group;
  update: (delta: number, elapsed: number, nightFactor: number) => void;
}

interface PetalData {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Euler;
  rotSpeed: THREE.Vector3;
  swayPhase: number;
  scale: number;
}

interface FireflyData {
  basePos: THREE.Vector3;
  phase: number;
  speed: number;
  radius: number;
}

function createPetalTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(size * 0.5, size * 0.65, 2, size * 0.5, size * 0.45, size * 0.45);
  grad.addColorStop(0, '#ee8cad');
  grad.addColorStop(0.65, '#f9c2d5');
  grad.addColorStop(1, '#ffebf2');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(size * 0.5, size * 0.88);
  ctx.bezierCurveTo(size * 0.18, size * 0.65, size * 0.16, size * 0.22, size * 0.42, size * 0.12);
  ctx.lineTo(size * 0.5, size * 0.24);
  ctx.lineTo(size * 0.58, size * 0.12);
  ctx.bezierCurveTo(size * 0.84, size * 0.22, size * 0.82, size * 0.65, size * 0.5, size * 0.88);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createAmbientParticles(): AmbientParticlesHandle {
  const group = new THREE.Group();
  group.name = 'AmbientParticles';

  // 1. Gently drifting sakura petals
  const petalCount = 58;
  const petalGeom = new THREE.PlaneGeometry(0.11, 0.13);
  const petalMat = new THREE.MeshStandardMaterial({
    map: createPetalTexture(),
    transparent: true,
    alphaTest: 0.2,
    side: THREE.DoubleSide,
    roughness: 0.65,
    metalness: 0.0,
    emissive: new THREE.Color('#663044'),
    emissiveIntensity: 0.08,
  });

  const petalMesh = new THREE.InstancedMesh(petalGeom, petalMat, petalCount);
  petalMesh.castShadow = false;
  petalMesh.receiveShadow = false;

  const petals: PetalData[] = [];
  const spawnPetal = (p: PetalData, randomHeight = false) => {
    p.pos.set(
      (Math.random() - 0.5) * 6.2,
      randomHeight ? 0.3 + Math.random() * 3.4 : 2.1 + Math.random() * 1.7,
      (Math.random() - 0.5) * 3.4
    );
    p.vel.set(
      0.16 + Math.random() * 0.22,
      -(0.18 + Math.random() * 0.16),
      (Math.random() - 0.5) * 0.14
    );
    p.rot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    p.rotSpeed.set(
      (Math.random() - 0.5) * 2.2,
      (Math.random() - 0.5) * 2.4,
      (Math.random() - 0.5) * 2.2
    );
    p.swayPhase = Math.random() * Math.PI * 2;
    p.scale = 0.65 + Math.random() * 0.75;
  };

  for (let i = 0; i < petalCount; i++) {
    const p: PetalData = {
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      rot: new THREE.Euler(),
      rotSpeed: new THREE.Vector3(),
      swayPhase: 0,
      scale: 1,
    };
    spawnPetal(p, true);
    petals.push(p);
  }
  group.add(petalMesh);

  // 2. Soft warm golden fireflies (emerge only at dusk & night)
  const fireflyCount = 34;
  const fireflies: FireflyData[] = [];
  const ffPositions = new Float32Array(fireflyCount * 3);
  const ffPhases = new Float32Array(fireflyCount);

  for (let i = 0; i < fireflyCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 0.6 + Math.random() * 3.6;
    const basePos = new THREE.Vector3(
      Math.cos(angle) * dist,
      0.28 + Math.random() * 2.6,
      Math.sin(angle) * dist * 0.72
    );
    fireflies.push({
      basePos,
      phase: Math.random() * Math.PI * 2,
      speed: 0.45 + Math.random() * 0.65,
      radius: 0.25 + Math.random() * 0.45,
    });
    ffPositions[i * 3] = basePos.x;
    ffPositions[i * 3 + 1] = basePos.y;
    ffPositions[i * 3 + 2] = basePos.z;
    ffPhases[i] = Math.random() * Math.PI * 2;
  }

  const ffGeom = new THREE.BufferGeometry();
  ffGeom.setAttribute('position', new THREE.BufferAttribute(ffPositions, 3));
  ffGeom.setAttribute('aPhase', new THREE.BufferAttribute(ffPhases, 1));

  const ffUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0 },
  };

  const ffMat = new THREE.ShaderMaterial({
    uniforms: ffUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float aPhase;
      uniform float uTime;
      varying float vGlow;
      void main() {
        vGlow = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * 2.2 + aPhase));
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = (28.0 + 18.0 * vGlow) * (1.0 / -mvPos.z);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying float vGlow;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float soft = pow(1.0 - d * 2.0, 2.2);
        vec3 col = mix(vec3(1.0, 0.76, 0.32), vec3(1.0, 0.96, 0.74), soft);
        gl_FragColor = vec4(col, soft * vGlow * uOpacity);
      }
    `,
  });

  const ffPoints = new THREE.Points(ffGeom, ffMat);
  group.add(ffPoints);

  const dummy = new THREE.Object3D();

  return {
    group,
    update(delta: number, elapsed: number, nightFactor: number) {
      // Animate falling petals
      for (let i = 0; i < petalCount; i++) {
        const p = petals[i];
        p.pos.x += (p.vel.x + Math.sin(elapsed * 0.9 + p.swayPhase) * 0.14) * delta;
        p.pos.y += p.vel.y * delta;
        p.pos.z += (p.vel.z + Math.cos(elapsed * 0.8 + p.swayPhase) * 0.1) * delta;

        p.rot.x += p.rotSpeed.x * delta;
        p.rot.y += p.rotSpeed.y * delta;
        p.rot.z += p.rotSpeed.z * delta;

        if (p.pos.y < 0.04 || p.pos.x > 4.6) {
          spawnPetal(p, false);
        }

        dummy.position.copy(p.pos);
        dummy.rotation.copy(p.rot);
        dummy.scale.setScalar(p.scale);
        dummy.updateMatrix();
        petalMesh.setMatrixAt(i, dummy.matrix);
      }
      petalMesh.instanceMatrix.needsUpdate = true;

      // Animate night fireflies
      const ffOpacity = THREE.MathUtils.smoothstep(nightFactor, 0.35, 0.88);
      ffUniforms.uTime.value = elapsed;
      ffUniforms.uOpacity.value = ffOpacity;
      ffPoints.visible = ffOpacity > 0.01;

      if (ffPoints.visible) {
        const posAttr = ffGeom.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < fireflyCount; i++) {
          const f = fireflies[i];
          const t = elapsed * f.speed + f.phase;
          posAttr.setXYZ(
            i,
            f.basePos.x + Math.sin(t) * f.radius,
            f.basePos.y + Math.sin(t * 1.4 + 1.0) * 0.22,
            f.basePos.z + Math.cos(t * 0.85) * f.radius
          );
        }
        posAttr.needsUpdate = true;
      }
    },
  };
}
