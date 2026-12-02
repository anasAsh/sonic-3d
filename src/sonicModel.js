import * as THREE from 'three';

export class SonicCharacter {
  constructor() {
    this.root = new THREE.Group();
    this.bodyGroup = new THREE.Group();
    this.root.add(this.bodyGroup);

    // Materials (kept as properties so Super Sonic mode can transform them smoothly!)
    this.furMat = new THREE.MeshStandardMaterial({
      color: 0x0b63f6,
      roughness: 0.34,
      metalness: 0.08,
      emissive: 0x021740,
      emissiveIntensity: 0.18,
    });
    this.peachMat = new THREE.MeshStandardMaterial({
      color: 0xffcfa0,
      roughness: 0.45,
      metalness: 0.02,
    });
    this.whiteMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.28,
      metalness: 0.05,
    });
    this.shoeRedMat = new THREE.MeshPhysicalMaterial({
      color: 0xee1c25,
      roughness: 0.22,
      metalness: 0.1,
      clearcoat: 0.6,
      clearcoatRoughness: 0.2,
    });
    this.goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      roughness: 0.18,
      metalness: 0.85,
      emissive: 0xaa6600,
      emissiveIntensity: 0.25,
    });
    this.blackMat = new THREE.MeshStandardMaterial({
      color: 0x11131a,
      roughness: 0.15,
      metalness: 0.2,
    });
    this.irisMat = new THREE.MeshStandardMaterial({
      color: 0x15c749,
      roughness: 0.15,
      emissive: 0x064f1c,
      emissiveIntensity: 0.3,
    });

    this._buildCharacter();
    this._buildSpinBall();
    this._buildSpeedWheels();
    this._buildSuperAura();

    this.runPhase = 0;
    this.blinkTimer = 2.4;
    this.isSuper = false;
    this.isBall = false;
  }

  _buildCharacter() {
    // --- TORSO ---
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 20), this.furMat);
    torso.scale.set(0.92, 1.08, 0.85);
    torso.position.set(0, 1.05, 0);
    torso.castShadow = true;
    this.bodyGroup.add(torso);

    // Peach belly oval (faces -Z)
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 16), this.peachMat);
    belly.scale.set(0.86, 1.0, 0.55);
    belly.position.set(0, 1.03, -0.25);
    this.bodyGroup.add(belly);

    // Back dorsal quills (point toward +Z)
    const backQuillGeo = new THREE.ConeGeometry(0.16, 0.65, 14);
    const bq1 = new THREE.Mesh(backQuillGeo, this.furMat);
    bq1.position.set(0, 1.24, 0.44);
    bq1.rotation.x = Math.PI * 0.42;
    bq1.castShadow = true;
    this.bodyGroup.add(bq1);

    const bq2 = new THREE.Mesh(backQuillGeo, this.furMat);
    bq2.scale.set(0.82, 0.82, 0.82);
    bq2.position.set(0, 0.96, 0.44);
    bq2.rotation.x = Math.PI * 0.48;
    bq2.castShadow = true;
    this.bodyGroup.add(bq2);

    // Cute little tail
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 12), this.furMat);
    tail.position.set(0, 0.72, 0.42);
    tail.rotation.x = Math.PI * 0.56;
    this.bodyGroup.add(tail);

    // --- HEAD GROUP ---
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 1.82, -0.02);
    this.bodyGroup.add(this.headGroup);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.56, 28, 24), this.furMat);
    head.scale.set(1.02, 0.98, 1.02);
    head.castShadow = true;
    this.headGroup.add(head);

    // Peach muzzle (front -Z)
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.36, 22, 18), this.peachMat);
    muzzle.scale.set(1.22, 0.72, 0.85);
    muzzle.position.set(0, -0.16, -0.34);
    this.headGroup.add(muzzle);

    // Cute black nose
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 14), this.blackMat);
    nose.scale.set(0.95, 0.82, 1.45);
    nose.position.set(0, -0.05, -0.66);
    this.headGroup.add(nose);

    // Confident Sonic smile (curved tube)
    const smileCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.19, -0.22, -0.58),
      new THREE.Vector3(0.02, -0.31, -0.64),
      new THREE.Vector3(0.24, -0.19, -0.56)
    );
    const smile = new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 12, 0.022, 8, false), this.blackMat);
    this.headGroup.add(smile);

    // Connected white eyes (classic Sonic style!)
    this.eyesGroup = new THREE.Group();
    this.headGroup.add(this.eyesGroup);

    const eyeGeo = new THREE.SphereGeometry(0.21, 20, 18);
    const leftEye = new THREE.Mesh(eyeGeo, this.whiteMat);
    leftEye.scale.set(0.86, 1.24, 0.55);
    leftEye.position.set(-0.15, 0.1, -0.46);
    this.eyesGroup.add(leftEye);

    const rightEye = new THREE.Mesh(eyeGeo, this.whiteMat);
    rightEye.scale.set(0.86, 1.24, 0.55);
    rightEye.position.set(0.15, 0.1, -0.46);
    this.eyesGroup.add(rightEye);

    // Green irises + glossy black pupils + bright catchlights
    for (const side of [-1, 1]) {
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 14), this.irisMat);
      iris.scale.set(0.85, 1.25, 0.45);
      iris.position.set(side * 0.14, 0.09, -0.555);
      this.eyesGroup.add(iris);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), this.blackMat);
      pupil.scale.set(0.82, 1.25, 0.45);
      pupil.position.set(side * 0.14, 0.09, -0.585);
      this.eyesGroup.add(pupil);

      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), this.whiteMat);
      glint.position.set(side * 0.14 - 0.025, 0.145, -0.605);
      this.eyesGroup.add(glint);
    }

    // Iconic pointy ears with peach insides
    for (const side of [-1, 1]) {
      const earGroup = new THREE.Group();
      earGroup.position.set(side * 0.34, 0.45, -0.05);
      earGroup.rotation.z = -side * 0.34;
      earGroup.rotation.x = -0.1;

      const outerEar = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.38, 12), this.furMat);
      outerEar.castShadow = true;
      earGroup.add(outerEar);

      const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 10), this.peachMat);
      innerEar.position.set(0, -0.02, -0.06);
      earGroup.add(innerEar);

      this.headGroup.add(earGroup);
    }

    // --- 6 ICONIC SWEEPING HEAD QUILLS ---
    this.quillsGroup = new THREE.Group();
    this.headGroup.add(this.quillsGroup);

    const quillSpecs = [
      // Top central quills
      { pos: [0, 0.24, 0.56], rot: [1.18, 0, 0], rad: 0.27, len: 1.15 },
      { pos: [0, -0.05, 0.58], rot: [1.46, 0, 0], rad: 0.25, len: 1.05 },
      { pos: [0, -0.30, 0.50], rot: [1.76, 0, 0], rad: 0.21, len: 0.85 },
      // Side sweeping quills (left & right)
      { pos: [-0.34, 0.10, 0.44], rot: [1.28, -0.34, 0.22], rad: 0.21, len: 0.94 },
      { pos: [0.34, 0.10, 0.44], rot: [1.28, 0.34, -0.22], rad: 0.21, len: 0.94 },
      { pos: [-0.30, -0.18, 0.40], rot: [1.58, -0.38, 0.18], rad: 0.18, len: 0.78 },
      { pos: [0.30, -0.18, 0.40], rot: [1.58, 0.38, -0.18], rad: 0.18, len: 0.78 },
    ];

    this.quillMeshes = [];
    for (const q of quillSpecs) {
      const mesh = new THREE.Mesh(new THREE.ConeGeometry(q.rad, q.len, 16), this.furMat);
      mesh.position.set(...q.pos);
      mesh.rotation.set(...q.rot);
      mesh.castShadow = true;
      this.quillsGroup.add(mesh);
      this.quillMeshes.push({ mesh, baseRotX: q.rot[0] });
    }

    // --- ARMS & WHITE GLOVES ---
    this.leftArm = this._buildArm(-1);
    this.rightArm = this._buildArm(1);
    this.bodyGroup.add(this.leftArm, this.rightArm);

    // --- LEGS & ICONIC RED SHOES ---
    this.leftLeg = this._buildLeg(-1);
    this.rightLeg = this._buildLeg(1);
    this.bodyGroup.add(this.leftLeg, this.rightLeg);
  }

  _buildArm(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.44, 1.32, 0);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.48, 8, 12), this.peachMat);
    upper.position.set(side * 0.08, -0.26, 0);
    upper.rotation.z = side * 0.22;
    upper.castShadow = true;
    pivot.add(upper);

    // Glove cuff
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.14, 14), this.whiteMat);
    cuff.position.set(side * 0.15, -0.52, 0);
    pivot.add(cuff);

    // Cartoon gloved fist
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 14), this.whiteMat);
    hand.scale.set(1.05, 0.95, 1.15);
    hand.position.set(side * 0.17, -0.66, -0.04);
    hand.castShadow = true;
    pivot.add(hand);

    return pivot;
  }

  _buildLeg(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.22, 0.68, 0);

    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.44, 8, 12), this.furMat);
    leg.position.set(0, -0.24, 0);
    leg.castShadow = true;
    pivot.add(leg);

    // White sock cuff
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.125, 0.16, 14), this.whiteMat);
    sock.position.set(0, -0.48, 0);
    pivot.add(sock);

    // Iconic red running sneaker!
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.60, -0.10);

    const shoeMain = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.34, 10, 16), this.shoeRedMat);
    shoeMain.rotation.x = Math.PI / 2;
    shoeMain.scale.set(1.05, 1.0, 0.86);
    shoeMain.castShadow = true;
    shoeGroup.add(shoeMain);

    // White sneaker stripe
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.19, 0.11), this.whiteMat);
    stripe.position.set(0, 0.02, -0.02);
    shoeGroup.add(stripe);

    // Gold buckle on outer side
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.13), this.goldMat);
    buckle.position.set(side * 0.16, 0.02, -0.02);
    shoeGroup.add(buckle);

    // White sole
    const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.34, 8, 12), this.whiteMat);
    sole.rotation.x = Math.PI / 2;
    sole.scale.set(1.06, 1.0, 0.28);
    sole.position.set(0, -0.10, 0);
    shoeGroup.add(sole);

    pivot.add(shoeGroup);
    return pivot;
  }

  _buildSpinBall() {
    this.spinBallGroup = new THREE.Group();
    this.spinBallGroup.position.set(0, 0.78, 0);
    this.spinBallGroup.visible = false;

    this.spinCoreMat = new THREE.MeshStandardMaterial({
      color: 0x0b70ff,
      roughness: 0.2,
      metalness: 0.2,
      emissive: 0x00aaff,
      emissiveIntensity: 0.85,
    });

    const core = new THREE.Mesh(new THREE.SphereGeometry(0.68, 24, 20), this.spinCoreMat);
    core.castShadow = true;
    this.spinBallGroup.add(core);

    // Spiky silhouette fins around the spinning ball
    const finGeo = new THREE.ConeGeometry(0.24, 0.56, 10);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const fin = new THREE.Mesh(finGeo, this.spinCoreMat);
      fin.position.set(0, Math.sin(a) * 0.58, Math.cos(a) * 0.58);
      fin.rotation.x = Math.PI / 2 - a;
      this.spinBallGroup.add(fin);
    }

    // Translucent outer sonic energy halo
    this.spinHaloMat = new THREE.MeshBasicMaterial({
      color: 0x4de8ff,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
    });
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.08, 12, 32), this.spinHaloMat);
    halo.rotation.y = Math.PI / 2;
    this.spinBallGroup.add(halo);

    this.root.add(this.spinBallGroup);
  }

  _buildSpeedWheels() {
    // Classic Sonic cartoon spinning red-and-white figure-8 speed blur under his legs!
    this.speedWheelsGroup = new THREE.Group();
    this.speedWheelsGroup.position.set(0, 0.42, 0.04);
    this.speedWheelsGroup.visible = false;

    const wheelMat = new THREE.MeshBasicMaterial({
      color: 0xff2a3c,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });

    for (const side of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.11, 10, 24), wheelMat);
      w.rotation.y = Math.PI / 2;
      w.position.set(side * 0.24, 0, 0);
      this.speedWheelsGroup.add(w);

      const inner = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 8, 20), ringMat);
      inner.rotation.y = Math.PI / 2;
      inner.position.set(side * 0.24, 0, 0);
      this.speedWheelsGroup.add(inner);
    }

    this.bodyGroup.add(this.speedWheelsGroup);
  }

  _buildSuperAura() {
    this.superAuraGroup = new THREE.Group();
    this.superAuraGroup.position.set(0, 1.15, 0);
    this.superAuraGroup.visible = false;

    const auraMat = new THREE.MeshBasicMaterial({
      color: 0xffd700,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.auraShell = new THREE.Mesh(new THREE.SphereGeometry(1.12, 20, 16), auraMat);
    this.superAuraGroup.add(this.auraShell);

    // Golden energy light that illuminates the ground below Super Sonic!
    this.superLight = new THREE.PointLight(0xffcc22, 0, 12, 1.8);
    this.superLight.position.set(0, 1.2, 0);
    this.root.add(this.superLight);

    // Orbiting golden sparkles
    this.orbitStars = [];
    const starGeo = new THREE.OctahedronGeometry(0.14, 0);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xfff699 });
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Mesh(starGeo, starMat);
      this.superAuraGroup.add(s);
      this.orbitStars.push(s);
    }

    this.root.add(this.superAuraGroup);
  }

  setSuperMode(enabled) {
    if (this.isSuper === enabled) return;
    this.isSuper = enabled;
    if (enabled) {
      this.furMat.color.setHex(0xffd000);
      this.furMat.emissive.setHex(0xc47800);
      this.furMat.emissiveIntensity = 0.35;
      this.irisMat.color.setHex(0xff1e3c);
      this.irisMat.emissive.setHex(0xaa0011);
      this.spinCoreMat.color.setHex(0xffd700);
      this.spinCoreMat.emissive.setHex(0xc47800);
      this.spinHaloMat.color.setHex(0xfff088);
      this.superAuraGroup.visible = true;
      this.superLight.intensity = 2.0;
    } else {
      this.furMat.color.setHex(0x0b63f6);
      this.furMat.emissive.setHex(0x021740);
      this.furMat.emissiveIntensity = 0.18;
      this.irisMat.color.setHex(0x15c749);
      this.irisMat.emissive.setHex(0x064f1c);
      this.spinCoreMat.color.setHex(0x0b70ff);
      this.spinCoreMat.emissive.setHex(0x00aaff);
      this.spinHaloMat.color.setHex(0x4de8ff);
      this.superAuraGroup.visible = false;
      this.superLight.intensity = 0;
    }
  }

  update(dt, { state, speed, maxSpeed, laneTilt, isRolling, isJumping, isBoosting, blinkInvuln }) {
    // Eye blink animation
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.blinkTimer = 2.2 + Math.random() * 2.5;
    }
    const blinking = this.blinkTimer < 0.12;
    this.eyesGroup.scale.y = blinking ? 0.15 : 1;

    // Invulnerability flicker after a bump
    if (blinkInvuln > 0) {
      this.root.visible = Math.floor(blinkInvuln * 18) % 2 === 0;
    } else {
      this.root.visible = true;
    }

    // Super Sonic aura animation
    if (this.isSuper) {
      const t = performance.now() * 0.005;
      this.auraShell.scale.setScalar(1 + Math.sin(t * 2.4) * 0.08);
      for (let i = 0; i < this.orbitStars.length; i++) {
        const a = t * 1.4 + (i / this.orbitStars.length) * Math.PI * 2;
        this.orbitStars[i].position.set(
          Math.cos(a) * 1.05,
          Math.sin(a * 1.7) * 0.65,
          Math.sin(a) * 1.05
        );
        this.orbitStars[i].rotation.y += dt * 6;
      }
      // Raise quills heroically in Super Sonic form!
      for (const q of this.quillMeshes) {
        q.mesh.rotation.x = THREE.MathUtils.lerp(q.mesh.rotation.x, q.baseRotX - 0.32, dt * 6);
      }
    } else {
      for (const q of this.quillMeshes) {
        q.mesh.rotation.x = THREE.MathUtils.lerp(q.mesh.rotation.x, q.baseRotX, dt * 6);
      }
    }

    // Idle animation on title screen (foot-tapping & cheerful bounce!)
    if (state === 'title') {
      const t = performance.now() * 0.004;
      this.bodyGroup.visible = true;
      this.spinBallGroup.visible = false;
      this.speedWheelsGroup.visible = false;

      this.bodyGroup.position.y = Math.abs(Math.sin(t * 1.1)) * 0.06;
      this.bodyGroup.rotation.set(0, Math.sin(t * 0.5) * 0.18, 0);
      this.headGroup.rotation.y = Math.sin(t * 0.9) * 0.16;
      this.headGroup.rotation.z = Math.sin(t * 0.7) * 0.06;

      // Iconic impatient foot tap!
      this.rightLeg.rotation.x = -0.15 + Math.abs(Math.sin(t * 3.8)) * 0.32;
      this.leftLeg.rotation.x = 0.05;
      this.leftArm.rotation.x = -0.15;
      this.leftArm.rotation.z = 0.25;
      this.rightArm.rotation.x = -0.15;
      this.rightArm.rotation.z = -0.25;
      return;
    }

    // Spin-ball mode (jumping or rolling!)
    const showBall = isRolling || isJumping;
    this.isBall = showBall;
    if (showBall) {
      this.bodyGroup.visible = false;
      this.spinBallGroup.visible = true;
      this.spinBallGroup.rotation.x -= dt * (22 + speed * 0.25);
      this.spinBallGroup.rotation.z = -laneTilt * 0.45;
      const squash = isRolling ? 0.88 : 1.0;
      this.spinBallGroup.scale.set(1.0 / Math.sqrt(squash), squash, 1.0 / Math.sqrt(squash));
      return;
    }

    // Full running / Super Sonic flying animation!
    this.bodyGroup.visible = true;
    this.spinBallGroup.visible = false;

    const speedRatio = THREE.MathUtils.clamp(speed / maxSpeed, 0.2, 1.5);
    this.runPhase += dt * (15 + speed * 0.45);

    // Lean forward dynamically into the speed & tilt into lane changes
    const forwardLean = 0.18 + speedRatio * 0.34 + (isBoosting ? 0.18 : 0);
    this.bodyGroup.rotation.x = -forwardLean;
    this.bodyGroup.rotation.z = THREE.MathUtils.lerp(this.bodyGroup.rotation.z, -laneTilt * 0.52, dt * 14);
    this.bodyGroup.rotation.y = THREE.MathUtils.lerp(this.bodyGroup.rotation.y, -laneTilt * 0.24, dt * 14);

    if (this.isSuper) {
      // Super Sonic glides effortlessly slightly above the track!
      this.bodyGroup.position.y = 0.32 + Math.sin(this.runPhase * 0.35) * 0.12;
      this.leftLeg.rotation.x = 0.45 + Math.sin(this.runPhase * 0.3) * 0.1;
      this.rightLeg.rotation.x = 0.72 + Math.cos(this.runPhase * 0.3) * 0.1;
      this.leftArm.rotation.x = 0.95;
      this.rightArm.rotation.x = 0.95;
      this.leftArm.rotation.z = 0.45;
      this.rightArm.rotation.z = -0.45;
      this.speedWheelsGroup.visible = false;
    } else {
      // Iconic high-speed Sonic run!
      this.bodyGroup.position.y = Math.abs(Math.sin(this.runPhase)) * 0.15;
      const legSwing = 1.15 + speedRatio * 0.35;
      this.leftLeg.rotation.x = Math.sin(this.runPhase) * legSwing;
      this.rightLeg.rotation.x = Math.sin(this.runPhase + Math.PI) * legSwing;

      // At high speed Sonic sweeps both arms dramatically behind him (classic Sonic run!)
      if (speedRatio > 0.65 || isBoosting) {
        this.leftArm.rotation.x = 1.15 + Math.sin(this.runPhase * 0.5) * 0.12;
        this.rightArm.rotation.x = 1.15 + Math.cos(this.runPhase * 0.5) * 0.12;
        this.leftArm.rotation.z = 0.38;
        this.rightArm.rotation.z = -0.38;
        this.speedWheelsGroup.visible = true;
        this.speedWheelsGroup.rotation.x -= dt * 32;
      } else {
        this.leftArm.rotation.x = Math.sin(this.runPhase + Math.PI) * 0.95;
        this.rightArm.rotation.x = Math.sin(this.runPhase) * 0.95;
        this.leftArm.rotation.z = 0.15;
        this.rightArm.rotation.z = -0.15;
        this.speedWheelsGroup.visible = false;
      }
    }

    // Head looks slightly forward despite body lean
    this.headGroup.rotation.x = forwardLean * 0.65;
    this.headGroup.rotation.y = -laneTilt * 0.25;
  }
}

export class SpeedRibbonTrail {
  constructor(scene) {
    this.segments = 24;
    this.positions = new Float32Array(this.segments * 2 * 3);
    this.colors = new Float32Array(this.segments * 2 * 3);

    const indices = [];
    for (let i = 0; i < this.segments - 1; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
    this.geometry.setIndex(indices);

    this.material = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);

    this.points = Array.from({ length: this.segments }, () => new THREE.Vector3(0, 1, 0));
  }

  reset(pos) {
    for (const p of this.points) p.copy(pos);
  }

  update(sonicPos, worldDeltaZ, active, mode) {
    // Shift existing trail points back in world space (+Z since Sonic runs toward -Z)
    for (let i = this.segments - 1; i > 0; i--) {
      this.points[i].copy(this.points[i - 1]);
      this.points[i].z += worldDeltaZ;
    }
    this.points[0].set(sonicPos.x, sonicPos.y + 0.95, sonicPos.z + 0.45);

    this.mesh.visible = active;
    if (!active) return;

    const cHead = new THREE.Color();
    const cTail = new THREE.Color();
    if (mode === 'super') {
      cHead.setHex(0xfff566);
      cTail.setHex(0xff8800);
    } else if (mode === 'boost') {
      cHead.setHex(0x55ffff);
      cTail.setHex(0x0044ff);
    } else {
      cHead.setHex(0x33bbff);
      cTail.setHex(0x0033cc);
    }

    const posAttr = this.geometry.attributes.position;
    const colAttr = this.geometry.attributes.color;
    const tmpCol = new THREE.Color();

    for (let i = 0; i < this.segments; i++) {
      const t = i / (this.segments - 1);
      const halfW = (1 - t) * (mode === 'normal' ? 0.36 : 0.62);
      const p = this.points[i];

      const idx = i * 2;
      posAttr.setXYZ(idx, p.x - halfW, p.y, p.z);
      posAttr.setXYZ(idx + 1, p.x + halfW, p.y, p.z);

      tmpCol.copy(cHead).lerp(cTail, t).multiplyScalar(1 - t);
      colAttr.setXYZ(idx, tmpCol.r, tmpCol.g, tmpCol.b);
      colAttr.setXYZ(idx + 1, tmpCol.r, tmpCol.g, tmpCol.b);
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  }
}
