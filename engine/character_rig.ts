// engine/character_rig.ts
// Hybrid 2.5D/3D RicksClips3000 Character Rig (Layer 2 — Excluded from World Ink)
import * as THREE from 'three';

export type FaceEmotion =
  | 'DEADPAN'
  | 'SMUG'
  | 'EXCITED'
  | 'PANIC_SWEAT'
  | 'RAGE_PURPLE'
  | 'SHOCK_WIDE';

export interface CharacterConfig {
  id: string;
  torsoColor: string;
  accentColor?: string;
  headHeight?: number;   // default 0.52m -> total height = 3.5 * HH = 1.82m
  hasMustache?: boolean;
  hatType?: 'none' | 'cowboy' | 'engineer' | 'tophat' | 'helmet';
}

export class RicksCharacter {
  public readonly group = new THREE.Group();
  private readonly headMesh: THREE.Mesh;
  private readonly faceCanvas: HTMLCanvasElement;
  private readonly faceCtx: CanvasRenderingContext2D;
  private readonly faceTex: THREE.CanvasTexture;
  private readonly leftArm: THREE.Mesh;
  private readonly rightArm: THREE.Mesh;
  private readonly leftLeg: THREE.Mesh;
  private readonly rightLeg: THREE.Mesh;
  private readonly hh: number;
  private currentEmotion: FaceEmotion = 'DEADPAN';
  private nextBlinkFrame = 24;

  constructor(private readonly cfg: CharacterConfig) {
    this.hh = cfg.headHeight ?? 0.52;
    const hw = this.hh / 0.93; // exact h/w ~ 0.93 oval head proportion
    const limbRadius = hw * 0.055 * 0.5;
    const legH = this.hh * 1.4;
    const torsoH = this.hh * 1.1;

    // 1. Face Canvas (flat-shaded luminance ~0.93 #EDEDEB, zero specular, dark plum #201628 ink)
    this.faceCanvas = document.createElement('canvas');
    this.faceCanvas.width = 512;
    this.faceCanvas.height = 512;
    this.faceCtx = this.faceCanvas.getContext('2d')!;
    this.faceTex = new THREE.CanvasTexture(this.faceCanvas);
    this.faceTex.colorSpace = THREE.SRGBColorSpace;

    // 2. Head Sphere scaled to bean/oval proportions + inverted-hull bottom-weighted plum outline
    const headGeo = new THREE.SphereGeometry(hw * 0.5, 32, 24);
    headGeo.scale(1.0, 0.93, 0.88);
    const headMat = new THREE.MeshBasicMaterial({ map: this.faceTex }); // flat-shaded, no specular
    this.headMesh = new THREE.Mesh(headGeo, headMat);
    this.headMesh.position.y = legH + torsoH + this.hh * 0.48;
    this.headMesh.layers.set(2);

    const outlineGeo = headGeo.clone();
    const outlineMat = new THREE.MeshBasicMaterial({ color: '#201628', side: THREE.BackSide });
    const headOutline = new THREE.Mesh(outlineGeo, outlineMat);
    headOutline.scale.set(1.075, 1.095, 1.075);
    headOutline.position.y = -0.012; // 1.4x heavier bottom/shadow ink weight
    headOutline.layers.set(2);
    this.headMesh.add(headOutline);
    this.group.add(this.headMesh);

    // 3. Bean Torso (saturated flat-toon material with plum outline)
    const torsoGeo = new THREE.CapsuleGeometry(hw * 0.34, torsoH * 0.45, 12, 24);
    const torsoMat = new THREE.MeshToonMaterial({ color: cfg.torsoColor });
    const torso = new THREE.Mesh(torsoGeo, torsoMat);
    torso.position.y = legH + torsoH * 0.5;
    torso.layers.set(2);
    const torsoOutline = new THREE.Mesh(torsoGeo, outlineMat);
    torsoOutline.scale.set(1.09, 1.06, 1.09);
    torsoOutline.layers.set(2);
    torso.add(torsoOutline);
    this.group.add(torso);

    // 4. Noodle/Stick Limbs (0.055 * HW thickness, dark plum #201628)
    const limbMat = new THREE.MeshBasicMaterial({ color: '#201628' });
    const legGeo = new THREE.CylinderGeometry(limbRadius, limbRadius, legH, 10);
    const armGeo = new THREE.CylinderGeometry(limbRadius, limbRadius, torsoH * 0.95, 10);

    this.leftLeg = new THREE.Mesh(legGeo, limbMat);
    this.leftLeg.position.set(-hw * 0.16, legH * 0.5, 0);
    this.rightLeg = new THREE.Mesh(legGeo, limbMat);
    this.rightLeg.position.set(hw * 0.16, legH * 0.5, 0);

    this.leftArm = new THREE.Mesh(armGeo, limbMat);
    this.leftArm.position.set(-hw * 0.42, legH + torsoH * 0.52, 0);
    this.rightArm = new THREE.Mesh(armGeo, limbMat);
    this.rightArm.position.set(hw * 0.42, legH + torsoH * 0.52, 0);

    for (const limb of [this.leftLeg, this.rightLeg, this.leftArm, this.rightArm]) {
      limb.layers.set(2);
      this.group.add(limb);
    }

    this.drawFace('DEADPAN', false);
  }

  public setEmotion(emotion: FaceEmotion) {
    if (this.currentEmotion !== emotion) {
      this.currentEmotion = emotion;
      this.drawFace(emotion, false);
    }
  }

  public updateFrame(frame: number, walkSpeed = 0, leanDeg = 0) {
    // Involuntary 4-frame blinks every 0.5 - 2.3s (15 - 69 frames at 30fps)
    const isBlinking = frame >= this.nextBlinkFrame && frame < this.nextBlinkFrame + 4;
    if (frame === this.nextBlinkFrame + 4) {
      const pseudoRand = ((frame * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
      this.nextBlinkFrame = frame + Math.floor(15 + pseudoRand * 54);
    }
    this.drawFace(this.currentEmotion, isBlinking);

    // Walk bob (3%-7% HH) & planted-foot stride + torso lean (1-7 deg)
    if (walkSpeed > 0.01) {
      const phase = frame * 0.35 * walkSpeed;
      this.group.position.y = Math.abs(Math.sin(phase)) * (this.hh * 0.055);
      this.leftLeg.rotation.x = Math.sin(phase) * 0.55;
      this.rightLeg.rotation.x = -Math.sin(phase) * 0.55;
      this.leftArm.rotation.x = -Math.sin(phase) * 0.45;
      this.rightArm.rotation.x = Math.sin(phase) * 0.45;
    } else {
      this.group.position.y = 0;
      this.leftLeg.rotation.x = 0;
      this.rightLeg.rotation.x = 0;
    }
    this.group.rotation.z = THREE.MathUtils.degToRad(Math.max(-7, Math.min(7, leanDeg)));
  }

  private drawFace(emotion: FaceEmotion, blink: boolean) {
    const ctx = this.faceCtx;
    ctx.fillStyle = emotion === 'RAGE_PURPLE' ? '#7B3FA0' : '#EDEDEB';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = '#201628';
    ctx.fillStyle = '#201628';
    ctx.lineCap = 'round';
    ctx.lineWidth = 14;

    const eyeY = 235;
    const lx = 205;
    const rx = 307;

    if (blink) {
      ctx.beginPath();
      ctx.moveTo(lx - 26, eyeY); ctx.lineTo(lx + 26, eyeY);
      ctx.moveTo(rx - 26, eyeY); ctx.lineTo(rx + 26, eyeY);
      ctx.stroke();
    } else if (emotion === 'PANIC_SWEAT' || emotion === 'SHOCK_WIDE') {
      // Wide panicked eyes + tiny pupils + blue sweat drop
      ctx.fillStyle = '#FFFFFF';
      for (const ex of [lx, rx]) {
        ctx.beginPath(); ctx.arc(ex, eyeY, 32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#201628';
        ctx.beginPath(); ctx.arc(ex, eyeY, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFFFFF';
      }
      if (emotion === 'PANIC_SWEAT') {
        ctx.fillStyle = '#60A5FA';
        ctx.beginPath();
        ctx.moveTo(395, 165); ctx.quadraticCurveTo(422, 210, 395, 225); ctx.quadraticCurveTo(368, 210, 395, 165);
        ctx.fill(); ctx.stroke();
      }
    } else {
      // Signature RicksClips deadpan / half-lidded eyes
      for (const ex of [lx, rx]) {
        ctx.beginPath(); ctx.arc(ex, eyeY + 6, 14, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(ex - 28, eyeY - 12); ctx.lineTo(ex + 28, eyeY - 12); ctx.stroke();
      }
    }

    // Eyebrows & Mouth
    ctx.beginPath();
    if (emotion === 'RAGE_PURPLE') {
      ctx.moveTo(lx - 24, 185); ctx.lineTo(lx + 22, 205);
      ctx.moveTo(rx + 24, 185); ctx.lineTo(rx - 22, 205);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(216, 305, 80, 32);
      ctx.strokeRect(216, 305, 80, 32);
    } else if (emotion === 'SMUG' || emotion === 'EXCITED') {
      ctx.moveTo(215, 312); ctx.quadraticCurveTo(256, 342, 300, 305);
      ctx.stroke();
    } else {
      ctx.moveTo(222, 318); ctx.lineTo(290, 318);
      ctx.stroke();
    }

    this.faceTex.needsUpdate = true;
  }
}
