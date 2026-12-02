import * as THREE from 'three';
import {
  createBlockDirtTexture,
  createTntBlockTexture,
  createZombieFaceTexture,
} from './textures.js';
import { createSonicFriends } from './sonicFriends.js';

function createVoxelGrassTopTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const s = 16;
  const shades = ['#4ea829', '#5bc232', '#459624', '#66cf3c'];
  for (let y = 0; y < 256; y += s) {
    for (let x = 0; x < 256; x += s) {
      ctx.fillStyle = shades[((x * 7 + y * 13) >> 4) & 3];
      ctx.fillRect(x, y, s, s);
      // Subtle pixel block grid lines
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      ctx.fillRect(x, y, s, 1);
      ctx.fillRect(x, y, 1, s);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.magFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createVoxelStoneTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const s = 16;
  const shades = ['#8c929c', '#7c828c', '#9aa0aa', '#6f7580'];
  for (let y = 0; y < 128; y += s) {
    for (let x = 0; x < 128; x += s) {
      ctx.fillStyle = shades[((x * 5 + y * 11) >> 4) & 3];
      ctx.fillRect(x, y, s, s);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createVoxelWoodTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const planks = ['#c48f52', '#b37e42', '#d19d60', '#a67238'];
  for (let y = 0; y < 128; y += 32) {
    ctx.fillStyle = planks[(y / 32) & 3];
    ctx.fillRect(0, y, 128, 32);
    ctx.fillStyle = 'rgba(60, 32, 10, 0.25)';
    ctx.fillRect(0, y, 128, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const BLOCK_PALETTE = [
  { id: 'grass', nameAr: 'عشب', icon: '🟩', color: 0x55c431 },
  { id: 'wood', nameAr: 'خشب', icon: '🪵', color: 0xc48f52 },
  { id: 'stone', nameAr: 'حجر', icon: '🧱', color: 0x8e939b },
  { id: 'diamond', nameAr: 'ألماس', icon: '💎', color: 0x26f5ff },
  { id: 'gold', nameAr: 'ذهب', icon: '🟨', color: 0xffd52b },
  { id: 'tnt', nameAr: 'TNT', icon: '🧨', color: 0xe63939 },
];

const VOXEL_SIZE = 2.0;

export class MinecraftFreeWorld {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.visible = false;
    this.scene.add(this.root);

    this.platforms = []; // { minX, maxX, minZ, maxZ, topY, mesh?, destructible?, blockType?, gx?, gy?, gz? }
    this.destructibles = []; // All breakable blocks (village blocks + player-placed blocks!)
    this.playerBlocks = [];  // Player-placed blocks (cleared on full world reset)
    this.springs = [];
    this.collectibles = []; // rings & cyan diamonds
    this.zombies = [];
    this.friends = [];
    this.particles = [];
    this.worldRadius = 62;
    this.selectedBlockIdx = 0;

    this._buildMaterials();
    this._buildTerrainAndVillage();
    this._buildPlacementCursor();
    this._buildFriends();
    this._buildCollectiblesAndSprings();
    this._buildWanderingZombies();
  }

  _buildMaterials() {
    this.grassTopTex = createVoxelGrassTopTexture();
    this.dirtSideTex = createBlockDirtTexture();
    this.dirtSideTex.repeat.set(24, 2);
    this.stoneTex = createVoxelStoneTexture();
    this.woodTex = createVoxelWoodTexture();
    this.tntTex = createTntBlockTexture();
    this.zombieFaceTex = createZombieFaceTexture();

    this.grassGroundMat = new THREE.MeshStandardMaterial({ map: this.grassTopTex, roughness: 0.8 });
    this.grassBlockSideTex = createBlockDirtTexture();
    this.grassBlockMat = [
      new THREE.MeshStandardMaterial({ map: this.grassBlockSideTex, roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ map: this.grassBlockSideTex, roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: 0x55c431, roughness: 0.78 }),
      new THREE.MeshStandardMaterial({ color: 0x7a502d, roughness: 0.85 }),
      new THREE.MeshStandardMaterial({ map: this.grassBlockSideTex, roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ map: this.grassBlockSideTex, roughness: 0.8 }),
    ];
    this.dirtCliffMat = new THREE.MeshStandardMaterial({ map: this.dirtSideTex, roughness: 0.85 });
    this.stoneMat = new THREE.MeshStandardMaterial({ map: this.stoneTex, roughness: 0.8 });
    this.woodMat = new THREE.MeshStandardMaterial({ map: this.woodTex, roughness: 0.72 });
    this.barkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.85 });
    this.leafMat = new THREE.MeshStandardMaterial({ color: 0x3eb526, roughness: 0.75 });
    this.tntMat = new THREE.MeshStandardMaterial({ map: this.tntTex, roughness: 0.55 });
    this.diamondBlockMat = new THREE.MeshStandardMaterial({
      color: 0x26f5ff,
      roughness: 0.18,
      metalness: 0.35,
      emissive: 0x0088aa,
      emissiveIntensity: 0.45,
    });
    this.emeraldMat = new THREE.MeshPhysicalMaterial({
      color: 0x19ff6b,
      roughness: 0.1,
      metalness: 0.2,
      clearcoat: 1.0,
      emissive: 0x00aa44,
      emissiveIntensity: 0.6,
    });
    this.goldBlockMat = new THREE.MeshStandardMaterial({
      color: 0xffd52b,
      roughness: 0.22,
      metalness: 0.7,
    });
    this.ringMat = new THREE.MeshStandardMaterial({
      color: 0xffd000,
      metalness: 0.88,
      roughness: 0.16,
      emissive: 0x804d00,
      emissiveIntensity: 0.28,
    });
    this.diamondGemMat = new THREE.MeshPhysicalMaterial({
      color: 0x26f5ff,
      metalness: 0.35,
      roughness: 0.1,
      clearcoat: 1.0,
      emissive: 0x00aaff,
      emissiveIntensity: 0.65,
    });
    this.waterPondMat = new THREE.MeshStandardMaterial({
      color: 0x19b5ff,
      roughness: 0.15,
      metalness: 0.3,
      emissive: 0x064470,
      emissiveIntensity: 0.25,
    });
    this.cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      emissive: 0xe6f7ff,
      emissiveIntensity: 0.2,
    });
    this.particleGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
    this.voxelGeo = new THREE.BoxGeometry(VOXEL_SIZE, VOXEL_SIZE, VOXEL_SIZE);

    this.blockMaterials = {
      grass: this.grassBlockMat,
      wood: this.woodMat,
      stone: this.stoneMat,
      diamond: this.diamondBlockMat,
      gold: this.goldBlockMat,
      tnt: this.tntMat,
    };
  }

  _buildPlacementCursor() {
    const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(VOXEL_SIZE + 0.08, VOXEL_SIZE + 0.08, VOXEL_SIZE + 0.08));
    this.cursorMat = new THREE.LineBasicMaterial({ color: 0x4dfcff, transparent: true, opacity: 0.9 });
    this.cursorMesh = new THREE.LineSegments(edges, this.cursorMat);
    this.cursorMesh.position.set(0, VOXEL_SIZE * 0.5, -4);
    this.root.add(this.cursorMesh);
    this.targetCell = { x: 0, y: VOXEL_SIZE * 0.5, z: -4 };
    this.targetedDestructible = null;
  }

  _addBlockPlatform(x, yCenter, z, w, h, d, mat, registerTop = true, blockType = 'stone', destructible = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, yCenter, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.root.add(mesh);

    const entry = {
      mesh,
      x,
      y: yCenter,
      z,
      w,
      h,
      d,
      minX: x - w * 0.5,
      maxX: x + w * 0.5,
      minZ: z - d * 0.5,
      maxZ: z + d * 0.5,
      topY: yCenter + h * 0.5,
      blockType,
      destructible,
      alive: true,
    };
    if (registerTop) this.platforms.push(entry);
    if (destructible) this.destructibles.push(entry);
    return entry;
  }

  _buildVoxelTree(x, z, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.2 * scale, 4.6 * scale, 1.2 * scale), this.barkMat);
    trunk.position.y = 2.3 * scale;
    trunk.castShadow = true;
    g.add(trunk);

    const t1 = new THREE.Mesh(new THREE.BoxGeometry(3.8 * scale, 1.6 * scale, 3.8 * scale), this.leafMat);
    t1.position.y = 4.8 * scale;
    t1.castShadow = true;
    g.add(t1);

    const t2 = new THREE.Mesh(new THREE.BoxGeometry(2.4 * scale, 1.3 * scale, 2.4 * scale), this.leafMat);
    t2.position.y = 6.1 * scale;
    t2.castShadow = true;
    g.add(t2);
    this.root.add(g);
  }

  _buildTerrainAndVillage() {
    // Huge lush Minecraft Grass Island (136 x 136!)
    const islandSize = 136;
    const topGround = new THREE.Mesh(
      new THREE.BoxGeometry(islandSize, 1.0, islandSize),
      this.grassGroundMat
    );
    topGround.position.set(0, -0.5, 0);
    topGround.receiveShadow = true;
    this.root.add(topGround);

    const cliffBody = new THREE.Mesh(
      new THREE.BoxGeometry(islandSize + 0.5, 5.2, islandSize + 0.5),
      this.dirtCliffMat
    );
    cliffBody.position.set(0, -3.6, 0);
    this.root.add(cliffBody);

    // Cross-shaped stone village plaza paths at center
    const path1 = new THREE.Mesh(new THREE.BoxGeometry(8, 0.08, 92), this.stoneMat);
    path1.position.set(0, 0.04, 0);
    path1.receiveShadow = true;
    this.root.add(path1);

    const path2 = new THREE.Mesh(new THREE.BoxGeometry(92, 0.08, 8), this.stoneMat);
    path2.position.set(0, 0.04, 0);
    path2.receiveShadow = true;
    this.root.add(path2);

    // 1) SONIC'S MINECRAFT WOOD & DIAMOND HOUSE (North-West, climbable stairs to roof!)
    const hx = -20;
    const hz = -20;
    this._addBlockPlatform(hx, 3.0, hz, 12, 6, 10, this.woodMat, true);
    // Roof trim
    this._addBlockPlatform(hx, 6.4, hz, 13.4, 0.8, 11.4, this.diamondBlockMat, true);
    // Cute doorway frame (dark recess)
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 3.6, 0.4),
      new THREE.MeshStandardMaterial({ color: 0x3b2210 })
    );
    door.position.set(hx, 1.8, hz + 5.05);
    this.root.add(door);
    // Glowing blue windows
    for (const wx of [-3.4, 3.4]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.8, 0.3), this.diamondBlockMat);
      win.position.set(hx + wx, 3.4, hz + 5.05);
      this.root.add(win);
    }
    // Stepped voxel staircase up the side so Sonic can walk right onto the house roof!
    for (let s = 0; s < 6; s++) {
      this._addBlockPlatform(hx + 7.2, 0.55 + s * 1.05, hz + 3.5 - s * 1.4, 2.6, 1.1, 1.5, this.stoneMat, true);
    }

    // 2) KNUCKLES' MASTER EMERALD SHRINE (North-East!)
    const ex = 22;
    const ez = -22;
    this._addBlockPlatform(ex, 0.5, ez, 11, 1.0, 11, this.stoneMat, true);
    this._addBlockPlatform(ex, 1.5, ez, 7.5, 1.0, 7.5, this.goldBlockMat, true);
    this._addBlockPlatform(ex, 2.5, ez, 4.0, 1.0, 4.0, this.stoneMat, true);
    // Giant Glowing Master Emerald rotating on top!
    this.masterEmerald = new THREE.Mesh(new THREE.OctahedronGeometry(2.1, 0), this.emeraldMat);
    this.masterEmerald.scale.set(1.0, 1.35, 1.0);
    this.masterEmerald.position.set(ex, 5.4, ez);
    this.root.add(this.masterEmerald);

    // 3) SPARKLING VOXEL POND & JUMPING STONES (South-East!)
    const pond = new THREE.Mesh(new THREE.BoxGeometry(22, 0.25, 18), this.waterPondMat);
    pond.position.set(22, 0.06, 22);
    this.root.add(pond);
    for (const [sx, sz] of [[15, 20], [19, 24], [24, 21], [28, 25]]) {
      this._addBlockPlatform(sx, 0.35, sz, 2.8, 0.7, 2.8, this.stoneMat, true);
    }

    // 4) FLOATING VOXEL SKY-PARKOUR BLOCKS (South-West — bounce up with springs!)
    const skyBlocks = [
      [-20, 3.0, 18, 5, 1.2, 5, this.goldBlockMat],
      [-28, 5.5, 14, 5, 1.2, 5, this.diamondBlockMat],
      [-22, 8.0, 6, 6, 1.2, 6, this.goldBlockMat],
      [-12, 5.5, 24, 5, 1.2, 5, this.tntMat],
    ];
    for (const [bx, by, bz, bw, bh, bd, mat] of skyBlocks) {
      this._addBlockPlatform(bx, by, bz, bw, bh, bd, mat, true);
    }

    // 5) TNT & DIAMOND ORE BLOCK STACKS around the village (breakable & TNT goes BOOM!)
    const stacks = [
      [-8, -10], [10, -8], [-12, 10], [10, 12], [-34, -4], [36, -6], [6, -34], [-6, 36],
    ];
    stacks.forEach(([sx, sz], idx) => {
      this._addBlockPlatform(sx, 1.0, sz, VOXEL_SIZE, VOXEL_SIZE, VOXEL_SIZE, this.tntMat, true, 'tnt', true);
      this._addBlockPlatform(
        sx,
        3.0,
        sz,
        VOXEL_SIZE,
        VOXEL_SIZE,
        VOXEL_SIZE,
        idx % 2 === 0 ? this.diamondBlockMat : this.goldBlockMat,
        true,
        idx % 2 === 0 ? 'diamond' : 'gold',
        true
      );
    });

    // 6) LUSH VOXEL OAK FOREST ringing the island!
    const treeCoords = [
      [-42, -38], [-34, -46], [-12, -44], [8, -46], [38, -42], [46, -24],
      [46, 6], [44, 34], [26, 46], [-4, 46], [-32, 42], [-46, 26],
      [-46, -10], [-36, 18], [34, -14], [-14, -34], [14, 38],
    ];
    treeCoords.forEach(([tx, tz], i) => {
      this._buildVoxelTree(tx, tz, 0.95 + (i % 3) * 0.2);
    });

    // 7) Iconic Flat Blocky Minecraft Sky Clouds!
    this.clouds = [];
    for (let i = 0; i < 12; i++) {
      const c = new THREE.Mesh(
        new THREE.BoxGeometry(10 + (i % 3) * 6, 1.6, 6 + (i % 2) * 4),
        this.cloudMat
      );
      c.position.set(
        (Math.random() - 0.5) * 140,
        24 + (i % 3) * 4,
        (Math.random() - 0.5) * 140
      );
      this.root.add(c);
      this.clouds.push(c);
    }
  }

  _buildFriends() {
    this.friends = createSonicFriends();
    const spots = [
      new THREE.Vector3(-6, 0, -10),  // Tails near plaza!
      new THREE.Vector3(14, 0, -14),  // Knuckles guarding the Master Emerald shrine!
      new THREE.Vector3(-12, 0, 8),   // Amy near the sunny garden!
      new THREE.Vector3(10, 0, 10),   // Shadow ready to race!
    ];
    this.friends.forEach((f, i) => {
      f.homePos.copy(spots[i]);
      f.root.position.copy(spots[i]);
      this.root.add(f.root);
    });
  }

  _buildCollectiblesAndSprings() {
    // Bouncy red/yellow Sonic springs to launch onto roofs & sky blocks!
    const springSpots = [
      [-15, 16],
      [-26, 18],
      [-12, -16],
      [14, -18],
      [0, -28],
      [0, 26],
    ];
    const redMat = new THREE.MeshPhysicalMaterial({ color: 0xff1e2d, roughness: 0.2, clearcoat: 0.8 });
    const yelMat = new THREE.MeshStandardMaterial({ color: 0xffe01a, roughness: 0.25 });
    for (const [sx, sz] of springSpots) {
      const g = new THREE.Group();
      g.position.set(sx, 0, sz);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.0, 0.45, 18), redMat);
      pad.position.y = 0.45;
      g.add(pad);
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), yelMat);
      star.scale.set(1, 0.3, 1);
      star.position.y = 0.72;
      g.add(star);
      this.root.add(g);
      this.springs.push({ mesh: g, cooldown: 0 });
    }

    // Golden rings arranged in fun exploration circles & trails + Glowing Diamonds on landmarks!
    const ringGeo = new THREE.TorusGeometry(0.62, 0.16, 12, 24);
    const diamondGeo = new THREE.OctahedronGeometry(0.72, 0);

    const addItem = (type, x, y, z) => {
      const mesh = new THREE.Mesh(
        type === 'diamond' ? diamondGeo : ringGeo,
        type === 'diamond' ? this.diamondGemMat : this.ringMat
      );
      if (type === 'diamond') mesh.scale.set(0.9, 1.25, 0.9);
      mesh.position.set(x, y, z);
      this.root.add(mesh);
      this.collectibles.push({ type, mesh, baseY: y, phase: (x + z) * 0.2, respawnTimer: 0 });
    };

    // Ring circle in the central plaza
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      addItem('ring', Math.cos(a) * 10, 1.2, Math.sin(a) * 10);
    }
    // Trail of rings along the 4 stone roads
    for (let d = 14; d <= 38; d += 4) {
      addItem('ring', 0, 1.2, -d);
      addItem('ring', 0, 1.2, d);
      addItem('ring', -d, 1.2, 0);
      addItem('ring', d, 1.2, 0);
    }

    // Glowing Cyan Diamonds on rooftops, sky blocks, pond stones & corners!
    const diamondSpots = [
      [-20, 8.2, -20], // On top of Sonic's Minecraft house!
      [-20, 4.8, 18],  // Sky parkour blocks
      [-28, 7.3, 14],
      [-22, 9.8, 6],
      [-12, 7.3, 24],
      [22, 4.6, -16],  // Near Master Emerald
      [24, 2.0, 21],   // Middle of voxel pond!
      [0, 1.5, -42],
      [0, 1.5, 42],
      [-40, 1.5, 0],
      [40, 1.5, 0],
    ];
    for (const [dx, dy, dz] of diamondSpots) {
      addItem('diamond', dx, dy, dz);
    }
  }

  _buildWanderingZombies() {
    // 4 playful blocky Minecraft Zombies wandering near the outer forest corners!
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x529e3d, roughness: 0.75 });
    const faceMat = new THREE.MeshStandardMaterial({ map: this.zombieFaceTex, roughness: 0.72 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0x1ba8bd, roughness: 0.7 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x3f438c, roughness: 0.78 });
    const headMats = [skinMat, skinMat, skinMat, skinMat, faceMat, skinMat];

    const homes = [
      [-32, -30],
      [34, -32],
      [34, 34],
      [-34, 32],
    ];

    for (const [hx, hz] of homes) {
      const g = new THREE.Group();
      g.position.set(hx, 0, hz);

      const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.92, 0.42), pantsMat);
      leftLeg.position.set(-0.24, 0.46, 0);
      g.add(leftLeg);
      const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.92, 0.42), pantsMat);
      rightLeg.position.set(0.24, 0.46, 0);
      g.add(rightLeg);

      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.96, 0.48), shirtMat);
      torso.position.set(0, 1.4, 0);
      torso.castShadow = true;
      g.add(torso);

      const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.98), skinMat);
      leftArm.position.set(-0.66, 1.66, 0.38);
      g.add(leftArm);
      const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.98), skinMat);
      rightArm.position.set(0.66, 1.66, 0.38);
      g.add(rightArm);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.92), headMats);
      head.position.set(0, 2.34, 0);
      head.castShadow = true;
      g.add(head);

      this.root.add(g);
      this.zombies.push({
        mesh: g,
        leftLeg,
        rightLeg,
        homeX: hx,
        homeZ: hz,
        angle: Math.random() * Math.PI * 2,
        walkPhase: Math.random() * Math.PI * 2,
        respawnTimer: 0,
      });
    }
  }

  setActive(active) {
    this.root.visible = active;
  }

  resetExploration() {
    // Restore any broken village blocks & clear player-built blocks on fresh reset
    for (const pb of this.playerBlocks) {
      if (pb.alive) {
        this.root.remove(pb.mesh);
        pb.alive = false;
      }
    }
    this.playerBlocks = [];
    this.platforms = this.platforms.filter((p) => !p.isPlayerBlock);
    this.destructibles = this.destructibles.filter((d) => !d.isPlayerBlock);
    for (const d of this.destructibles) {
      d.alive = true;
      d.mesh.visible = true;
    }

    for (const f of this.friends) {
      f.following = false;
      f.root.position.copy(f.homePos);
      f.beacon.visible = true;
      f.waveTimer = 0;
    }
    for (const c of this.collectibles) {
      c.respawnTimer = 0;
      c.mesh.visible = true;
    }
    for (const z of this.zombies) {
      z.respawnTimer = 0;
      z.mesh.visible = true;
      z.mesh.position.set(z.homeX, 0, z.homeZ);
    }
  }

  getGroundHeightAt(x, z, currentY) {
    let groundY = 0;
    for (const p of this.platforms) {
      if (!p.alive) continue;
      if (x >= p.minX - 0.45 && x <= p.maxX + 0.45 && z >= p.minZ - 0.45 && z <= p.maxZ + 0.45) {
        // Allow stepping cleanly onto low blocks (stairs!) or landing on platforms from above
        if (currentY + 1.25 >= p.topY) {
          groundY = Math.max(groundY, p.topY);
        }
      }
    }
    return groundY;
  }

  updateBuildCursor(sonicPos, sonicYaw) {
    // Forward direction (-Z is Sonic's front!)
    const fwdX = -Math.sin(sonicYaw);
    const fwdZ = -Math.cos(sonicYaw);

    const probeX = sonicPos.x + fwdX * 3.0;
    const probeZ = sonicPos.z + fwdZ * 3.0;

    // Snap cleanly to 2x2x2 Minecraft voxel grid!
    const gx = Math.round(probeX / VOXEL_SIZE) * VOXEL_SIZE;
    const gz = Math.round(probeZ / VOXEL_SIZE) * VOXEL_SIZE;
    const baseLevel = Math.max(0, Math.floor((sonicPos.y + 0.3) / VOXEL_SIZE));
    let gy = baseLevel * VOXEL_SIZE + VOXEL_SIZE * 0.5;

    // Find if a breakable block already occupies that spot (or right in front of Sonic!)
    let hitBlock = null;
    let bestDist = 4.6;
    for (const d of this.destructibles) {
      if (!d.alive) continue;
      const dist = Math.hypot(d.x - probeX, d.z - probeZ) + Math.abs(d.y - (sonicPos.y + 1.2)) * 0.5;
      if (dist < Math.max(d.w, d.d) * 0.65 + 1.6 && dist < bestDist) {
        bestDist = dist;
        hitBlock = d;
      }
    }

    this.targetedDestructible = hitBlock;

    // If a 2x2x2 block already exists right at (gx, gy, gz), stack cleanly on top of it!
    for (let step = 0; step < 6; step++) {
      const occupied = this.destructibles.some(
        (d) =>
          d.alive &&
          Math.abs(d.x - gx) < d.w * 0.48 &&
          Math.abs(d.z - gz) < d.d * 0.48 &&
          Math.abs(d.y - gy) < d.h * 0.48
      );
      if (!occupied) break;
      gy += VOXEL_SIZE;
    }

    this.targetCell = { x: gx, y: gy, z: gz };
    this.cursorMesh.position.set(gx, gy, gz);
    this.cursorMat.color.setHex(hitBlock ? 0xffae00 : 0x4dfcff);
  }

  placeBlockAtCursor(sonicPos) {
    const { x, y, z } = this.targetCell;
    // Don't trap Sonic inside the exact block he's standing in; place right below if jumping!
    if (
      Math.abs(x - sonicPos.x) < 1.1 &&
      Math.abs(z - sonicPos.z) < 1.1 &&
      Math.abs(y - (sonicPos.y + 1.0)) < 1.0
    ) {
      return null;
    }

    const spec = BLOCK_PALETTE[this.selectedBlockIdx] || BLOCK_PALETTE[0];
    const mat = this.blockMaterials[spec.id];
    const mesh = new THREE.Mesh(this.voxelGeo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.root.add(mesh);

    const entry = {
      mesh,
      x,
      y,
      z,
      w: VOXEL_SIZE,
      h: VOXEL_SIZE,
      d: VOXEL_SIZE,
      minX: x - VOXEL_SIZE * 0.5,
      maxX: x + VOXEL_SIZE * 0.5,
      minZ: z - VOXEL_SIZE * 0.5,
      maxZ: z + VOXEL_SIZE * 0.5,
      topY: y + VOXEL_SIZE * 0.5,
      blockType: spec.id,
      destructible: true,
      isPlayerBlock: true,
      alive: true,
    };
    this.platforms.push(entry);
    this.destructibles.push(entry);
    this.playerBlocks.push(entry);
    this.spawnVoxelBurst(new THREE.Vector3(x, y, z), spec.color, 8);
    return spec;
  }

  destroyBlockAtCursor() {
    const target = this.targetedDestructible;
    if (!target || !target.alive) return null;

    target.alive = false;
    target.mesh.visible = false;
    const spec = BLOCK_PALETTE.find((b) => b.id === target.blockType) || BLOCK_PALETTE[2];
    this.spawnVoxelBurst(new THREE.Vector3(target.x, target.y, target.z), spec.color, 16);

    // SPECIAL FUN: Destroying a TNT block triggers a chain-reaction BOOM!!
    if (target.blockType === 'tnt') {
      const origin = new THREE.Vector3(target.x, target.y, target.z);
      this.spawnVoxelBurst(origin, 0xff3b30, 24);
      this.spawnVoxelBurst(origin, 0xffe033, 20);
      for (const other of this.destructibles) {
        if (!other.alive) continue;
        const dist = Math.hypot(other.x - target.x, other.y - target.y, other.z - target.z);
        if (dist < 5.5) {
          other.alive = false;
          other.mesh.visible = false;
          this.spawnVoxelBurst(new THREE.Vector3(other.x, other.y, other.z), 0xffae00, 10);
        }
      }
      return { exploded: true, count: 1 };
    }

    return { exploded: false, blockType: target.blockType };
  }

  spawnVoxelBurst(pos, colorHex, count = 14) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.particleGeo, mat);
      m.position.copy(pos);
      this.root.add(m);
      this.particles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 12,
        vy: 3 + Math.random() * 8,
        vz: (Math.random() - 0.5) * 12,
        life: 0.7 + Math.random() * 0.3,
      });
    }
  }

  update(dt, sonicPos, sonicVelY, isAttacking, callbacks) {
    const t = performance.now() * 0.003;

    // Spin Master Emerald & drift blocky sky clouds
    if (this.masterEmerald) {
      this.masterEmerald.rotation.y += dt * 1.4;
      this.masterEmerald.position.y = 5.4 + Math.sin(t) * 0.35;
    }
    for (const c of this.clouds) {
      c.position.x += dt * 1.2;
      if (c.position.x > 80) c.position.x = -80;
    }

    // Update Bounce Springs
    for (const sp of this.springs) {
      if (sp.cooldown > 0) sp.cooldown -= dt;
      const dx = sonicPos.x - sp.mesh.position.x;
      const dz = sonicPos.z - sp.mesh.position.z;
      if (sp.cooldown <= 0 && Math.hypot(dx, dz) < 1.85 && sonicPos.y < 1.6) {
        sp.cooldown = 0.6;
        if (callbacks.onSpring) callbacks.onSpring();
        this.spawnVoxelBurst(sp.mesh.position.clone().add(new THREE.Vector3(0, 0.8, 0)), 0xffe033, 12);
      }
    }

    // Update Collectible Golden Rings & Glowing Cyan Diamonds
    for (const c of this.collectibles) {
      if (c.respawnTimer > 0) {
        c.respawnTimer -= dt;
        if (c.respawnTimer <= 0) c.mesh.visible = true;
        continue;
      }
      c.mesh.rotation.y += dt * 3.4;
      c.mesh.position.y = c.baseY + Math.sin(t * 1.3 + c.phase) * 0.22;

      const d = c.mesh.position.distanceTo(new THREE.Vector3(sonicPos.x, sonicPos.y + 1.0, sonicPos.z));
      if (d < 2.0) {
        c.mesh.visible = false;
        c.respawnTimer = 18; // Respawns later so kids can keep exploring!
        this.spawnVoxelBurst(c.mesh.position, c.type === 'diamond' ? 0x26f5ff : 0xffe033, 10);
        if (callbacks.onCollect) callbacks.onCollect(c.type);
      }
    }

    // Update Sonic's Friends (wave, greet, & cheerfully follow Sonic around the village!)
    let followerIdx = 0;
    for (const f of this.friends) {
      f.phase += dt * 4;
      if (f.tailRotor) f.tailRotor.rotation.z += dt * 18; // Tails' spinning twin tails!
      if (f.beacon.visible) {
        f.beacon.rotation.y += dt * 3.5;
        f.beacon.position.y = 2.75 + Math.sin(f.phase) * 0.18;
      }

      const toSonic = new THREE.Vector3().subVectors(sonicPos, f.root.position);
      const distXZ = Math.hypot(toSonic.x, toSonic.z);

      if (!f.following && distXZ < 4.5) {
        f.following = true;
        f.beacon.visible = false;
        f.waveTimer = 2.0;
        this.spawnVoxelBurst(f.root.position.clone().add(new THREE.Vector3(0, 1.8, 0)), 0xff66cc, 14);
        if (callbacks.onMeetFriend) callbacks.onMeetFriend(f);
      }

      if (f.following) {
        followerIdx++;
        const desiredDist = 2.6 + followerIdx * 1.9;
        if (distXZ > desiredDist) {
          const moveSpd = Math.min(28, (distXZ - desiredDist) * 3.2 + 8);
          const dirX = toSonic.x / distXZ;
          const dirZ = toSonic.z / distXZ;
          f.root.position.x += dirX * moveSpd * dt;
          f.root.position.z += dirZ * moveSpd * dt;

          // Face movement direction (-Z is model front)
          const targetYaw = Math.atan2(-dirX, -dirZ);
          f.root.rotation.y = targetYaw;

          // Cheerful run/fly cycle
          const runSwing = Math.sin(f.phase * 3.2) * 0.9;
          f.leftLeg.rotation.x = runSwing;
          f.rightLeg.rotation.x = -runSwing;
          f.leftArm.rotation.x = -runSwing * 0.8;
          f.rightArm.rotation.x = runSwing * 0.8;
          const hover = f.style === 'tails' ? 0.45 + Math.sin(f.phase * 2) * 0.18 : Math.abs(Math.sin(f.phase * 3.2)) * 0.16;
          const gy = this.getGroundHeightAt(f.root.position.x, f.root.position.z, f.root.position.y);
          f.root.position.y = THREE.MathUtils.lerp(f.root.position.y, gy + hover, Math.min(1, dt * 10));
        } else {
          // Idle bounce facing Sonic
          f.root.rotation.y = Math.atan2(-toSonic.x, -toSonic.z);
          f.leftLeg.rotation.x = 0;
          f.rightLeg.rotation.x = 0;
          f.leftArm.rotation.x = 0;
          f.rightArm.rotation.x = Math.sin(f.phase * 2.5) * 0.35 - 0.5;
          const gy = this.getGroundHeightAt(f.root.position.x, f.root.position.z, f.root.position.y);
          const hover = f.style === 'tails' ? 0.35 + Math.sin(f.phase * 1.6) * 0.15 : 0;
          f.root.position.y = THREE.MathUtils.lerp(f.root.position.y, gy + hover, Math.min(1, dt * 8));
        }
      } else {
        // Idle waiting & waving at Sonic
        f.root.rotation.y = Math.atan2(-toSonic.x, -toSonic.z);
        f.rightArm.rotation.z = -0.35 - Math.abs(Math.sin(f.phase * 1.8)) * 0.7;
        f.bodyGroup.position.y = (f.style === 'tails' ? 0.3 : 0) + Math.abs(Math.sin(f.phase)) * 0.1;
      }
    }

    // Update Wandering Playful Minecraft Zombies
    for (const z of this.zombies) {
      if (z.respawnTimer > 0) {
        z.respawnTimer -= dt;
        if (z.respawnTimer <= 0) {
          z.mesh.visible = true;
          z.mesh.position.set(z.homeX, 0, z.homeZ);
        }
        continue;
      }
      z.angle += dt * 0.45;
      z.walkPhase += dt * 6;
      const tx = z.homeX + Math.cos(z.angle) * 6;
      const tz = z.homeZ + Math.sin(z.angle) * 6;
      const dx = tx - z.mesh.position.x;
      const dz = tz - z.mesh.position.z;
      z.mesh.position.x += dx * dt * 0.8;
      z.mesh.position.z += dz * dt * 0.8;
      z.mesh.rotation.y = Math.atan2(dx, dz);
      z.leftLeg.rotation.x = Math.sin(z.walkPhase) * 0.5;
      z.rightLeg.rotation.x = -Math.sin(z.walkPhase) * 0.5;

      const dist = Math.hypot(sonicPos.x - z.mesh.position.x, sonicPos.z - z.mesh.position.z);
      if (dist < 1.9 && sonicPos.y < 2.6) {
        if (isAttacking || sonicVelY < -1) {
          z.mesh.visible = false;
          z.respawnTimer = 14;
          this.spawnVoxelBurst(z.mesh.position.clone().add(new THREE.Vector3(0, 1.3, 0)), 0x52cc3d, 16);
          if (callbacks.onSmashZombie) callbacks.onSmashZombie();
        }
      }
    }

    // Update Voxel Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vy -= 22 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 6;
      p.mesh.rotation.y += dt * 8;
      p.mesh.scale.setScalar(Math.max(0.01, p.life));
      if (p.life <= 0) {
        this.root.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }
  }
}
