import * as THREE from 'three';

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') };
}

export function createCheckerCliffTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  const cells = 8;
  const size = 512 / cells;

  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const dark = (x + y) % 2 === 0;
      const base = dark ? '#7e3f18' : '#c9762b';
      const hi = dark ? '#985021' : '#e08e3d';
      const lo = dark ? '#5c2b0e' : '#a85a1c';

      ctx.fillStyle = base;
      ctx.fillRect(x * size, y * size, size, size);

      // Soft bevel highlight on top-left
      ctx.fillStyle = hi;
      ctx.fillRect(x * size, y * size, size, 5);
      ctx.fillRect(x * size, y * size, 5, size);

      // Soft bevel shadow on bottom-right
      ctx.fillStyle = lo;
      ctx.fillRect(x * size, (y + 1) * size - 5, size, 5);
      ctx.fillRect((x + 1) * size - 5, y * size, 5, size);

      // Subtle inner grain
      ctx.fillStyle = 'rgba(255,235,190,0.06)';
      ctx.fillRect(x * size + 10, y * size + 10, size - 20, size - 20);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createTrackTexture(theme = 'greenHill') {
  const { canvas, ctx } = makeCanvas(1024, 1024);

  if (theme === 'greenHill') {
    // Lush green grass outer verges
    ctx.fillStyle = '#2ecc40';
    ctx.fillRect(0, 0, 1024, 1024);

    // Grass blade stripes
    for (let i = 0; i < 64; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#27b838' : '#3ad94d';
      ctx.fillRect(0, i * 16, 1024, 8);
    }

    // Iconic Sonic checkered curbs
    const curbW = 46;
    const roadX = 100;
    const roadW = 824;
    const sq = 64;
    for (let y = 0; y < 1024; y += sq) {
      const idx = Math.floor(y / sq);
      ctx.fillStyle = idx % 2 === 0 ? '#d8812d' : '#7b3c15';
      ctx.fillRect(roadX - curbW, y, curbW, sq);
      ctx.fillRect(roadX + roadW, y, curbW, sq);
      // Bright grass lip edge
      ctx.fillStyle = '#52f05f';
      ctx.fillRect(roadX - curbW - 8, y, 8, sq);
      ctx.fillRect(roadX + roadW + curbW, y, 8, sq);
    }

    // Warm sunlit sandstone highway
    const grad = ctx.createLinearGradient(roadX, 0, roadX + roadW, 0);
    grad.addColorStop(0, '#c67d3b');
    grad.addColorStop(0.15, '#e8ae66');
    grad.addColorStop(0.5, '#f2c47d');
    grad.addColorStop(0.85, '#e8ae66');
    grad.addColorStop(1, '#c67d3b');
    ctx.fillStyle = grad;
    ctx.fillRect(roadX, 0, roadW, 1024);

    // Subtle horizontal road grain
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(130,68,20,0.06)';
      ctx.fillRect(roadX + Math.random() * roadW, Math.random() * 1024, 16 + Math.random() * 40, 6);
    }

    // Crisp bright blue-and-white outer stripes
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(roadX + 14, 0, 14, 1024);
    ctx.fillRect(roadX + roadW - 28, 0, 14, 1024);

    // Two clear lane divider lines (3 wide lanes)
    const lane1 = roadX + roadW / 3;
    const lane2 = roadX + (roadW * 2) / 3;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    for (let y = 0; y < 1024; y += 128) {
      ctx.fillRect(lane1 - 8, y + 16, 16, 76);
      ctx.fillRect(lane2 - 8, y + 16, 16, 76);
    }
  } else if (theme === 'sunsetBeach') {
    // Golden tropical sand verges
    ctx.fillStyle = '#ffcf70';
    ctx.fillRect(0, 0, 1024, 1024);

    const roadX = 100;
    const roadW = 824;
    const curbW = 46;
    const sq = 64;
    for (let y = 0; y < 1024; y += sq) {
      const idx = Math.floor(y / sq);
      ctx.fillStyle = idx % 2 === 0 ? '#ff5e7e' : '#fff4d6';
      ctx.fillRect(roadX - curbW, y, curbW, sq);
      ctx.fillRect(roadX + roadW, y, curbW, sq);
    }

    // Sun-bleached boardwalk road
    const grad = ctx.createLinearGradient(roadX, 0, roadX + roadW, 0);
    grad.addColorStop(0, '#c87241');
    grad.addColorStop(0.5, '#f4a86e');
    grad.addColorStop(1, '#c87241');
    ctx.fillStyle = grad;
    ctx.fillRect(roadX, 0, roadW, 1024);

    // Wood plank lines
    ctx.fillStyle = 'rgba(110, 48, 18, 0.22)';
    for (let y = 0; y < 1024; y += 64) {
      ctx.fillRect(roadX, y, roadW, 4);
    }

    // Aqua coastal lane markings
    ctx.fillStyle = '#00e5ff';
    ctx.fillRect(roadX + 14, 0, 14, 1024);
    ctx.fillRect(roadX + roadW - 28, 0, 14, 1024);

    const lane1 = roadX + roadW / 3;
    const lane2 = roadX + (roadW * 2) / 3;
    ctx.fillStyle = '#fff9d9';
    for (let y = 0; y < 1024; y += 128) {
      ctx.fillRect(lane1 - 8, y + 16, 16, 76);
      ctx.fillRect(lane2 - 8, y + 16, 16, 76);
    }
  } else if (theme === 'candyLand') {
    // Mint-frosting verges
    ctx.fillStyle = '#6cf0c2';
    ctx.fillRect(0, 0, 1024, 1024);

    const roadX = 100;
    const roadW = 824;
    const curbW = 46;
    const sq = 64;
    // Peppermint red & white candy-cane curbs!
    for (let y = 0; y < 1024; y += sq) {
      const idx = Math.floor(y / sq);
      ctx.fillStyle = idx % 2 === 0 ? '#ff3b7f' : '#ffffff';
      ctx.fillRect(roadX - curbW, y, curbW, sq);
      ctx.fillRect(roadX + roadW, y, curbW, sq);
    }

    // Sweet strawberry-vanilla frosted highway
    const grad = ctx.createLinearGradient(roadX, 0, roadX + roadW, 0);
    grad.addColorStop(0, '#ff85b3');
    grad.addColorStop(0.5, '#ffb8d4');
    grad.addColorStop(1, '#ff85b3');
    ctx.fillStyle = grad;
    ctx.fillRect(roadX, 0, roadW, 1024);

    // Colorful candy sprinkles scattered on the track!
    const sprinkleColors = ['#ffe600', '#00e5ff', '#7cff5b', '#ff3b7f', '#ffffff'];
    for (let i = 0; i < 110; i++) {
      ctx.fillStyle = sprinkleColors[i % sprinkleColors.length];
      ctx.fillRect(roadX + 30 + ((i * 73) % (roadW - 60)), (i * 97) % 1024, 16, 7);
    }

    // Bright creamy outer stripes
    ctx.fillStyle = '#fffbe0';
    ctx.fillRect(roadX + 14, 0, 14, 1024);
    ctx.fillRect(roadX + roadW - 28, 0, 14, 1024);

    const lane1 = roadX + roadW / 3;
    const lane2 = roadX + (roadW * 2) / 3;
    for (let y = 0; y < 1024; y += 128) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(lane1 - 8, y + 16, 16, 76);
      ctx.fillRect(lane2 - 8, y + 16, 16, 76);
    }
  } else if (theme === 'blockWorld') {
    // Crisp pixelated Minecraft-style blocky grass verges!
    const px = 32;
    const grassShades = ['#4da629', '#57b830', '#449922', '#64c738'];
    for (let y = 0; y < 1024; y += px) {
      for (let x = 0; x < 1024; x += px) {
        const h = ((x * 7 + y * 13) >> 5) & 3;
        ctx.fillStyle = grassShades[h];
        ctx.fillRect(x, y, px, px);
      }
    }

    const roadX = 100;
    const roadW = 824;
    const curbW = 48;

    // Diamond-ore & Gold-ore speckled stone curbs!
    for (let y = 0; y < 1024; y += 64) {
      const isDiamond = ((y / 64) % 2 === 0);
      ctx.fillStyle = '#6f747d';
      ctx.fillRect(roadX - curbW, y, curbW, 64);
      ctx.fillRect(roadX + roadW, y, curbW, 64);
      ctx.fillStyle = isDiamond ? '#29f0ff' : '#ffd52b';
      ctx.fillRect(roadX - curbW + 10, y + 14, 14, 14);
      ctx.fillRect(roadX - curbW + 26, y + 36, 12, 12);
      ctx.fillRect(roadX + roadW + 12, y + 16, 14, 14);
      ctx.fillRect(roadX + roadW + 26, y + 38, 12, 12);
    }

    // Pixelated cobblestone & oak-plank blocky highway!
    const stoneShades = ['#8e939b', '#7d828b', '#9ea3ac', '#727780'];
    for (let y = 0; y < 1024; y += 32) {
      for (let x = roadX; x < roadX + roadW; x += 32) {
        const h = ((x * 11 + y * 17) >> 5) & 3;
        ctx.fillStyle = stoneShades[h];
        ctx.fillRect(x, y, 32, 32);
        // Subtle block mortar edge
        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        ctx.fillRect(x, y, 32, 2);
        ctx.fillRect(x, y, 2, 32);
      }
    }

    // Crisp oak-wood plank outer borders
    ctx.fillStyle = '#b9854c';
    ctx.fillRect(roadX + 12, 0, 18, 1024);
    ctx.fillRect(roadX + roadW - 30, 0, 18, 1024);

    // Blocky glowing torch-gold lane dividers
    const lane1 = roadX + roadW / 3;
    const lane2 = roadX + (roadW * 2) / 3;
    for (let y = 0; y < 1024; y += 128) {
      ctx.fillStyle = '#ffe659';
      ctx.fillRect(lane1 - 10, y + 16, 20, 64);
      ctx.fillRect(lane2 - 10, y + 16, 20, 64);
      ctx.fillStyle = '#ff9d00';
      ctx.fillRect(lane1 - 10, y + 66, 20, 14);
      ctx.fillRect(lane2 - 10, y + 66, 20, 14);
    }
  } else {
    // Starlight Rainbow Zone!
    ctx.fillStyle = '#1b1145';
    ctx.fillRect(0, 0, 1024, 1024);

    const roadX = 100;
    const roadW = 824;
    const curbW = 46;

    // Rainbow neon curbs
    const colors = ['#ff3b7f', '#ffae00', '#ffe600', '#2dff7a', '#00e5ff', '#8f5bff'];
    const sq = 64;
    for (let y = 0; y < 1024; y += sq) {
      const c = colors[Math.floor(y / sq) % colors.length];
      ctx.fillStyle = c;
      ctx.fillRect(roadX - curbW, y, curbW, sq);
      ctx.fillRect(roadX + roadW, y, curbW, sq);
    }

    // Glossy cosmic indigo track
    const grad = ctx.createLinearGradient(roadX, 0, roadX + roadW, 0);
    grad.addColorStop(0, '#201a5c');
    grad.addColorStop(0.5, '#332888');
    grad.addColorStop(1, '#201a5c');
    ctx.fillStyle = grad;
    ctx.fillRect(roadX, 0, roadW, 1024);

    // Subtle glowing grid & stars
    ctx.fillStyle = 'rgba(0, 238, 255, 0.14)';
    for (let y = 0; y < 1024; y += 64) {
      ctx.fillRect(roadX, y, roadW, 3);
    }
    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.arc(roadX + Math.random() * roadW, Math.random() * 1024, 2 + Math.random() * 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Neon cyan outer lines
    ctx.fillStyle = '#00f6ff';
    ctx.fillRect(roadX + 14, 0, 14, 1024);
    ctx.fillRect(roadX + roadW - 28, 0, 14, 1024);

    const lane1 = roadX + roadW / 3;
    const lane2 = roadX + (roadW * 2) / 3;
    for (let y = 0; y < 1024; y += 128) {
      ctx.fillStyle = '#ffef5c';
      ctx.fillRect(lane1 - 8, y + 16, 16, 76);
      ctx.fillStyle = '#ff5ef2';
      ctx.fillRect(lane2 - 8, y + 16, 16, 76);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
  if (theme === 'blockWorld') {
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestMipmapLinearFilter;
  }
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createBlockDirtTexture() {
  const { canvas, ctx } = makeCanvas(128, 128);
  const s = 16;
  const dirt = ['#7d522f', '#6b4425', '#8a5c36', '#5e3b1f'];
  const grass = ['#4ea829', '#5ec033', '#429420', '#69cc3d'];

  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const h = (x * 5 + y * 9) & 3;
      const isGrassTop = y < 2 || (y === 2 && (x % 2 === 0));
      ctx.fillStyle = isGrassTop ? grass[h] : dirt[h];
      ctx.fillRect(x * s, y * s, s, s);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTntBlockTexture() {
  const { canvas, ctx } = makeCanvas(128, 128);
  ctx.fillStyle = '#d62828';
  ctx.fillRect(0, 0, 128, 128);
  // Subtle pixel red strips
  for (let x = 0; x < 128; x += 16) {
    ctx.fillStyle = (x / 16) % 2 === 0 ? '#b81d1d' : '#e63939';
    ctx.fillRect(x, 0, 16, 128);
  }
  // White center label band
  ctx.fillStyle = '#f8f9fa';
  ctx.fillRect(0, 40, 128, 48);
  ctx.fillStyle = '#111111';
  ctx.font = 'bold 34px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TNT', 64, 65);

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createZombieFaceTexture() {
  const { canvas, ctx } = makeCanvas(64, 64);
  const px = 8; // 8x8 iconic voxel face grid!
  const greens = ['#4e943a', '#5ca646', '#438231', '#65b34e'];
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      ctx.fillStyle = greens[(x * 3 + y * 5) & 3];
      ctx.fillRect(x * px, y * px, px, px);
    }
  }
  // Darker pixel forehead brow
  ctx.fillStyle = '#336624';
  ctx.fillRect(0, 0, 64, px);

  // Classic blocky dark zombie eyes (2x1 pixel rectangles)
  ctx.fillStyle = '#152414';
  ctx.fillRect(1 * px, 3 * px, 2 * px, px);
  ctx.fillRect(5 * px, 3 * px, 2 * px, px);

  // Tiny cute glowing glint inside eyes so it's playful for 6-year-olds
  ctx.fillStyle = '#a8ff78';
  ctx.fillRect(1 * px + 2, 3 * px + 2, 3, 3);
  ctx.fillRect(5 * px + 2, 3 * px + 2, 3, 3);

  // Blocky pixel nose & silly grumpy mouth
  ctx.fillStyle = '#366b28';
  ctx.fillRect(3 * px, 4 * px, 2 * px, px);
  ctx.fillStyle = '#203d19';
  ctx.fillRect(2 * px, 5 * px + 2, 4 * px, px);

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBoostPadTexture() {
  const { canvas, ctx } = makeCanvas(256, 512);
  ctx.fillStyle = '#111833';
  ctx.fillRect(0, 0, 256, 512);

  // Side neon strips
  ctx.fillStyle = '#00f6ff';
  ctx.fillRect(0, 0, 18, 512);
  ctx.fillRect(238, 0, 18, 512);

  // Three glowing forward chevrons
  for (let i = 0; i < 3; i++) {
    const baseY = 120 + i * 155;
    const grad = ctx.createLinearGradient(0, baseY - 60, 0, baseY + 50);
    grad.addColorStop(0, '#fff76a');
    grad.addColorStop(0.5, '#ff9d00');
    grad.addColorStop(1, '#ff2e63');
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.moveTo(128, baseY - 65);
    ctx.lineTo(228, baseY + 15);
    ctx.lineTo(228, baseY + 58);
    ctx.lineTo(128, baseY - 18);
    ctx.lineTo(28, baseY + 58);
    ctx.lineTo(28, baseY + 15);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWaterTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#0995d6';
  ctx.fillRect(0, 0, 512, 512);

  // Stylized wave sparkles
  for (let i = 0; i < 120; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const w = 30 + Math.random() * 70;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(180, 245, 255, 0.35)' : 'rgba(12, 190, 245, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y, w * 0.5, 5 + Math.random() * 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGoalBannerTexture() {
  const { canvas, ctx } = makeCanvas(512, 128);
  const sq = 32;
  for (let y = 0; y < 128; y += sq) {
    for (let x = 0; x < 512; x += sq) {
      ctx.fillStyle = ((x / sq + y / sq) % 2 === 0) ? '#ffffff' : '#161b2e';
      ctx.fillRect(x, y, sq, sq);
    }
  }
  // Golden ribbon across center
  ctx.fillStyle = 'rgba(255, 210, 0, 0.92)';
  ctx.fillRect(0, 34, 512, 60);
  ctx.fillStyle = '#1b1145';
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★  GOAL  ★  مرحلة جديدة  ★', 256, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSunflowerFaceTexture() {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#5c3312';
  ctx.fillRect(0, 0, 256, 256);

  // Warm center gradient
  const grad = ctx.createRadialGradient(128, 128, 20, 128, 128, 120);
  grad.addColorStop(0, '#8b4e1e');
  grad.addColorStop(1, '#4f280c');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.fill();

  // Happy eyes
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(94, 108, 18, 24, 0, 0, Math.PI * 2);
  ctx.ellipse(162, 108, 18, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.arc(98, 110, 10, 0, Math.PI * 2);
  ctx.arc(158, 110, 10, 0, Math.PI * 2);
  ctx.fill();

  // Eye sparkles
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(94, 103, 4, 0, Math.PI * 2);
  ctx.arc(154, 103, 4, 0, Math.PI * 2);
  ctx.fill();

  // Rosy cheeks
  ctx.fillStyle = 'rgba(255, 115, 145, 0.55)';
  ctx.beginPath();
  ctx.arc(70, 142, 14, 0, Math.PI * 2);
  ctx.arc(186, 142, 14, 0, Math.PI * 2);
  ctx.fill();

  // Big happy smile
  ctx.strokeStyle = '#ffdf70';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(128, 134, 38, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGlowSpriteTexture() {
  const { canvas, ctx } = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.28, 'rgba(255, 248, 190, 0.85)');
  grad.addColorStop(0.6, 'rgba(255, 200, 50, 0.25)');
  grad.addColorStop(1, 'rgba(255, 200, 50, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
