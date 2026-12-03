// engine/camera_director.ts
// RicksClips3000 Cinematic Camera Engine (Zero Frozen Frames + 5 Signature Moves + Sight-Line Culler)
import * as THREE from 'three';

export type CameraMoveType =
  | 'HOLD_PUSH'
  | 'BULLET_TRACK'
  | 'PUPIL_MATCH_CUT'
  | 'CRANE_REVEAL'
  | 'CUTAWAY_ORBIT';

export interface ShotSpec {
  id: string;
  startFrame: number;
  endFrame: number;
  move: CameraMoveType;
  fromPos: [number, number, number];
  toPos: [number, number, number];
  fromLook: [number, number, number];
  toLook: [number, number, number];
  fovStart?: number;
  fovEnd?: number;
  rollDeg?: number;
  punchFrames?: number[];
  impactFrames?: number[];
  dofFocusDist: number;
  dofAperture: number;
}

export function smootherstep(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
}

export function applyImpactShake(frame: number, impactFrames: number[] = []): THREE.Vector3 {
  const offset = new THREE.Vector3();
  for (const imp of impactFrames) {
    const dt = frame - imp;
    if (dt >= 0 && dt < 7) {
      const sign = dt % 2 === 0 ? 1 : -1;
      const decay = Math.pow(0.55, dt);
      offset.x += sign * 0.14 * decay;
      offset.y += -sign * 0.09 * decay;
    }
  }
  return offset;
}

export function updateCameraForFrame(
  camera: THREE.PerspectiveCamera,
  shot: ShotSpec,
  frame: number,
  sceneOccluders: THREE.Object3D[],
  heroHeadPos: THREE.Vector3
) {
  const dur = Math.max(1, shot.endFrame - shot.startFrame);
  const rawT = (frame - shot.startFrame) / dur;
  const easedT = shot.move === 'BULLET_TRACK' ? rawT : smootherstep(rawT);

  const pos = new THREE.Vector3(...shot.fromPos).lerp(new THREE.Vector3(...shot.toPos), easedT);
  const look = new THREE.Vector3(...shot.fromLook).lerp(new THREE.Vector3(...shot.toLook), easedT);

  if (shot.move === 'HOLD_PUSH') {
    const isPunch = shot.punchFrames?.some((pf) => Math.abs(frame - pf) <= 2);
    const rate = isPunch ? 0.006 : 0.0025;
    const dir = look.clone().sub(pos).normalize();
    pos.addScaledVector(dir, (frame - shot.startFrame) * rate * pos.distanceTo(look));
  }

  pos.add(applyImpactShake(frame, shot.impactFrames));
  camera.position.copy(pos);
  camera.lookAt(look);

  camera.fov = THREE.MathUtils.lerp(shot.fovStart ?? 38, shot.fovEnd ?? 38, easedT);
  if (shot.rollDeg) camera.rotateZ(THREE.MathUtils.degToRad(shot.rollDeg * easedT));
  camera.updateProjectionMatrix();

  // Sight-Line Raycast Culler: never let walls/ceilings block the camera
  const rayDir = heroHeadPos.clone().sub(camera.position).normalize();
  const distToHero = camera.position.distanceTo(heroHeadPos);
  const raycaster = new THREE.Raycaster(camera.position, rayDir, 0.05, Math.max(0.1, distToHero - 0.35));
  sceneOccluders.forEach((obj) => (obj.visible = true));
  for (const hit of raycaster.intersectObjects(sceneOccluders, true)) {
    if (hit.object.userData?.cullable !== false) hit.object.visible = false;
  }
}
