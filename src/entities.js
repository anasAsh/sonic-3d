import * as THREE from 'three';
import { LANE_WIDTH, TRACK_WIDTH } from './world.js';
import {
  createBoostPadTexture,
  createGoalBannerTexture,
  createGlowSpriteTexture,
  createZombieFaceTexture,
} from './textures.js';

export class EntityManager {
  constructor(scene) {
    this.scene = scene;
    this.items = []; // rings, springs, boostPads, badniks, hurdles, goalArches
    this.scatteredRings = [];
    this.particles = [];
    this.critters = [];
    this.shockwaves = [];

    this.spawnZ = -48;
    this.missionType = 'rings';
    this.goalArchSpawned = false;

    // Shared high-polish geometries & materials
    this.ringGeo = new THREE.TorusGeometry(0.62, 0.16, 14, 28);
    this.ringMat = new THREE.MeshStandardMaterial({
      color: 0xffd000,
      metalness: 0.88,
      roughness: 0.16,
      emissive: 0x804d00,
      emissiveIntensity: 0.26,
    });

    this.diamondGeo = new THREE.OctahedronGeometry(0.75, 0);
    this.diamondMat = new THREE.MeshPhysicalMaterial({
      color: 0x26f5ff,
      metalness: 0.35,
      roughness: 0.1,
      clearcoat: 1.0,
      emissive: 0x00aaff,
      emissiveIntensity: 0.72,
    });

    this.boostTex = createBoostPadTexture();
    this.boostMat = new THREE.MeshStandardMaterial({
      map: this.boostTex,
      emissive: 0xff8800,
      emissiveMap: this.boostTex,
      emissiveIntensity: 0.62,
      roughness: 0.28,
    });

    this.goalBannerTex = createGoalBannerTexture();
    this.glowTex = createGlowSpriteTexture();
    this.zombieFaceTex = createZombieFaceTexture();
    this.zombieSkinMat = new THREE.MeshStandardMaterial({ color: 0x529e3d, roughness: 0.75 });
    this.zombieFaceMat = new THREE.MeshStandardMaterial({ map: this.zombieFaceTex, roughness: 0.72 });
    this.zombieShirtMat = new THREE.MeshStandardMaterial({ color: 0x1ba8bd, roughness: 0.7 });
    this.zombiePantsMat = new THREE.MeshStandardMaterial({ color: 0x3f438c, roughness: 0.78 });

    this.springRedMat = new THREE.MeshPhysicalMaterial({
      color: 0xff1e2d,
      roughness: 0.2,
      clearcoat: 0.8,
      emissive: 0x550008,
      emissiveIntensity: 0.25,
    });
    this.springYellowMat = new THREE.MeshStandardMaterial({
      color: 0xffe01a,
      roughness: 0.25,
      metalness: 0.3,
      emissive: 0x664400,
      emissiveIntensity: 0.3,
    });
    this.metalMat = new THREE.MeshStandardMaterial({
      color: 0xd0d8e8,
      metalness: 0.85,
      roughness: 0.2,
    });
    this.badnikRedMat = new THREE.MeshPhysicalMaterial({
      color: 0xe61c2e,
      roughness: 0.18,
      metalness: 0.25,
      clearcoat: 0.9,
    });
    this.badnikDarkMat = new THREE.MeshStandardMaterial({
      color: 0x1b1e29,
      roughness: 0.35,
      metalness: 0.5,
    });
    this.badnikBlueMat = new THREE.MeshPhysicalMaterial({
      color: 0x1577ff,
      roughness: 0.2,
      metalness: 0.4,
      clearcoat: 0.8,
    });
    this.hurdleMat = new THREE.MeshStandardMaterial({
      color: 0xff5a1f,
      roughness: 0.4,
      emissive: 0x551500,
      emissiveIntensity: 0.2,
    });
    this.stripeWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.3,
    });

    this.particleGeo = new THREE.OctahedronGeometry(0.22, 0);
  }

  reset(missionType = 'rings') {
    for (const it of this.items) this.scene.remove(it.mesh);
    for (const sr of this.scatteredRings) this.scene.remove(sr.mesh);
    for (const p of this.particles) this.scene.remove(p.mesh);
    for (const c of this.critters) this.scene.remove(c.mesh);
    for (const sw of this.shockwaves) this.scene.remove(sw.mesh);

    this.items = [];
    this.scatteredRings = [];
    this.particles = [];
    this.critters = [];
    this.shockwaves = [];
    this.missionType = missionType;
    this.goalArchSpawned = false;

    // Tailored joyful opening stretch matching the stage's unique mission!
    if (missionType === 'badniks') {
      this._spawnRingLine(0, -24, 4, 3.0, 1.15);
      this._spawnMotobug(0, -44);
      this._spawnRingArc(0, -38, 5, 3.0, 1.15, 3.4);
      this._spawnBuzzBomber(1, -66);
      this._spawnRingLine(1, -58, 4, 3.0, 1.8);
      this.spawnZ = -84;
    } else if (missionType === 'springs') {
      this._spawnRingLine(0, -24, 4, 3.0, 1.15);
      this._spawnSpring(0, -40);
      this._spawnRingArc(0, -44, 8, 3.4, 2.2, 7.2);
      this.spawnZ = -82;
    } else if (missionType === 'boosts') {
      this._spawnBoostPad(0, -34);
      this._spawnRingLine(0, -42, 8, 3.4, 1.15);
      this._spawnBoostPad(1, -74);
      this.spawnZ = -92;
    } else if (missionType === 'diamonds') {
      this._spawnRingLine(0, -24, 5, 3.2, 1.15);
      this._spawnDiamond(0, 1.5, -44);
      this._spawnBlockZombie(0, -60);
      this._spawnRingArc(0, -54, 5, 3.4, 1.3, 3.8);
      this._spawnBlockZombie(1, -76);
      this._spawnDiamond(1, 3.5, -76);
      this.spawnZ = -90;
    } else {
      this._spawnRingLine(0, -26, 8, 3.1, 1.15);
      this._spawnBoostPad(0, -56);
      this._spawnRingLine(0, -64, 7, 3.3, 1.15);
      this.spawnZ = -92;
    }
  }

  spawnGoalArchAhead() {
    if (this.goalArchSpawned) return;
    this.goalArchSpawned = true;
    // Place the celebratory finish arch well ahead for an exciting final sprint!
    const archZ = -190;
    this._spawnGoalArch(archZ);
    this._spawnRingLine(0, archZ + 50, 10, 4.0, 1.2);
  }

  _laneX(lane) {
    return lane * LANE_WIDTH;
  }

  _spawnRing(x, y, z) {
    const mesh = new THREE.Mesh(this.ringGeo, this.ringMat);
    mesh.position.set(x, y, z);
    mesh.castShadow = false;
    this.scene.add(mesh);
    this.items.push({
      type: 'ring',
      mesh,
      baseY: y,
      phase: z * 0.12,
      collected: false,
    });
  }

  _spawnDiamond(lane, y, z) {
    const mesh = new THREE.Mesh(this.diamondGeo, this.diamondMat);
    mesh.scale.set(0.9, 1.25, 0.9);
    mesh.position.set(this._laneX(lane), y, z);
    this.scene.add(mesh);
    this.items.push({
      type: 'diamond',
      mesh,
      baseY: y,
      phase: z * 0.15,
      collected: false,
    });
  }

  _spawnRingLine(lane, startZ, count, spacing = 3.2, y = 1.15) {
    const x = this._laneX(lane);
    for (let i = 0; i < count; i++) {
      this._spawnRing(x, y, startZ - i * spacing);
    }
  }

  _spawnRingArc(lane, startZ, count, spacing, baseY, peakY) {
    const x = this._laneX(lane);
    for (let i = 0; i < count; i++) {
      const t = i / Math.max(1, count - 1);
      const y = baseY + Math.sin(t * Math.PI) * (peakY - baseY);
      this._spawnRing(x, y, startZ - i * spacing);
    }
  }

  _spawnSpring(lane, z) {
    const group = new THREE.Group();
    group.position.set(this._laneX(lane), 0, z);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.2, 16), this.metalMat);
    base.position.y = 0.1;
    group.add(base);

    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.55, 12), this.springYellowMat);
    coil.position.y = 0.45;
    group.add(coil);

    const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.95, 0.32, 20), this.springRedMat);
    pad.position.y = 0.78;
    pad.castShadow = true;
    group.add(pad);

    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), this.springYellowMat);
    star.scale.set(1, 0.3, 1);
    star.position.y = 0.96;
    group.add(star);

    this.scene.add(group);
    this.items.push({ type: 'spring', mesh: group, lane, triggered: false });
  }

  _spawnBoostPad(lane, z) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 7.2), this.boostMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(this._laneX(lane), 0.06, z);
    this.scene.add(mesh);
    this.items.push({ type: 'boost', mesh, lane, triggered: false });
  }

  _spawnBlockZombie(lane, z, patrol = false) {
    // Classic blocky Minecraft-style Zombie with outstretched arms shuffling toward Sonic!
    const group = new THREE.Group();
    group.position.set(this._laneX(lane), 0, z);

    // Blocky purple-blue legs
    const legGeo = new THREE.BoxGeometry(0.42, 0.92, 0.42);
    const leftLeg = new THREE.Mesh(legGeo, this.zombiePantsMat);
    leftLeg.position.set(-0.24, 0.46, 0);
    leftLeg.castShadow = true;
    group.add(leftLeg);

    const rightLeg = new THREE.Mesh(legGeo, this.zombiePantsMat);
    rightLeg.position.set(0.24, 0.46, 0);
    rightLeg.castShadow = true;
    group.add(rightLeg);

    // Classic cyan-teal shirt torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.96, 0.48), this.zombieShirtMat);
    torso.position.set(0, 1.4, 0);
    torso.castShadow = true;
    group.add(torso);

    // Outstretched green zombie arms reaching forward (+Z toward Sonic!)
    const armGeo = new THREE.BoxGeometry(0.36, 0.36, 0.98);
    const leftArm = new THREE.Mesh(armGeo, this.zombieSkinMat);
    leftArm.position.set(-0.66, 1.66, 0.38);
    leftArm.castShadow = true;
    group.add(leftArm);

    const rightArm = new THREE.Mesh(armGeo, this.zombieSkinMat);
    rightArm.position.set(0.66, 1.66, 0.38);
    rightArm.castShadow = true;
    group.add(rightArm);

    // Iconic cubic green head with pixel-art zombie face on the front (+Z) side!
    const headMats = [
      this.zombieSkinMat, // +x
      this.zombieSkinMat, // -x
      this.zombieSkinMat, // +y
      this.zombieSkinMat, // -y
      this.zombieFaceMat, // +z (faces player!)
      this.zombieSkinMat, // -z
    ];
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.92), headMats);
    head.position.set(0, 2.34, 0);
    head.castShadow = true;
    group.add(head);

    this.scene.add(group);
    this.items.push({
      type: 'badnik',
      subtype: 'zombie',
      mesh: group,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      head,
      walkPhase: Math.random() * Math.PI * 2,
      patrol,
      patrolPhase: Math.random() * Math.PI * 2,
      patrolSpeed: 1.9 + Math.random() * 0.7,
      lane,
      hit: false,
    });
  }

  _spawnMotobug(lane, z) {
    // In Stage 5 (Minecraft Block World), spawn iconic Voxel Zombies instead of Motobugs!
    if (this.missionType === 'diamonds') {
      this._spawnBlockZombie(lane, z, false);
      return;
    }
    const group = new THREE.Group();
    group.position.set(this._laneX(lane), 0, z);

    // Oversized tire
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.24, 12, 20), this.badnikDarkMat);
    wheel.rotation.y = Math.PI / 2;
    wheel.position.y = 0.75;
    wheel.castShadow = true;
    group.add(wheel);

    // Glossy candy-red ladybug shell
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.92, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
      this.badnikRedMat
    );
    shell.scale.set(0.95, 0.95, 1.2);
    shell.position.set(0, 0.78, 0.05);
    shell.castShadow = true;
    group.add(shell);

    // Cute black spots on shell
    const spotGeo = new THREE.SphereGeometry(0.2, 10, 8);
    for (const [sx, sy, sz] of [[-0.48, 1.32, 0.1], [0.48, 1.32, 0.1], [0, 1.54, -0.35], [0, 1.48, 0.55]]) {
      const sp = new THREE.Mesh(spotGeo, this.badnikDarkMat);
      sp.position.set(sx, sy, sz);
      group.add(sp);
    }

    // Silly glowing headlight eyes facing player (+Z)
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffff66 });
    for (const s of [-0.34, 0.34]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), eyeMat);
      eye.position.set(s, 1.0, 0.98);
      group.add(eye);
    }

    // Antennae
    for (const s of [-0.3, 0.3]) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 6), this.metalMat);
      ant.position.set(s, 1.6, 0.65);
      ant.rotation.x = 0.45;
      ant.rotation.z = -s * 0.6;
      group.add(ant);
    }

    this.scene.add(group);
    this.items.push({ type: 'badnik', subtype: 'motobug', mesh: group, wheel, lane, hit: false });
  }

  _spawnPatrolMotobug(z) {
    if (this.missionType === 'diamonds') {
      this._spawnBlockZombie(0, z, true);
      return;
    }
    // Cheeky robot that weaves side-to-side across the track!
    this._spawnMotobug(0, z);
    const it = this.items[this.items.length - 1];
    it.patrol = true;
    it.patrolPhase = Math.random() * Math.PI * 2;
    it.patrolSpeed = 2.1 + Math.random() * 0.9;
  }

  _spawnSpikyRoller(lane, z) {
    // Colorful spinning spiky bumper wheel rolling toward Sonic — jump over or dodge!
    const group = new THREE.Group();
    group.position.set(this._laneX(lane), 0.95, z);

    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.72, 0.72, 2.1, 16),
      this.badnikDarkMat
    );
    core.rotation.z = Math.PI / 2;
    core.castShadow = true;
    group.add(core);

    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 0.76, 0.55, 16),
      this.springYellowMat
    );
    band.rotation.z = Math.PI / 2;
    group.add(band);

    // Bright red cartoon spikes around the roller
    const spikeGeo = new THREE.ConeGeometry(0.18, 0.48, 8);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      for (const sx of [-0.65, 0.65]) {
        const sp = new THREE.Mesh(spikeGeo, this.badnikRedMat);
        sp.position.set(sx, Math.sin(a) * 0.82, Math.cos(a) * 0.82);
        sp.rotation.x = Math.PI / 2 - a;
        group.add(sp);
      }
    }

    this.scene.add(group);
    this.items.push({ type: 'roller', mesh: group, lane, hit: false });
  }

  _spawnBuzzBomber(lane, z) {
    const group = new THREE.Group();
    const baseY = 2.05;
    group.position.set(this._laneX(lane), baseY, z);

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 0.85, 10, 16), this.badnikBlueMat);
    body.rotation.x = Math.PI / 2;
    body.castShadow = true;
    group.add(body);

    // Yellow bee stripes
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.08, 8, 18), this.springYellowMat);
    stripe.position.z = -0.15;
    group.add(stripe);

    // Glowing yellow eyes
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffef55 });
    for (const s of [-0.24, 0.24]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), eyeMat);
      eye.position.set(s, 0.14, 0.66);
      group.add(eye);
    }

    // Translucent flapping wings
    const wingMat = new THREE.MeshBasicMaterial({
      color: 0xc2f5ff,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });
    const wingGeo = new THREE.PlaneGeometry(1.15, 0.48);
    const leftWing = new THREE.Mesh(wingGeo, wingMat);
    leftWing.position.set(-0.72, 0.45, 0);
    group.add(leftWing);
    const rightWing = new THREE.Mesh(wingGeo, wingMat);
    rightWing.position.set(0.72, 0.45, 0);
    group.add(rightWing);

    this.scene.add(group);
    this.items.push({
      type: 'badnik',
      subtype: 'buzz',
      mesh: group,
      leftWing,
      rightWing,
      baseY,
      phase: Math.random() * Math.PI * 2,
      lane,
      hit: false,
    });
  }

  _spawnLowBarrier(lane, z) {
    // Bright cheerful jump-over barrier (low & easy to jump over!)
    const group = new THREE.Group();
    group.position.set(this._laneX(lane), 0, z);

    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.85, 0.7), this.hurdleMat);
    bar.position.y = 0.62;
    bar.castShadow = true;
    group.add(bar);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.24, 0.74), this.stripeWhiteMat);
    stripe.position.y = 0.74;
    group.add(stripe);

    for (const s of [-1.05, 1.05]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.65, 8), this.metalMat);
      leg.position.set(s, 0.32, 0);
      group.add(leg);
    }

    this.scene.add(group);
    this.items.push({ type: 'lowBarrier', mesh: group, lane, hit: false });
  }

  _spawnRollGate(lane, z) {
    // High colorful gate with glowing arrow — roll/spin-dash under it or switch lanes!
    const group = new THREE.Group();
    group.position.set(this._laneX(lane), 0, z);

    for (const s of [-1.22, 1.22]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 3.2, 10), this.metalMat);
      post.position.set(s, 1.6, 0);
      post.castShadow = true;
      group.add(post);
    }

    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.75, 1.1, 0.68), this.badnikBlueMat);
    beam.position.y = 2.5;
    beam.castShadow = true;
    group.add(beam);

    const accent = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.24, 0.72), this.springYellowMat);
    accent.position.y = 2.02;
    group.add(accent);

    this.scene.add(group);
    this.items.push({ type: 'rollGate', mesh: group, lane, hit: false });
  }

  _spawnGoalArch(z) {
    const group = new THREE.Group();
    group.position.set(0, 0, z);

    const halfW = TRACK_WIDTH * 0.48;
    for (const s of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.68, 8.5, 14), this.metalMat);
      pillar.position.set(s * halfW, 4.25, 0);
      pillar.castShadow = true;
      group.add(pillar);

      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), this.ringMat);
      orb.position.set(s * halfW, 9.1, 0);
      group.add(orb);
    }

    const bannerMat = new THREE.MeshStandardMaterial({
      map: this.goalBannerTex,
      emissive: 0x332200,
      emissiveIntensity: 0.35,
      roughness: 0.3,
    });
    const banner = new THREE.Mesh(new THREE.BoxGeometry(TRACK_WIDTH * 1.02, 2.5, 0.65), bannerMat);
    banner.position.set(0, 7.2, 0);
    group.add(banner);

    // Giant spinning Golden Goal Ring in the center!
    const giantRing = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.32, 16, 36), this.ringMat);
    giantRing.position.set(0, 3.1, 0);
    group.add(giantRing);

    this.scene.add(group);
    this.items.push({ type: 'goalArch', mesh: group, giantRing, triggered: false });
  }

  spawnPattern(difficulty = 0) {
    // Once the stage finish arch is spawned, keep the final stretch clear & celebratory!
    if (this.goalArchSpawned) {
      this._spawnRingLine(0, this.spawnZ - 6, 4, 3.2, 1.2);
      this.spawnZ -= 26;
      return;
    }

    const lanes = [-1, 0, 1];
    const lane = lanes[Math.floor(Math.random() * 3)];
    const otherLanes = lanes.filter((l) => l !== lane);
    const laneB = otherLanes[0];
    const laneC = otherLanes[1];

    // Higher obstacle density & variety (always keeping at least one fun counter-move: dodge, jump, roll, or smash!)
    const r = Math.random();
    let pick;
    if (this.missionType === 'badniks' && r < 0.46) {
      pick = Math.random() > 0.4 ? 2 : 8;
    } else if (this.missionType === 'springs' && r < 0.44) {
      pick = 0;
    } else if (this.missionType === 'boosts' && r < 0.44) {
      pick = 1;
    } else if (this.missionType === 'rings' && r < 0.30) {
      pick = Math.random() > 0.5 ? 6 : 4;
    } else {
      pick = Math.floor(Math.random() * 10);
    }

    // Tighten spacing slightly as minutes pass for extra excitement without changing run speed!
    const paceTrim = Math.min(8, difficulty * 6);

    // In Block World (Stage 5), sprinkle glowing Cyan Diamonds + extra iconic Minecraft Zombies!
    if (this.missionType === 'diamonds') {
      if (Math.random() < 0.72) {
        const dLane = lanes[Math.floor(Math.random() * 3)];
        const dHeight = Math.random() > 0.45 ? 3.5 : 1.5;
        this._spawnDiamond(dLane, dHeight, this.spawnZ - 14);
      }
      if (Math.random() < 0.55) {
        this._spawnBlockZombie(laneC, this.spawnZ - 8, Math.random() < 0.25);
      }
    }

    if (pick === 0) {
      // Spring Jump Challenge + Mid-Air Buzz Bomber + Barrier below!
      this._spawnSpring(lane, this.spawnZ);
      this._spawnRingArc(lane, this.spawnZ - 5, 6, 3.8, 2.4, 7.6);
      this._spawnSpikyRoller(lane, this.spawnZ - 16);
      this._spawnLowBarrier(laneB, this.spawnZ - 10);
      this._spawnMotobug(laneC, this.spawnZ - 22);
      this.spawnZ -= (42 - paceTrim);
    } else if (pick === 1) {
      // Turbo Boost Gauntlet: Boost pad + dual barriers & patrolling robot ahead!
      this._spawnBoostPad(lane, this.spawnZ);
      this._spawnRingLine(lane, this.spawnZ - 9, 6, 3.8, 1.15);
      this._spawnRollGate(laneB, this.spawnZ - 14);
      this._spawnMotobug(laneC, this.spawnZ - 14);
      this._spawnSpikyRoller(lane, this.spawnZ - 32);
      this.spawnZ -= (44 - paceTrim);
    } else if (pick === 2) {
      // Double Robot Ambush + Roll Gate!
      this._spawnMotobug(lane, this.spawnZ - 10);
      this._spawnRingArc(lane, this.spawnZ - 4, 5, 3.5, 1.15, 3.6);
      this._spawnBuzzBomber(laneB, this.spawnZ - 18);
      this._spawnRollGate(laneC, this.spawnZ - 18);
      this._spawnLowBarrier(lane, this.spawnZ - 28);
      this.spawnZ -= (40 - paceTrim);
    } else if (pick === 3) {
      // Triple-Choice Obstacle Wall: Jump Barrier | Roll Gate | Robot!
      this._spawnLowBarrier(lane, this.spawnZ - 12);
      this._spawnRingArc(lane, this.spawnZ - 6, 4, 3.2, 1.2, 3.8);
      this._spawnRollGate(laneB, this.spawnZ - 12);
      this._spawnRingLine(laneB, this.spawnZ - 6, 4, 3.0, 0.85);
      this._spawnMotobug(laneC, this.spawnZ - 12);
      this.spawnZ -= (36 - paceTrim);
    } else if (pick === 4) {
      // Slalom S-Curve Rings guarded by Spiky Rollers!
      this._spawnRingLine(-1, this.spawnZ, 4, 3.2, 1.15);
      this._spawnSpikyRoller(0, this.spawnZ - 8);
      this._spawnRingLine(0, this.spawnZ - 16, 4, 3.2, 1.15);
      this._spawnSpikyRoller(-1, this.spawnZ - 22);
      this._spawnRingLine(1, this.spawnZ - 30, 4, 3.2, 1.15);
      this._spawnLowBarrier(0, this.spawnZ - 34);
      this.spawnZ -= (46 - paceTrim);
    } else if (pick === 5) {
      // Hovering Buzz Bomber Duo + Roll Gate + Boost Pad!
      this._spawnBuzzBomber(lane, this.spawnZ - 10);
      this._spawnRollGate(laneB, this.spawnZ - 10);
      this._spawnRingLine(laneB, this.spawnZ - 4, 4, 3.2, 0.85);
      this._spawnBuzzBomber(laneC, this.spawnZ - 24);
      this._spawnBoostPad(lane, this.spawnZ - 24);
      this.spawnZ -= (40 - paceTrim);
    } else if (pick === 6) {
      // Ring Fiesta guarded by Jump Hurdles & Spiky Roller!
      this._spawnRingLine(lane, this.spawnZ - 4, 6, 3.4, 1.2);
      this._spawnRingLine(laneB, this.spawnZ - 4, 5, 3.4, 1.2);
      this._spawnLowBarrier(lane, this.spawnZ - 24);
      this._spawnSpikyRoller(laneB, this.spawnZ - 24);
      this._spawnMotobug(laneC, this.spawnZ - 14);
      this.spawnZ -= (38 - paceTrim);
    } else if (pick === 7) {
      // Spiky Roller Gauntlet (staggered rolling hazards across lanes!)
      this._spawnSpikyRoller(lane, this.spawnZ - 8);
      this._spawnRingArc(lane, this.spawnZ - 3, 4, 3.2, 1.2, 4.0);
      this._spawnSpikyRoller(laneB, this.spawnZ - 20);
      this._spawnRollGate(laneC, this.spawnZ - 20);
      this._spawnLowBarrier(lane, this.spawnZ - 32);
      this.spawnZ -= (42 - paceTrim);
    } else if (pick === 8) {
      // Patrolling Weaving Robot + Side Hurdles!
      this._spawnPatrolMotobug(this.spawnZ - 14);
      this._spawnRingLine(0, this.spawnZ - 4, 5, 3.4, 1.25);
      this._spawnLowBarrier(-1, this.spawnZ - 26);
      this._spawnRollGate(1, this.spawnZ - 26);
      if (difficulty > 0.35) {
        this._spawnPatrolMotobug(this.spawnZ - 34);
      }
      this.spawnZ -= (42 - paceTrim);
    } else {
      // Spring-to-Robot Sky Bounce Challenge!
      this._spawnSpring(lane, this.spawnZ - 4);
      this._spawnBuzzBomber(lane, this.spawnZ - 18);
      this._spawnRingArc(lane, this.spawnZ - 8, 6, 3.6, 2.2, 6.8);
      this._spawnRollGate(laneB, this.spawnZ - 14);
      this._spawnSpikyRoller(laneC, this.spawnZ - 14);
      this.spawnZ -= (40 - paceTrim);
    }
  }

  spawnScatterRings(origin, count) {
    const n = Math.min(count, 12);
    for (let i = 0; i < n; i++) {
      const mesh = new THREE.Mesh(this.ringGeo, this.ringMat);
      mesh.position.copy(origin).add(new THREE.Vector3(0, 1.1, 0));
      mesh.scale.setScalar(0.85);
      this.scene.add(mesh);

      const angle = (i / n) * Math.PI * 2;
      const spd = 4.5 + Math.random() * 4.5;
      this.scatteredRings.push({
        mesh,
        vx: Math.cos(angle) * spd,
        vy: 6.5 + Math.random() * 4.0,
        vz: Math.sin(angle) * spd - 6.0, // bounce slightly ahead so kid can catch some!
        life: 3.4,
        pickupDelay: 0.45,
      });
    }
  }

  spawnBurst(pos, colorHex, count = 14, speed = 8) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.particleGeo, mat);
      m.position.copy(pos);
      m.scale.setScalar(0.6 + Math.random() * 0.9);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * speed * 1.6,
        vy: Math.random() * speed * 1.2 + 1.5,
        vz: (Math.random() - 0.5) * speed * 1.4,
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
        gravity: 16,
      });
    }
  }

  spawnFireworks(centerPos) {
    const colors = [0xffe433, 0x00f6ff, 0xff3b8d, 0x4dff6b, 0xff8800, 0xb366ff];
    for (let b = 0; b < 5; b++) {
      const origin = new THREE.Vector3(
        centerPos.x + (Math.random() - 0.5) * 18,
        7 + Math.random() * 7,
        centerPos.z - 12 - Math.random() * 14
      );
      const col = colors[b % colors.length];
      this.spawnBurst(origin, col, 22, 14);
    }
  }

  spawnShockwave(pos, colorHex = 0x4dfcff) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.14, 10, 28), mat);
    mesh.position.copy(pos).add(new THREE.Vector3(0, 1.0, 0));
    this.scene.add(mesh);
    this.shockwaves.push({ mesh, mat, age: 0, maxAge: 0.45 });
  }

  spawnRescuedCritter(pos) {
    // Adorable bouncing little white bunny / bluebird freed from the Badnik!
    const group = new THREE.Group();
    group.position.copy(pos).add(new THREE.Vector3(0, 1.0, 0));

    const isBunny = Math.random() > 0.5;
    const bodyMat = new THREE.MeshStandardMaterial({
      color: isBunny ? 0xfff8f0 : 0x38d0ff,
      roughness: 0.4,
    });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 12), bodyMat);
    group.add(body);

    if (isBunny) {
      const earGeo = new THREE.CapsuleGeometry(0.08, 0.36, 6, 8);
      for (const s of [-0.14, 0.14]) {
        const ear = new THREE.Mesh(earGeo, bodyMat);
        ear.position.set(s, 0.48, 0);
        group.add(ear);
      }
    } else {
      const beak = new THREE.Mesh(
        new THREE.ConeGeometry(0.1, 0.25, 8),
        new THREE.MeshStandardMaterial({ color: 0xffa600 })
      );
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0, 0.42);
      group.add(beak);
    }

    this.scene.add(group);
    this.critters.push({
      mesh: group,
      vx: (Math.random() > 0.5 ? 1 : -1) * (4 + Math.random() * 3),
      vy: 8.5,
      vz: -4,
      life: 2.0,
    });
  }

  update(dt, speed, distance, sonicPos, isSuper, difficulty = 0) {
    const moveZ = speed * dt;
    const t = performance.now() * 0.004;

    // Scroll glowing boost chevrons forward!
    this.boostTex.offset.y -= dt * 3.4;

    // Advance spawn cursor & generate ahead
    this.spawnZ += moveZ;
    while (this.spawnZ > -180) {
      this.spawnPattern(difficulty);
    }

    // Update all track entities
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.mesh.position.z += moveZ;

      if (it.type === 'diamond' && !it.collected) {
        it.mesh.rotation.y += dt * 3.6;
        it.mesh.position.y = it.baseY + Math.sin(t * 1.4 + it.phase) * 0.25;
        if (isSuper && it.mesh.position.z < 1.2 && it.mesh.position.z > -18) {
          const target = new THREE.Vector3(sonicPos.x, sonicPos.y + 1.0, sonicPos.z);
          it.mesh.position.x = THREE.MathUtils.lerp(it.mesh.position.x, target.x, Math.min(1, dt * 18));
          it.mesh.position.y = THREE.MathUtils.lerp(it.mesh.position.y, target.y, Math.min(1, dt * 18));
          it.mesh.position.z = THREE.MathUtils.lerp(it.mesh.position.z, target.z, Math.min(1, dt * 12));
        }
      } else if (it.type === 'ring' && !it.collected) {
        it.mesh.rotation.y += dt * 4.2;
        it.mesh.position.y = it.baseY + Math.sin(t + it.phase) * 0.18;

        // Super Sonic magnet pulls rings AHEAD of Sonic cleanly toward Sonic (never behind camera!)
        if (isSuper && it.mesh.position.z < 1.2 && it.mesh.position.z > -18) {
          const target = new THREE.Vector3(sonicPos.x, sonicPos.y + 1.0, sonicPos.z);
          it.mesh.position.x = THREE.MathUtils.lerp(it.mesh.position.x, target.x, Math.min(1, dt * 18));
          it.mesh.position.y = THREE.MathUtils.lerp(it.mesh.position.y, target.y, Math.min(1, dt * 18));
          it.mesh.position.z = THREE.MathUtils.lerp(it.mesh.position.z, target.z, Math.min(1, dt * 12));
        }
      } else if (it.type === 'badnik') {
        if (it.subtype === 'zombie') {
          // Silly blocky Minecraft zombie shuffle + outstretched arm bob!
          it.walkPhase += dt * 7.5;
          const swing = Math.sin(it.walkPhase) * 0.55;
          it.leftLeg.rotation.x = swing;
          it.rightLeg.rotation.x = -swing;
          it.leftArm.rotation.x = Math.sin(it.walkPhase * 0.7) * 0.14;
          it.rightArm.rotation.x = -Math.sin(it.walkPhase * 0.7) * 0.14;
          it.head.rotation.z = Math.sin(it.walkPhase * 0.5) * 0.1;
          it.mesh.position.z += dt * 4.5; // Shuffles slowly toward Sonic!
          if (it.patrol) {
            it.patrolPhase += dt * it.patrolSpeed;
            it.mesh.position.x = Math.sin(it.patrolPhase) * LANE_WIDTH;
          }
        } else if (it.subtype === 'motobug' && it.wheel) {
          it.wheel.rotation.x += dt * 10;
          if (it.patrol) {
            it.patrolPhase += dt * it.patrolSpeed;
            it.mesh.position.x = Math.sin(it.patrolPhase) * LANE_WIDTH;
          }
        } else if (it.subtype === 'buzz') {
          it.mesh.position.y = it.baseY + Math.sin(t * 2 + it.phase) * 0.35;
          const flap = Math.sin(t * 14) * 0.55;
          it.leftWing.rotation.z = flap;
          it.rightWing.rotation.z = -flap;
        }
      } else if (it.type === 'roller') {
        // Spiky roller spins rapidly & rolls slightly faster toward Sonic!
        it.mesh.rotation.x += dt * 11;
        it.mesh.position.z += dt * 8;
      } else if (it.type === 'goalArch' && it.giantRing) {
        it.giantRing.rotation.y += dt * 3.2;
      }

      // Clean up passed items
      if (it.mesh.position.z > 24 || it.collected || it.hit) {
        this.scene.remove(it.mesh);
        this.items.splice(i, 1);
      }
    }

    // Update scattered bouncy rings!
    for (let i = this.scatteredRings.length - 1; i >= 0; i--) {
      const sr = this.scatteredRings[i];
      sr.life -= dt;
      sr.pickupDelay -= dt;
      sr.vy -= 22 * dt;
      sr.mesh.position.x += sr.vx * dt;
      sr.mesh.position.y += sr.vy * dt;
      sr.mesh.position.z += sr.vz * dt + moveZ * 0.45;
      sr.mesh.rotation.y += dt * 8;

      if (sr.mesh.position.y < 0.65) {
        sr.mesh.position.y = 0.65;
        sr.vy = Math.abs(sr.vy) * 0.68;
      }
      if (sr.life < 0.9) {
        sr.mesh.visible = Math.floor(sr.life * 16) % 2 === 0;
      }
      if (sr.life <= 0) {
        this.scene.remove(sr.mesh);
        this.scatteredRings.splice(i, 1);
      }
    }

    // Update 3D particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt + moveZ * 0.3;
      p.mesh.rotation.x += dt * 8;
      p.mesh.rotation.y += dt * 10;
      p.mesh.scale.setScalar(Math.max(0.01, (p.life / p.maxLife) * 1.1));
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }

    // Update rescued little animals!
    for (let i = this.critters.length - 1; i >= 0; i--) {
      const c = this.critters[i];
      c.life -= dt;
      c.vy -= 18 * dt;
      c.mesh.position.x += c.vx * dt;
      c.mesh.position.y += c.vy * dt;
      c.mesh.position.z += c.vz * dt;
      c.mesh.rotation.y += dt * 7;
      if (c.mesh.position.y < 0.5) {
        c.mesh.position.y = 0.5;
        c.vy = 6.5;
      }
      if (c.life <= 0) {
        this.scene.remove(c.mesh);
        this.critters.splice(i, 1);
      }
    }

    // Update sonic boom shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.age += dt;
      const k = sw.age / sw.maxAge;
      sw.mesh.scale.setScalar(1 + k * 5.2);
      sw.mat.opacity = Math.max(0, (1 - k) * 0.85);
      sw.mesh.position.z += moveZ * 0.35;
      if (sw.age >= sw.maxAge) {
        this.scene.remove(sw.mesh);
        sw.mat.dispose();
        this.shockwaves.splice(i, 1);
      }
    }
  }
}
