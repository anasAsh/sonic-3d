import * as THREE from 'three';
import {
  createCheckerCliffTexture,
  createTrackTexture,
  createWaterTexture,
  createSunflowerFaceTexture,
  createBlockDirtTexture,
  createTntBlockTexture,
} from './textures.js';

export const LANE_WIDTH = 3.2;
export const TRACK_WIDTH = 13.6;
export const CHUNK_LENGTH = 44;
export const NUM_CHUNKS = 8;

export const ZONES = [
  {
    id: 'greenHill',
    stageNum: 1,
    icon: '🌴',
    nameAr: 'التلال الخضراء',
    missionType: 'rings',
    missionTarget: 300,
    minDurationSec: 240, // 4:00 minutes minimum
    missionIcon: '🟡',
    missionAr: 'اجمع 300 حلقة ذهبية',
    soundDescAr: 'موسيقى سونيك الكلاسيكية',
    baseSpeed: 42,
    skyTop: new THREE.Color(0x0066eb),
    skyHorizon: new THREE.Color(0x6adfff),
    fogColor: new THREE.Color(0x6adfff),
    sunColor: new THREE.Color(0xfff1c9),
    sunIntensity: 1.55,
    hemiSky: new THREE.Color(0x88e2ff),
    hemiGround: new THREE.Color(0x2d9c3b),
    waterColor: new THREE.Color(0x0b95db),
    starsAlpha: 0.0,
    grassColor: new THREE.Color(0x28c73e),
    cliffTint: new THREE.Color(0xffffff),
  },
  {
    id: 'sunsetBeach',
    stageNum: 2,
    icon: '🏖️',
    nameAr: 'شاطئ الغروب',
    missionType: 'badniks',
    missionTarget: 35,
    minDurationSec: 260, // 4:20 minutes minimum
    missionIcon: '🐰',
    missionAr: 'أنقذ 35 حيواناً من الروبوتات',
    soundDescAr: 'إيقاعات الشاطئ والماريمبا',
    baseSpeed: 46,
    skyTop: new THREE.Color(0x4b218c),
    skyHorizon: new THREE.Color(0xff8447),
    fogColor: new THREE.Color(0xf79862),
    sunColor: new THREE.Color(0xffbf6b),
    sunIntensity: 1.6,
    hemiSky: new THREE.Color(0xffb485),
    hemiGround: new THREE.Color(0xb86d28),
    waterColor: new THREE.Color(0x0f8fa3),
    starsAlpha: 0.0,
    grassColor: new THREE.Color(0xffcf6e),
    cliffTint: new THREE.Color(0xffd2a6),
  },
  {
    id: 'candyLand',
    stageNum: 3,
    icon: '🍭',
    nameAr: 'عالم الحلوى',
    missionType: 'springs',
    missionTarget: 30,
    minDurationSec: 280, // 4:40 minutes minimum
    missionIcon: '🎈',
    missionAr: 'اقفز على 30 نابضاً عالياً',
    soundDescAr: 'ألحان صندوق الموسيقى الحلوة',
    baseSpeed: 50,
    skyTop: new THREE.Color(0xff5fa2),
    skyHorizon: new THREE.Color(0xffd6eb),
    fogColor: new THREE.Color(0xffc9e5),
    sunColor: new THREE.Color(0xfff5d6),
    sunIntensity: 1.5,
    hemiSky: new THREE.Color(0xffd6f0),
    hemiGround: new THREE.Color(0x66e8bc),
    waterColor: new THREE.Color(0x4ce0d2),
    starsAlpha: 0.0,
    grassColor: new THREE.Color(0x52ebb8),
    cliffTint: new THREE.Color(0xffb5d8),
  },
  {
    id: 'starlight',
    stageNum: 4,
    icon: '🚀',
    nameAr: 'طريق النجوم',
    missionType: 'boosts',
    missionTarget: 30,
    minDurationSec: 300, // 5:00 minutes minimum
    missionIcon: '⚡',
    missionAr: 'انطلق بـ 30 منصة تيربو فضائية',
    soundDescAr: 'موسيقى الفضاء والليزر',
    baseSpeed: 54,
    skyTop: new THREE.Color(0x080424),
    skyHorizon: new THREE.Color(0x3d1682),
    fogColor: new THREE.Color(0x230e54),
    sunColor: new THREE.Color(0xb4d6ff),
    sunIntensity: 1.25,
    hemiSky: new THREE.Color(0x7085ff),
    hemiGround: new THREE.Color(0x2d1769),
    waterColor: new THREE.Color(0x131d5e),
    starsAlpha: 1.0,
    grassColor: new THREE.Color(0x2a1a66),
    cliffTint: new THREE.Color(0x8a75ff),
  },
  {
    id: 'blockWorld',
    stageNum: 5,
    icon: '🟩',
    nameAr: 'عالم المكعبات',
    missionType: 'diamonds',
    missionTarget: 25,
    minDurationSec: 300, // 5:00 minutes minimum
    missionIcon: '💎',
    missionAr: 'اجمع 25 جوهرة ألماس',
    soundDescAr: 'ألحان المكعبات وأجراس الألماس',
    baseSpeed: 50,
    skyTop: new THREE.Color(0x52a6ff),
    skyHorizon: new THREE.Color(0xb8e6ff),
    fogColor: new THREE.Color(0xa6deff),
    sunColor: new THREE.Color(0xfff5c7),
    sunIntensity: 1.55,
    hemiSky: new THREE.Color(0xc2ebff),
    hemiGround: new THREE.Color(0x4ea829),
    waterColor: new THREE.Color(0x2978e6),
    starsAlpha: 0.0,
    grassColor: new THREE.Color(0x55b830),
    cliffTint: new THREE.Color(0xffffff),
  },
];

export class GameWorld {
  constructor(scene) {
    this.scene = scene;
    this.currentZoneIdx = 0;
    this.targetZoneIdx = 0;
    this.zoneLerp = 1;

    // Shared procedural textures
    this.cliffTex = createCheckerCliffTexture();
    this.cliffTex.repeat.set(3, 1.4);
    this.blockDirtTex = createBlockDirtTexture();
    this.blockDirtTex.repeat.set(4, 1.6);
    this.tntTex = createTntBlockTexture();

    this.trackTextures = {
      greenHill: createTrackTexture('greenHill'),
      sunsetBeach: createTrackTexture('sunsetBeach'),
      candyLand: createTrackTexture('candyLand'),
      starlight: createTrackTexture('starlight'),
      blockWorld: createTrackTexture('blockWorld'),
    };
    this.waterTex = createWaterTexture();
    this.sunflowerFaceTex = createSunflowerFaceTexture();

    // Shared materials
    this.trackMat = new THREE.MeshStandardMaterial({
      map: this.trackTextures.greenHill,
      roughness: 0.62,
      metalness: 0.06,
    });
    this.cliffMat = new THREE.MeshStandardMaterial({
      map: this.cliffTex,
      roughness: 0.78,
      metalness: 0.04,
    });
    this.grassCapMat = new THREE.MeshStandardMaterial({
      color: 0x2cd442,
      roughness: 0.65,
      metalness: 0.04,
    });
    this.palmTrunkMat = new THREE.MeshStandardMaterial({
      color: 0xb0662a,
      roughness: 0.8,
    });
    this.palmLeafMat = new THREE.MeshStandardMaterial({
      color: 0x1fd144,
      roughness: 0.5,
      side: THREE.DoubleSide,
    });
    this.coconutMat = new THREE.MeshStandardMaterial({
      color: 0x6b3a17,
      roughness: 0.7,
    });
    this.petalMat = new THREE.MeshStandardMaterial({
      color: 0xffd21f,
      roughness: 0.35,
      emissive: 0x553300,
      emissiveIntensity: 0.15,
    });
    this.flowerFaceMat = new THREE.MeshStandardMaterial({
      map: this.sunflowerFaceTex,
      roughness: 0.45,
    });
    this.cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      emissive: 0xdff6ff,
      emissiveIntensity: 0.22,
    });
    this.stageProps = { greenHill: [], sunsetBeach: [], candyLand: [], starlight: [], blockWorld: [] };

    this._buildSkyAndLighting();
    this._buildOcean();
    this._buildTrackChunks();
    this._buildClouds();
    this._buildSpeedLines();

    this.swayObjects = [];
    this._collectSwayObjects();
    this._updateStagePropsVisibility('greenHill');
  }

  _buildSkyAndLighting() {
    const z0 = ZONES[0];
    this.scene.fog = new THREE.FogExp2(z0.fogColor.getHex(), 0.0021);

    // Custom Gradient + Glowing Sun + Crisp Round Starfield Sky Dome
    const skyGeo = new THREE.SphereGeometry(320, 32, 24);
    this.skyUniforms = {
      uTopColor: { value: z0.skyTop.clone() },
      uHorizonColor: { value: z0.skyHorizon.clone() },
      uSunDir: { value: new THREE.Vector3(-0.32, 0.36, -0.88).normalize() },
      uSunColor: { value: new THREE.Color(0xffe9a0) },
      uStarsAlpha: { value: 0.0 },
      uTime: { value: 0.0 },
    };

    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: this.skyUniforms,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uStarsAlpha;
        uniform float uTime;
        varying vec3 vWorldPos;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp(dir.y * 1.4 + 0.06, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.62));

          // Warm sun halo + crisp disc
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          col += uSunColor * pow(sunDot, 16.0) * 0.28;
          col += vec3(1.0, 0.96, 0.82) * smoothstep(0.995, 0.9988, sunDot) * 0.95;

          // Crisp round twinkling stars for starlight zone
          if (uStarsAlpha > 0.01 && dir.y > 0.06) {
            vec2 grid = vec2(atan(dir.x, dir.z), dir.y) * 65.0;
            vec2 id = floor(grid);
            vec2 f = fract(grid) - 0.5;
            float s = hash(id);
            if (s > 0.95) {
              float d = length(f);
              float star = smoothstep(0.18, 0.02, d);
              float twinkle = 0.65 + 0.35 * sin(uTime * 4.0 + s * 100.0);
              col += vec3(0.95, 0.97, 1.0) * star * twinkle * uStarsAlpha * smoothstep(0.06, 0.25, dir.y);
            }
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyMesh = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyMesh);

    // Crisp, vivid Nintendo/Pixar 3-point lighting
    this.hemiLight = new THREE.HemisphereLight(z0.hemiSky.getHex(), z0.hemiGround.getHex(), 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(z0.sunColor.getHex(), z0.sunIntensity);
    this.sunLight.position.set(-22, 34, -18);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 110;
    const d = 28;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Subtle cool rim light from behind to make Sonic's quills pop!
    this.rimLight = new THREE.DirectionalLight(0x7be8ff, 0.38);
    this.rimLight.position.set(14, 12, 22);
    this.scene.add(this.rimLight);
  }

  _buildOcean() {
    this.waterMat = new THREE.MeshStandardMaterial({
      map: this.waterTex,
      color: 0x0ea4e8,
      roughness: 0.16,
      metalness: 0.35,
      emissive: 0x04355a,
      emissiveIntensity: 0.22,
    });
    const waterGeo = new THREE.PlaneGeometry(520, 520);
    this.ocean = new THREE.Mesh(waterGeo, this.waterMat);
    this.ocean.rotation.x = -Math.PI / 2;
    this.ocean.position.set(0, -4.6, -90);
    this.scene.add(this.ocean);
  }

  _buildPalmTree(scale = 1) {
    const group = new THREE.Group();
    const segs = 6;
    let curY = 0;
    let curX = 0;
    const leanDir = Math.random() > 0.5 ? 1 : -1;

    for (let i = 0; i < segs; i++) {
      const rBot = (0.36 - i * 0.03) * scale;
      const rTop = (0.32 - i * 0.03) * scale;
      const h = 1.15 * scale;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 8), this.palmTrunkMat);
      seg.position.set(curX, curY + h * 0.5, 0);
      seg.rotation.z = leanDir * (0.04 * i);
      seg.castShadow = true;
      group.add(seg);
      curY += h * 0.92;
      curX -= leanDir * (0.14 * i * scale * 0.5);
    }

    const crown = new THREE.Group();
    crown.position.set(curX, curY, 0);
    crown.userData.swayPhase = Math.random() * Math.PI * 2;
    group.add(crown);

    // 7 lush drooping palm fronds
    const frondGeo = new THREE.ConeGeometry(0.55 * scale, 3.1 * scale, 5);
    frondGeo.scale(1, 1, 0.16);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const frondPivot = new THREE.Group();
      frondPivot.rotation.y = a;

      const frond = new THREE.Mesh(frondGeo, this.palmLeafMat);
      frond.position.set(0, 0.2 * scale, 1.35 * scale);
      frond.rotation.x = Math.PI * 0.58;
      frond.castShadow = true;
      frondPivot.add(frond);
      crown.add(frondPivot);
    }

    // Coconuts cluster
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const nut = new THREE.Mesh(new THREE.SphereGeometry(0.24 * scale, 10, 8), this.coconutMat);
      nut.position.set(Math.cos(a) * 0.25 * scale, -0.25 * scale, Math.sin(a) * 0.25 * scale);
      crown.add(nut);
    }

    return group;
  }

  _buildSunflower(scale = 1) {
    const group = new THREE.Group();
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14 * scale, 0.18 * scale, 2.8 * scale, 8),
      this.palmLeafMat
    );
    stem.position.y = 1.4 * scale;
    stem.castShadow = true;
    group.add(stem);

    const head = new THREE.Group();
    head.position.set(0, 2.9 * scale, 0);
    head.userData.spinFlower = true;
    group.add(head);

    // Smiling center face (faces towards +Z so player sees the cute smile!)
    const face = new THREE.Mesh(
      new THREE.CylinderGeometry(0.72 * scale, 0.72 * scale, 0.28 * scale, 18),
      this.flowerFaceMat
    );
    face.rotation.x = Math.PI / 2;
    face.rotation.y = Math.PI / 2;
    head.add(face);

    // Golden petals ring
    const petalGeo = new THREE.SphereGeometry(0.32 * scale, 10, 8);
    petalGeo.scale(0.65, 1.4, 0.35);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const p = new THREE.Mesh(petalGeo, this.petalMat);
      p.position.set(Math.cos(a) * 0.92 * scale, Math.sin(a) * 0.92 * scale, -0.05 * scale);
      p.rotation.z = a - Math.PI / 2;
      head.add(p);
    }

    return group;
  }

  _buildLoopArch() {
    // Iconic towering Green Hill checkered arch / half-loop over the track!
    const archGroup = new THREE.Group();
    const radius = 10.6;
    const archGeo = new THREE.TorusGeometry(radius, 1.45, 12, 28, Math.PI);
    const archMesh = new THREE.Mesh(archGeo, this.cliffMat);
    archMesh.position.y = 0.6;
    archMesh.castShadow = true;
    archMesh.receiveShadow = true;
    archGroup.add(archMesh);

    // Bright lush grass crown along the top outer edge of the arch!
    const grassCrownGeo = new THREE.TorusGeometry(radius + 1.15, 0.62, 10, 28, Math.PI * 0.88);
    const grassCrown = new THREE.Mesh(grassCrownGeo, this.grassCapMat);
    grassCrown.position.y = 0.6;
    grassCrown.rotation.z = Math.PI * 0.06;
    archGroup.add(grassCrown);

    // Glowing decorative gold stars along the underside of the arch!
    const starGeo = new THREE.OctahedronGeometry(0.45, 0);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xffe44d });
    for (let i = 1; i <= 5; i++) {
      const a = (i / 6) * Math.PI;
      const star = new THREE.Mesh(starGeo, starMat);
      star.position.set(Math.cos(a) * (radius - 1.55), 0.6 + Math.sin(a) * (radius - 1.55), 0);
      archGroup.add(star);
    }

    return archGroup;
  }

  _buildCheckeredHill(radius, height) {
    const group = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.72, radius, height, 10),
      this.cliffMat
    );
    body.position.y = height * 0.5;
    group.add(body);

    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.78, radius * 0.8, 1.4, 10),
      this.grassCapMat
    );
    cap.position.y = height + 0.4;
    group.add(cap);

    // Add a little palm tree on top of big islands!
    if (radius > 6) {
      const miniPalm = this._buildPalmTree(0.85);
      miniPalm.position.set(0, height + 1.0, 0);
      group.add(miniPalm);
    }

    return group;
  }

  _buildBeachUmbrella(colorHex) {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 4.4, 8),
      new THREE.MeshStandardMaterial({ color: 0xfff4d6, roughness: 0.5 })
    );
    pole.position.y = 2.2;
    g.add(pole);

    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(2.5, 1.2, 8),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.45 })
    );
    canopy.position.y = 4.3;
    canopy.castShadow = true;
    g.add(canopy);

    // Colorful beach ball sitting beside the umbrella!
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.65, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0x00e5ff, roughness: 0.25 })
    );
    ball.position.set(1.1, 0.65, 0.9);
    g.add(ball);
    return g;
  }

  _buildGiantLollipop(colorHex) {
    const g = new THREE.Group();
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 4.6, 10),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })
    );
    stick.position.y = 2.3;
    g.add(stick);

    const candyMat = new THREE.MeshPhysicalMaterial({
      color: colorHex,
      roughness: 0.15,
      clearcoat: 0.9,
      emissive: colorHex,
      emissiveIntensity: 0.12,
    });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.42, 22), candyMat);
    disc.rotation.x = Math.PI / 2;
    disc.position.y = 5.0;
    disc.castShadow = true;
    g.add(disc);

    const swirl = new THREE.Mesh(
      new THREE.TorusGeometry(0.85, 0.16, 10, 20),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 })
    );
    swirl.position.set(0, 5.0, 0.2);
    g.add(swirl);
    g.userData.spinFlower = true;
    return g;
  }

  _buildSpaceCrystalPlanet(colorHex) {
    const g = new THREE.Group();
    const crystalMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.18,
      metalness: 0.4,
      emissive: colorHex,
      emissiveIntensity: 0.65,
    });
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.35, 0), crystalMat);
    crystal.scale.set(0.85, 2.2, 0.85);
    crystal.position.y = 2.6;
    g.add(crystal);

    // Floating mini ringed planet overhead!
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(1.1, 16, 14),
      new THREE.MeshStandardMaterial({
        color: 0xff66e0,
        emissive: 0x661188,
        emissiveIntensity: 0.45,
        roughness: 0.3,
      })
    );
    planet.position.set(0, 7.2, 0);
    g.add(planet);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.85, 0.16, 10, 24),
      new THREE.MeshBasicMaterial({ color: 0x4dfcff })
    );
    ring.position.set(0, 7.2, 0);
    ring.rotation.x = 1.2;
    ring.rotation.y = 0.4;
    g.add(ring);
    return g;
  }

  _buildVoxelTreeAndBlocks(variant) {
    // Authentic blocky Minecraft-style oak tree + TNT & glowing Diamond Ore blocks!
    const g = new THREE.Group();

    const barkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.85 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x3ba824, roughness: 0.78 });
    const tntMat = new THREE.MeshStandardMaterial({ map: this.tntTex, roughness: 0.55 });
    const diamondBlockMat = new THREE.MeshStandardMaterial({
      color: 0x26f0ff,
      roughness: 0.2,
      metalness: 0.35,
      emissive: 0x0088aa,
      emissiveIntensity: 0.45,
    });
    const goldBlockMat = new THREE.MeshStandardMaterial({
      color: 0xffd52b,
      roughness: 0.25,
      metalness: 0.65,
    });

    // Square voxel oak trunk
    const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.4, 1.1), barkMat);
    trunk.position.y = 2.2;
    trunk.castShadow = true;
    g.add(trunk);

    // Chunky tiered cubic voxel canopy
    const tier1 = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.5, 3.5), leafMat);
    tier1.position.y = 4.5;
    tier1.castShadow = true;
    g.add(tier1);

    const tier2 = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.2, 2.3), leafMat);
    tier2.position.y = 5.7;
    tier2.castShadow = true;
    g.add(tier2);

    // Decorative cube stack beside the tree (TNT + Diamond/Gold Ore block!)
    const block1 = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.35, 1.35), tntMat);
    block1.position.set(1.5, 0.68, 1.2);
    block1.castShadow = true;
    g.add(block1);

    const block2 = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 1.35, 1.35),
      variant % 2 === 0 ? diamondBlockMat : goldBlockMat
    );
    block2.position.set(1.5, 2.03, 1.2);
    block2.castShadow = true;
    g.add(block2);

    return g;
  }

  _buildTrackChunks() {
    this.chunks = [];

    const roadGeo = new THREE.BoxGeometry(TRACK_WIDTH, 1.0, CHUNK_LENGTH);
    const cliffBaseGeo = new THREE.BoxGeometry(TRACK_WIDTH + 0.8, 5.2, CHUNK_LENGTH);
    const sideGrassGeo = new THREE.BoxGeometry(5.5, 1.4, CHUNK_LENGTH);

    const candyColors = [0xff3b7f, 0x00e5ff, 0xffe033, 0xa55bff];
    const beachColors = [0xff4b6e, 0xffae00, 0x00d9ff];
    const spaceColors = [0x00f6ff, 0xff4dff, 0x7b5cff];

    for (let i = 0; i < NUM_CHUNKS; i++) {
      const chunk = new THREE.Group();
      chunk.position.z = 22 - i * CHUNK_LENGTH;

      // Main road surface
      const road = new THREE.Mesh(roadGeo, this.trackMat);
      road.position.y = -0.5;
      road.receiveShadow = true;
      chunk.add(road);

      // Iconic checkered cliff embankment beneath road
      const base = new THREE.Mesh(cliffBaseGeo, this.cliffMat);
      base.position.y = -3.6;
      chunk.add(base);

      // Stage-specific prop sub-groups on every chunk!
      const ghGroup = new THREE.Group();
      const sbGroup = new THREE.Group();
      const clGroup = new THREE.Group();
      const slGroup = new THREE.Group();
      const bwGroup = new THREE.Group();
      chunk.add(ghGroup, sbGroup, clGroup, slGroup, bwGroup);
      this.stageProps.greenHill.push(ghGroup);
      this.stageProps.sunsetBeach.push(sbGroup);
      this.stageProps.candyLand.push(clGroup);
      this.stageProps.starlight.push(slGroup);
      this.stageProps.blockWorld.push(bwGroup);

      // Lush grassy side shelves flanking the road
      for (const side of [-1, 1]) {
        const shelf = new THREE.Mesh(sideGrassGeo, this.grassCapMat);
        shelf.position.set(side * (TRACK_WIDTH * 0.5 + 2.5), -0.9, 0);
        shelf.receiveShadow = true;
        chunk.add(shelf);

        const shelfCliff = new THREE.Mesh(
          new THREE.BoxGeometry(5.3, 4.2, CHUNK_LENGTH),
          this.cliffMat
        );
        shelfCliff.position.set(side * (TRACK_WIDTH * 0.5 + 2.5), -3.5, 0);
        chunk.add(shelfCliff);

        const sideX = side * (TRACK_WIDTH * 0.5 + 2.4);

        // 1) GREEN HILL PROPS: lush palm trees + smiling sunflowers!
        const p1 = this._buildPalmTree(0.95 + Math.random() * 0.3);
        p1.position.set(sideX, -0.25, -CHUNK_LENGTH * 0.25);
        ghGroup.add(p1);
        const sf = this._buildSunflower(0.9);
        sf.position.set(side * (TRACK_WIDTH * 0.5 + 1.65), -0.2, CHUNK_LENGTH * 0.15);
        sf.rotation.y = -side * 0.32;
        ghGroup.add(sf);

        // 2) SUNSET BEACH PROPS: tropical palms + colorful beach umbrellas & beach balls!
        const bp = this._buildPalmTree(1.0);
        bp.position.set(sideX, -0.25, -CHUNK_LENGTH * 0.28);
        sbGroup.add(bp);
        const umb = this._buildBeachUmbrella(beachColors[(i + (side > 0 ? 1 : 0)) % beachColors.length]);
        umb.position.set(side * (TRACK_WIDTH * 0.5 + 2.1), -0.2, CHUNK_LENGTH * 0.2);
        sbGroup.add(umb);

        // 3) CANDY LAND PROPS: giant glossy rainbow lollipops!
        const lolli1 = this._buildGiantLollipop(candyColors[(i * 2 + (side > 0 ? 1 : 0)) % candyColors.length]);
        lolli1.position.set(sideX, -0.2, -CHUNK_LENGTH * 0.24);
        clGroup.add(lolli1);
        const lolli2 = this._buildGiantLollipop(candyColors[(i * 2 + 2 + (side > 0 ? 1 : 0)) % candyColors.length]);
        lolli2.position.set(sideX, -0.2, CHUNK_LENGTH * 0.24);
        clGroup.add(lolli2);

        // 4) STARLIGHT SPACE PROPS: glowing neon crystal spires & floating ringed planets!
        const sp = this._buildSpaceCrystalPlanet(spaceColors[(i + (side > 0 ? 1 : 0)) % spaceColors.length]);
        sp.position.set(sideX, -0.2, 0);
        slGroup.add(sp);

        // 5) BLOCK WORLD PROPS: Minecraft-style voxel oak trees, TNT & glowing Diamond blocks!
        const vx1 = this._buildVoxelTreeAndBlocks(i + (side > 0 ? 1 : 0));
        vx1.position.set(sideX, -0.2, -CHUNK_LENGTH * 0.24);
        if (side > 0) vx1.scale.x = -1;
        bwGroup.add(vx1);
        const vx2 = this._buildVoxelTreeAndBlocks(i + 1 + (side > 0 ? 1 : 0));
        vx2.position.set(sideX, -0.2, CHUNK_LENGTH * 0.24);
        if (side > 0) vx2.scale.x = -1;
        bwGroup.add(vx2);

        // Distant scenic checkered hills rising out of the sparkling ocean!
        const hill = this._buildCheckeredHill(5.5 + (i % 3) * 2.5, 8 + ((i * 3) % 10));
        hill.position.set(side * (24 + (i % 3) * 10), -5.0, (side * 8));
        chunk.add(hill);
      }

      // Every 3rd chunk gets a dramatic towering Loop Arch!
      if (i % 3 === 1) {
        const arch = this._buildLoopArch();
        arch.position.set(0, 0, 0);
        chunk.add(arch);
      }

      this.scene.add(chunk);
      this.chunks.push(chunk);
    }
  }

  setRunnerVisible(visible) {
    for (const chunk of this.chunks) chunk.visible = visible;
    for (const c of this.clouds) c.visible = visible;
    this.speedLinesGroup.visible = visible;
  }

  _updateStagePropsVisibility(stageId) {
    for (const [id, groups] of Object.entries(this.stageProps)) {
      const vis = id === stageId;
      for (const g of groups) g.visible = vis;
    }
  }

  _buildClouds() {
    this.clouds = [];
    const puffGeo = new THREE.SphereGeometry(1, 14, 12);

    for (let i = 0; i < 16; i++) {
      const cloud = new THREE.Group();
      const puffs = 3 + (i % 3);
      for (let j = 0; j < puffs; j++) {
        const m = new THREE.Mesh(puffGeo, this.cloudMat);
        const s = (j === 1 ? 3.2 : 2.1) + Math.random() * 0.9;
        m.scale.set(s * 1.35, s * 0.78, s * 0.95);
        m.position.set((j - (puffs - 1) * 0.5) * 3.1, (j === 1 ? 0.8 : 0), (Math.random() - 0.5) * 1.4);
        cloud.add(m);
      }
      const side = i % 2 === 0 ? -1 : 1;
      cloud.position.set(
        side * (16 + Math.random() * 52),
        18 + Math.random() * 20,
        20 - Math.random() * 240
      );
      this.scene.add(cloud);
      this.clouds.push(cloud);
    }
  }

  _buildSpeedLines() {
    this.speedLinesGroup = new THREE.Group();
    this.speedLines = [];
    const lineGeo = new THREE.CylinderGeometry(0.03, 0.03, 9.5, 6);
    lineGeo.rotateX(Math.PI / 2);

    for (let i = 0; i < 36; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0x66ffff : 0xffffff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const line = new THREE.Mesh(lineGeo, mat);
      const angle = Math.random() * Math.PI * 2;
      const radius = 5.5 + Math.random() * 7.5;
      line.position.set(Math.cos(angle) * radius, 2.5 + Math.sin(angle) * radius * 0.55, -Math.random() * 80);
      this.speedLinesGroup.add(line);
      this.speedLines.push({ mesh: line, mat, speedMul: 1.6 + Math.random() * 1.1 });
    }
    this.scene.add(this.speedLinesGroup);
  }

  _collectSwayObjects() {
    for (const chunk of this.chunks) {
      chunk.traverse((obj) => {
        if (obj.userData.swayPhase !== undefined || obj.userData.spinFlower) {
          this.swayObjects.push(obj);
        }
      });
    }
  }

  setZone(zoneIndex) {
    const idx = zoneIndex % ZONES.length;
    if (idx === this.targetZoneIdx) return;
    this.currentZoneIdx = this.targetZoneIdx;
    this.targetZoneIdx = idx;
    this.zoneLerp = 0;

    // Immediately swap road texture, cliff texture, and 3D stage props to the new colorful zone!
    const z = ZONES[idx];
    this.trackMat.map = this.trackTextures[z.id];
    this.trackMat.needsUpdate = true;
    this.cliffMat.map = z.id === 'blockWorld' ? this.blockDirtTex : this.cliffTex;
    this.cliffMat.needsUpdate = true;
    this._updateStagePropsVisibility(z.id);
  }

  applyZoneImmediate(zoneIndex) {
    const idx = zoneIndex % ZONES.length;
    this.currentZoneIdx = idx;
    this.targetZoneIdx = idx;
    this.zoneLerp = 1;
    const z = ZONES[idx];
    this.trackMat.map = this.trackTextures[z.id];
    this.trackMat.needsUpdate = true;
    this.cliffMat.map = z.id === 'blockWorld' ? this.blockDirtTex : this.cliffTex;
    this.cliffMat.needsUpdate = true;
    this._updateStagePropsVisibility(z.id);
    this.skyUniforms.uTopColor.value.copy(z.skyTop);
    this.skyUniforms.uHorizonColor.value.copy(z.skyHorizon);
    this.skyUniforms.uStarsAlpha.value = z.starsAlpha;
    this.scene.fog.color.copy(z.fogColor);
    this.hemiLight.color.copy(z.hemiSky);
    this.hemiLight.groundColor.copy(z.hemiGround);
    this.sunLight.color.copy(z.sunColor);
    this.sunLight.intensity = z.sunIntensity;
    this.waterMat.color.copy(z.waterColor);
    this.grassCapMat.color.copy(z.grassColor);
    this.cliffMat.color.copy(z.cliffTint);
  }

  resetZone() {
    this.applyZoneImmediate(0);
  }

  update(dt, speed, sonicX, isSuper, isBoosting) {
    const moveZ = speed * dt;
    const t = performance.now() * 0.001;
    this.skyUniforms.uTime.value = t;

    // Smooth zone color morphing!
    if (this.zoneLerp < 1) {
      this.zoneLerp = Math.min(1, this.zoneLerp + dt * 0.75);
      const a = ZONES[this.currentZoneIdx];
      const b = ZONES[this.targetZoneIdx];
      const k = this.zoneLerp;
      this.skyUniforms.uTopColor.value.copy(a.skyTop).lerp(b.skyTop, k);
      this.skyUniforms.uHorizonColor.value.copy(a.skyHorizon).lerp(b.skyHorizon, k);
      this.skyUniforms.uStarsAlpha.value = THREE.MathUtils.lerp(a.starsAlpha, b.starsAlpha, k);
      this.scene.fog.color.copy(a.fogColor).lerp(b.fogColor, k);
      this.hemiLight.color.copy(a.hemiSky).lerp(b.hemiSky, k);
      this.hemiLight.groundColor.copy(a.hemiGround).lerp(b.hemiGround, k);
      this.sunLight.color.copy(a.sunColor).lerp(b.sunColor, k);
      this.sunLight.intensity = THREE.MathUtils.lerp(a.sunIntensity, b.sunIntensity, k);
      this.waterMat.color.copy(a.waterColor).lerp(b.waterColor, k);
      this.grassCapMat.color.copy(a.grassColor).lerp(b.grassColor, k);
      this.cliffMat.color.copy(a.cliffTint).lerp(b.cliffTint, k);
    }

    // Recycle infinite track chunks seamlessly
    const totalLength = CHUNK_LENGTH * NUM_CHUNKS;
    for (const chunk of this.chunks) {
      chunk.position.z += moveZ;
      if (chunk.position.z > 48) {
        chunk.position.z -= totalLength;
      }
    }

    // Animate ocean wave sparkles
    this.waterTex.offset.y -= dt * (0.22 + speed * 0.015);
    this.waterTex.offset.x = Math.sin(t * 0.4) * 0.12;

    // Drift fluffy clouds slowly
    for (const c of this.clouds) {
      c.position.z += moveZ * 0.25 + dt * 1.5;
      if (c.position.z > 45) {
        c.position.z -= 260;
      }
    }

    // Gentle sway of palm fronds and playful sunflower wiggle
    for (const obj of this.swayObjects) {
      if (obj.userData.swayPhase !== undefined) {
        obj.rotation.z = Math.sin(t * 2.1 + obj.userData.swayPhase) * 0.06;
      } else if (obj.userData.spinFlower) {
        obj.rotation.z = Math.sin(t * 2.6) * 0.18;
      }
    }

    // 3D supersonic speed lines intensity!
    const speedIntensity = THREE.MathUtils.clamp((speed - 34) / 36, 0, 1);
    const targetOpacity = (isBoosting || isSuper) ? 0.72 : speedIntensity * 0.48;
    const lineColor = isSuper ? 0xffe44d : isBoosting ? 0x4dfcff : 0xffffff;

    this.speedLinesGroup.position.x = sonicX * 0.4;
    for (const sl of this.speedLines) {
      sl.mat.opacity = THREE.MathUtils.lerp(sl.mat.opacity, targetOpacity, dt * 8);
      sl.mat.color.setHex(lineColor);
      if (sl.mat.opacity > 0.02) {
        sl.mesh.position.z += Math.max(speed, 28) * dt * sl.speedMul;
        if (sl.mesh.position.z > 14) {
          sl.mesh.position.z = -75 - Math.random() * 25;
        }
      }
    }
  }
}
