import * as THREE from 'three';

export interface CameraKeyframe {
  progress: number;
  position: THREE.Vector3;
  target: THREE.Vector3;
}

export interface CameraTourHandle {
  sample: (progress: number, outPos: THREE.Vector3, outTarget: THREE.Vector3) => void;
}

/**
 * 6-stage cinematic scroll camera choreography around the Sakura Islet:
 *   0.00 (Stage 1 - Overview):   Distant, low-angle view capturing the tree & reflections/shadows.
 *   0.20 (Stage 2 - About Me):   Zoomed in to the LEFT of the lantern (lantern left, text right).
 *   0.40 (Stage 3 - Experience): Smooth curved zoom toward the bird (bird right, text left).
 *   0.60 (Stage 4 - Projects):   Transitions behind the tree (revealing the trunk carving & text).
 *   0.80 (Stage 5 - Education):  Climbs up the trunk toward the upper branches & pink canopy.
 *   1.00 (Stage 6 - Skills):     Circles the tree while ascending into a serene bird's-eye view.
 */
export function createPortfolioCameraTour(): CameraTourHandle {
  // Smooth dense waypoints parameterized explicitly by scroll progress (0..1)
  // so every stage stop lands at its exact progress (0.0, 0.2, 0.4, 0.6, 0.8, 1.0)
  // while intermediate waypoints guarantee collision-free curved transitions.
  const keyframes: CameraKeyframe[] = [
    // Stage 1: Distant, low-angle perspective capturing both reflections/shadows and full tree
    {
      progress: 0.0,
      position: new THREE.Vector3(0.15, 1.62, 13.8),
      target: new THREE.Vector3(0.0, 1.32, 0.0),
    },
    // Waypoint gliding down-left toward the lantern
    {
      progress: 0.1,
      position: new THREE.Vector3(-1.35, 1.38, 8.2),
      target: new THREE.Vector3(-0.35, 1.08, 0.2),
    },
    // Stage 2 (About Me): Left of the lantern -> lantern framed on LEFT, text on RIGHT
    {
      progress: 0.2,
      position: new THREE.Vector3(-2.32, 1.18, 3.65),
      target: new THREE.Vector3(-0.32, 0.94, 0.36),
    },
    // Waypoint sweeping in a slow curve across the front toward the yellow bird
    {
      progress: 0.3,
      position: new THREE.Vector3(0.35, 1.62, 4.45),
      target: new THREE.Vector3(0.35, 1.42, 0.18),
    },
    // Stage 3 (Experience): Curved close-up on the yellow bird -> bird framed on RIGHT, text on LEFT
    {
      progress: 0.4,
      position: new THREE.Vector3(2.15, 1.72, 2.75),
      target: new THREE.Vector3(0.76, 1.65, 0.08),
    },
    // Waypoint arcing cleanly around the right flank of the islet behind the canopy
    {
      progress: 0.5,
      position: new THREE.Vector3(5.05, 1.92, -0.75),
      target: new THREE.Vector3(0.1, 1.48, 0.05),
    },
    // Stage 4 (Projects): Behind the tree, showing the gnarled rear trunk & "I Love You" carving
    {
      progress: 0.6,
      position: new THREE.Vector3(-0.38, 1.52, -3.5),
      target: new THREE.Vector3(-0.26, 1.28, 0.06),
    },
    // Waypoint beginning upward climb along the rear trunk
    {
      progress: 0.7,
      position: new THREE.Vector3(-1.35, 2.38, -3.65),
      target: new THREE.Vector3(-0.3, 2.1, 0.0),
    },
    // Stage 5 (Education): Climbed up the trunk near the upper branches & layered canopy
    {
      progress: 0.8,
      position: new THREE.Vector3(-2.15, 3.28, -3.35),
      target: new THREE.Vector3(-0.18, 2.78, -0.05),
    },
    // Waypoint circling around the left flank while ascending high above the blossom crown
    {
      progress: 0.88,
      position: new THREE.Vector3(-5.25, 5.65, 0.85),
      target: new THREE.Vector3(0.0, 2.15, 0.0),
    },
    // Second spiral ascent waypoint sweeping over the front-left toward bird's-eye apex
    {
      progress: 0.94,
      position: new THREE.Vector3(-2.65, 8.45, 3.65),
      target: new THREE.Vector3(0.0, 1.55, 0.0),
    },
    // Stage 6 (Skills): Bird's-eye view looking down over the entire bonsai crown & reflective ring
    {
      progress: 1.0,
      position: new THREE.Vector3(0.18, 10.65, 2.95),
      target: new THREE.Vector3(0.0, 1.15, 0.0),
    },
  ];

  // Catmull-Rom interpolation over piecewise progress intervals for exact stage locking + C1 smoothness
  const sampleComponent = (
    p: number,
    getter: (kf: CameraKeyframe) => THREE.Vector3,
    out: THREE.Vector3
  ) => {
    const clamped = THREE.MathUtils.clamp(p, 0, 1);
    let segIdx = 0;
    for (let i = 0; i < keyframes.length - 1; i++) {
      if (clamped >= keyframes[i].progress && clamped <= keyframes[i + 1].progress) {
        segIdx = i;
        break;
      }
    }
    const k1 = keyframes[segIdx];
    const k2 = keyframes[Math.min(segIdx + 1, keyframes.length - 1)];
    const k0 = keyframes[Math.max(segIdx - 1, 0)];
    const k3 = keyframes[Math.min(segIdx + 2, keyframes.length - 1)];

    const span = Math.max(k2.progress - k1.progress, 0.0001);
    const t = THREE.MathUtils.clamp((clamped - k1.progress) / span, 0, 1);

    const p0 = getter(k0);
    const p1 = getter(k1);
    const p2 = getter(k2);
    const p3 = getter(k3);

    const t2 = t * t;
    const t3 = t2 * t;

    // Standard centripetal-like Catmull-Rom blend
    out.set(
      0.5 *
        (2 * p1.x +
          (-p0.x + p2.x) * t +
          (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
          (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
      0.5 *
        (2 * p1.y +
          (-p0.y + p2.y) * t +
          (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
          (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      0.5 *
        (2 * p1.z +
          (-p0.z + p2.z) * t +
          (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 +
          (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3)
    );
  };

  return {
    sample(progress, outPos, outTarget) {
      sampleComponent(progress, (k) => k.position, outPos);
      sampleComponent(progress, (k) => k.target, outTarget);
    },
  };
}
