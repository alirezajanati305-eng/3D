import * as THREE from 'three';

const FONT_STACK = "'Vazirmatn', Tahoma, system-ui, sans-serif";

function configureColorTexture(tex: THREE.CanvasTexture, repeatX = 1, repeatY = 1, maxAniso = 8) {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function configureDataTexture(tex: THREE.CanvasTexture, repeatX = 1, repeatY = 1, maxAniso = 4) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

/** Deterministic PRNG for clean reproducible surface detail */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createAsphaltTextures(maxAniso = 8) {
  const w = 1024;
  const h = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bctx = bumpCanvas.getContext('2d')!;

  // Rich weathered dark asphalt base
  ctx.fillStyle = '#2d3138';
  ctx.fillRect(0, 0, w, h);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, w, h);

  // Subtle shoulder dust tint near top & bottom road edges (U runs along X highway, V runs across Z width)
  const topDust = ctx.createLinearGradient(0, 0, 0, 62);
  topDust.addColorStop(0, 'rgba(138, 120, 96, 0.34)');
  topDust.addColorStop(1, 'rgba(138, 120, 96, 0)');
  ctx.fillStyle = topDust;
  ctx.fillRect(0, 0, w, 62);

  const botDust = ctx.createLinearGradient(0, h - 62, 0, h);
  botDust.addColorStop(0, 'rgba(138, 120, 96, 0)');
  botDust.addColorStop(1, 'rgba(138, 120, 96, 0.34)');
  ctx.fillStyle = botDust;
  ctx.fillRect(0, h - 62, w, 62);

  // Subtle darker tire-wear tracks in both lanes
  ctx.fillStyle = 'rgba(18, 20, 24, 0.22)';
  [125, 195, 315, 385].forEach((y) => {
    ctx.fillRect(0, y - 16, w, 32);
  });

  // Fine mineral aggregate speckle
  const rand = mulberry32(4021);
  for (let i = 0; i < 18000; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const s = 1 + rand() * 1.9;
    const v = Math.floor(32 + rand() * 58);
    ctx.fillStyle = `rgba(${v},${v + 2},${v + 5},0.35)`;
    ctx.fillRect(x, y, s, s);

    const bv = Math.floor(90 + rand() * 78);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, y, s, s);
  }

  // Faint longitudinal tar repair seam
  ctx.strokeStyle = 'rgba(16, 17, 20, 0.42)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.5 + 2);
  for (let x = 0; x <= w; x += 64) {
    ctx.lineTo(x, h * 0.5 + Math.sin(x * 0.025) * 2.2);
  }
  ctx.stroke();

  // Solid crisp white outer shoulder lines
  ctx.fillStyle = 'rgba(236, 234, 224, 0.9)';
  ctx.fillRect(0, 38, w, 10);
  ctx.fillRect(0, h - 48, w, 10);

  // Subtle amber inner accent edge strip (Iranian mountain highway safety vibe)
  ctx.fillStyle = 'rgba(235, 172, 42, 0.85)';
  ctx.fillRect(0, 246, w, 6);

  // Crisp dashed white centerline next to yellow warning stripe
  ctx.fillStyle = 'rgba(242, 240, 232, 0.92)';
  const dashCount = 4;
  const step = w / dashCount;
  for (let i = 0; i < dashCount; i++) {
    ctx.fillRect(i * step + 34, 259, step * 0.52, 9);
  }

  // Soft wear over painted lines so they feel grounded
  for (let i = 0; i < 650; i++) {
    const x = rand() * w;
    const y = rand() * h;
    if (y < 52 || y > h - 52 || (y > 240 && y < 274)) {
      ctx.fillStyle = 'rgba(42, 45, 52, 0.35)';
      ctx.fillRect(x, y, 2.5, 2.5);
    }
  }

  const map = configureColorTexture(new THREE.CanvasTexture(colorCanvas), 7, 1, maxAniso);
  const bumpMap = configureDataTexture(new THREE.CanvasTexture(bumpCanvas), 7, 1, maxAniso);
  return { map, bumpMap };
}

export function createDiamondPlateTexture(maxAniso = 4) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#3a3f47';
  ctx.fillRect(0, 0, size, size);

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bctx = b.getContext('2d')!;
  bctx.fillStyle = '#606060';
  bctx.fillRect(0, 0, size, size);

  const cell = 32;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const cx = x + cell / 2;
      const cy = y + cell / 2;
      const alt = ((x / cell + y / cell) & 1) === 0;
      [ctx, bctx].forEach((g, idx) => {
        g.save();
        g.translate(cx, cy);
        g.rotate(alt ? Math.PI / 4 : -Math.PI / 4);
        g.fillStyle = idx === 0 ? '#555c66' : '#d8d8d8';
        g.beginPath();
        g.roundRect(-8, -2.5, 16, 5, 2.5);
        g.fill();
        g.restore();
      });
    }
  }

  return {
    map: configureColorTexture(new THREE.CanvasTexture(c), 4, 2, maxAniso),
    bumpMap: configureDataTexture(new THREE.CanvasTexture(b), 4, 2, maxAniso),
  };
}

export function createChevronTexture(repeatX = 4, colorA = '#f59e0b', colorB = '#181c22') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = colorA;
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = colorB;
  for (let x = -64; x < 320; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 32, 64);
    ctx.lineTo(x + 64, 0);
    ctx.lineTo(x + 32, 0);
    ctx.closePath();
    ctx.fill();
  }
  return configureColorTexture(new THREE.CanvasTexture(c), repeatX, 1, 4);
}

export function createConcreteTexture(repeatX = 3, repeatY = 2, maxAniso = 4) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#a3a099';
  ctx.fillRect(0, 0, size, size);

  const rand = mulberry32(991);
  for (let i = 0; i < 4500; i++) {
    const v = Math.floor(138 + rand() * 44);
    ctx.fillStyle = `rgba(${v},${v - 2},${v - 5},0.28)`;
    ctx.fillRect(rand() * size, rand() * size, 2 + rand() * 3, 2 + rand() * 3);
  }
  // Subtle expansion joint grid
  ctx.strokeStyle = 'rgba(72, 70, 66, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, size - 2, size - 2);
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  return configureColorTexture(new THREE.CanvasTexture(c), repeatX, repeatY, maxAniso);
}

export function createTerrainBumpTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  const rand = mulberry32(7331);
  for (let i = 0; i < 12000; i++) {
    const v = Math.floor(85 + rand() * 90);
    ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    ctx.fillRect(rand() * size, rand() * size, 2 + rand() * 4, 2 + rand() * 3);
  }
  // Subtle rocky strata streaks
  for (let i = 0; i < 160; i++) {
    const y = rand() * size;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(195,195,195,0.22)' : 'rgba(65,65,65,0.22)';
    ctx.lineWidth = 1 + rand() * 2.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y + (rand() - 0.5) * 18);
    ctx.stroke();
  }
  return configureDataTexture(new THREE.CanvasTexture(c), 18, 18, 4);
}

export interface RedrawableTexture {
  texture: THREE.CanvasTexture;
  redraw: () => void;
}

/** Authentic Iranian green highway overhead directional gantry sign */
export function createHighwaySignTexture(maxAniso = 8): RedrawableTexture {
  const w = 1024;
  const h = 448;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAniso;

  const redraw = () => {
    // Classic Iranian highway dark emerald green
    ctx.fillStyle = '#0d6e43';
    ctx.fillRect(0, 0, w, h);

    // Subtle reflective sheen gradient
    const sheen = ctx.createLinearGradient(0, 0, w, h);
    sheen.addColorStop(0, 'rgba(255,255,255,0.08)');
    sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
    sheen.addColorStop(1, 'rgba(0,0,0,0.14)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);

    // White border
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.roundRect(14, 14, w - 28, h - 28, 22);
    ctx.stroke();

    // Inner vertical divider
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 36);
    ctx.lineTo(w * 0.5, 326);
    ctx.stroke();

    // Right column (East / Firouzkouh axis)
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 58px ${FONT_STACK}`;
    ctx.fillText('دماوند • گیلاوند', w * 0.74, 108);
    ctx.font = `700 38px ${FONT_STACK}`;
    ctx.fillStyle = '#e2f7ec';
    ctx.fillText('آبسرد • جابان • سربندان', w * 0.74, 178);
    ctx.fillText('آیینه‌ورزان • دلیچایی • گدوک', w * 0.74, 232);

    // Left column (West / Tehran-Haraz axis)
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 54px ${FONT_STACK}`;
    ctx.fillText('شرق تهران • پردیس', w * 0.26, 108);
    ctx.font = `700 38px ${FONT_STACK}`;
    ctx.fillStyle = '#e2f7ec';
    ctx.fillText('رودهن • بومهن • مهرآباد', w * 0.26, 178);
    ctx.fillText('مشا • آبعلی • فیروزان', w * 0.26, 232);

    // Upward arrows
    const drawArrow = (cx: number, cy: number, dir: -1 | 1) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(dir * 38, 0);
      ctx.lineTo(dir * 4, -22);
      ctx.lineTo(dir * 4, -9);
      ctx.lineTo(-dir * 38, -9);
      ctx.lineTo(-dir * 38, 9);
      ctx.lineTo(dir * 4, 9);
      ctx.lineTo(dir * 4, 22);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    drawArrow(w * 0.74, 290, 1);
    drawArrow(w * 0.26, 290, -1);

    // Bottom amber emergency service strip
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.roundRect(36, 340, w - 72, 74, 12);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.font = `900 38px ${FONT_STACK}`;
    ctx.fillText('امدادخودرو و یدک کش دماوند ۲۴ ساعته', w - 68, 378);

    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.font = `900 44px ${FONT_STACK}`;
    ctx.fillText('0919 205 2778', 72, 379);

    texture.needsUpdate = true;
  };

  redraw();
  return { texture, redraw };
}

/** Crisp fascia sign for the roadside battery & mobile rescue kiosk */
export function createKioskSignTexture(maxAniso = 8): RedrawableTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAniso;

  const redraw = () => {
    const bg = ctx.createLinearGradient(0, 0, w, 0);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(0.55, '#172540');
    bg.addColorStop(1, '#0f172a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, w, 14);
    ctx.fillRect(0, h - 14, w, 14);

    // 24/7 emblem badge on left
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.roundRect(34, 48, 220, 160, 22);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 66px ${FONT_STACK}`;
    ctx.fillText('24/7', 144, 108);
    ctx.direction = 'rtl';
    ctx.font = `800 30px ${FONT_STACK}`;
    ctx.fillText('امداد سیار', 144, 168);

    // Main title
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 62px ${FONT_STACK}`;
    ctx.fillText('باطری و امدادخودرو دماوند', w - 42, 98);

    ctx.fillStyle = '#fbbf24';
    ctx.font = `700 38px ${FONT_STACK}`;
    ctx.fillText('باطری به باطری • تعویض در محل • مکانیک سیار', w - 42, 176);

    texture.needsUpdate = true;
  };

  redraw();
  return { texture, redraw };
}

/** Reverse panel for the 3D billboard so 360-degree orbiting looks finished */
export function createBillboardBackTexture(maxAniso = 4): RedrawableTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAniso;

  const redraw = () => {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, w, h);

    // Subtle steel panel ribs
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 4;
    for (let x = 64; x < w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }

    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, h - 22, w, 22);
    ctx.fillRect(0, 0, w, 12);

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f8fafc';
    ctx.font = `900 84px ${FONT_STACK}`;
    ctx.fillText('یدک کش دماوند', w / 2, 178);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = `700 38px ${FONT_STACK}`;
    ctx.fillText('امدادخودرو • جرثقیل • باطری • حمل تجهیزات کشاورزی و کارخانه‌ای', w / 2, 266);

    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.roundRect(w / 2 - 230, 322, 460, 102, 24);
    ctx.fill();

    ctx.direction = 'ltr';
    ctx.fillStyle = '#0f172a';
    ctx.font = `900 56px ${FONT_STACK}`;
    ctx.fillText('0919 205 2778', w / 2, 374);

    texture.needsUpdate = true;
  };

  redraw();
  return { texture, redraw };
}

export interface BillboardAnimator {
  texture: THREE.CanvasTexture;
  update: (elapsed: number, nightFactor: number, force?: boolean) => void;
  dispose: () => void;
}

/** Helper drawing a sleek animated vector tow truck on the 3D LED billboard */
function drawVectorTowTruck(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  t: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const bounce = Math.sin(t * 14) * 1.6;
  ctx.translate(0, bounce);

  // Soft headlight beam sweeping right
  const beam = ctx.createLinearGradient(135, -34, 340, -10);
  beam.addColorStop(0, 'rgba(254, 243, 199, 0.72)');
  beam.addColorStop(1, 'rgba(254, 243, 199, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(136, -34);
  ctx.lineTo(350, -68);
  ctx.lineTo(350, 22);
  ctx.lineTo(136, -12);
  ctx.closePath();
  ctx.fill();

  // Chassis shadow under truck
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 18, 165, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dark flatbed chassis rail
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.roundRect(-156, -24, 210, 22, 4);
  ctx.fill();

  // Yellow rollback deck
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(-162, -26);
  ctx.lineTo(54, -26);
  ctx.lineTo(54, -14);
  ctx.lineTo(-148, -14);
  ctx.closePath();
  ctx.fill();

  // Headache rack behind cab
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(42, -92, 11, 68);

  // Carried sleek white sedan silhouette
  ctx.fillStyle = '#f1f5f9';
  ctx.beginPath();
  ctx.moveTo(-136, -34);
  ctx.lineTo(-132, -52);
  ctx.lineTo(-96, -56);
  ctx.lineTo(-68, -80);
  ctx.lineTo(-12, -80);
  ctx.lineTo(14, -56);
  ctx.lineTo(32, -50);
  ctx.lineTo(34, -34);
  ctx.closePath();
  ctx.fill();

  // Sedan tinted windows
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(-88, -56);
  ctx.lineTo(-64, -74);
  ctx.lineTo(-16, -74);
  ctx.lineTo(5, -56);
  ctx.closePath();
  ctx.fill();

  // Sedan wheels
  [-102, 2].forEach((wx) => {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(wx, -34, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(wx, -34, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Yellow tow truck cab
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(58, -8);
  ctx.lineTo(58, -94);
  ctx.quadraticCurveTo(58, -104, 70, -104);
  ctx.lineTo(116, -104);
  ctx.lineTo(138, -62);
  ctx.lineTo(142, -16);
  ctx.quadraticCurveTo(142, -8, 132, -8);
  ctx.closePath();
  ctx.fill();

  // Cab windshield
  ctx.fillStyle = '#0c1829';
  ctx.beginPath();
  ctx.moveTo(96, -96);
  ctx.lineTo(115, -96);
  ctx.lineTo(132, -62);
  ctx.lineTo(96, -62);
  ctx.closePath();
  ctx.fill();

  // Dark grille & bumper
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(130, -50, 12, 20);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(132, -32, 10, 10);

  // Flashing amber roof beacon & radial pulse
  const flash = Math.sin(t * 14) > 0;
  ctx.fillStyle = flash ? '#fef08a' : '#f97316';
  ctx.beginPath();
  ctx.roundRect(78, -116, 26, 12, 5);
  ctx.fill();
  if (flash) {
    const glow = ctx.createRadialGradient(91, -110, 2, 91, -110, 48);
    glow.addColorStop(0, 'rgba(251, 191, 36, 0.85)');
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(91, -110, 48, 0, Math.PI * 2);
    ctx.fill();
  }

  // Spinning truck wheels
  const drawWheel = (wx: number) => {
    ctx.save();
    ctx.translate(wx, -6);
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(t * 14);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.lineTo(7, 0);
    ctx.moveTo(0, -7);
    ctx.lineTo(0, 7);
    ctx.stroke();
    ctx.restore();
  };
  drawWheel(-96);
  drawWheel(102);

  ctx.restore();
}

/**
 * Live 3D highway LED billboard video screen (~24fps crisp canvas texture).
 * Cycles smoothly across 3 branded motion-graphic scenes:
 *   0) Animated tow truck cruising past Mount Damavand + direct phone
 *   1) Core SEO services showcase
 *   2) Coverage radar & instant call-to-action
 */
export function createBillboardAnimator(maxAniso = 8): BillboardAnimator {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAniso;

  let lastDraw = -10;

  const drawScene0 = (t: number, localT: number) => {
    // Rich alpine twilight-gold billboard backdrop
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#09152b');
    sky.addColorStop(0.52, '#16325c');
    sky.addColorStop(0.76, '#c26d2d');
    sky.addColorStop(0.84, '#0f172a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Glowing golden sun disc behind Damavand
    const sunGrad = ctx.createRadialGradient(290, 315, 16, 290, 315, 210);
    sunGrad.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
    sunGrad.addColorStop(0.35, 'rgba(245, 158, 11, 0.42)');
    sunGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(290, 315, 210, 0, Math.PI * 2);
    ctx.fill();

    // Stylized Mount Damavand silhouette with snow cap (subtle horizontal parallax)
    const px = -((t * 10) % 40) * 0.4;
    ctx.fillStyle = '#14223b';
    ctx.beginPath();
    ctx.moveTo(-40, 392);
    ctx.lineTo(130 + px, 290);
    ctx.lineTo(295 + px, 152);
    ctx.lineTo(445 + px, 275);
    ctx.lineTo(620 + px, 325);
    ctx.lineTo(820 + px, 280);
    ctx.lineTo(w + 40, 392);
    ctx.closePath();
    ctx.fill();

    // Damavand snowy summit
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(295 + px, 152);
    ctx.lineTo(358 + px, 212);
    ctx.lineTo(328 + px, 224);
    ctx.lineTo(308 + px, 200);
    ctx.lineTo(286 + px, 226);
    ctx.lineTo(264 + px, 205);
    ctx.lineTo(232 + px, 218);
    ctx.closePath();
    ctx.fill();

    // Animated asphalt highway strip
    ctx.fillStyle = '#0b1120';
    ctx.fillRect(0, 388, w, 124);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 388, w, 5);

    // Fast streaming dashed road lines
    ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
    const offset = (t * 280) % 130;
    for (let x = -offset - 130; x < w + 130; x += 130) {
      ctx.fillRect(x, 444, 68, 8);
    }

    // Animated tow truck cruising across the bottom highway
    const truckX = 240 + Math.sin(localT * 0.9) * 55;
    drawVectorTowTruck(ctx, truckX, 424, 1.04, t);

    // Top-right crisp Persian typography
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    // 24/7 live pill
    ctx.fillStyle = 'rgba(245, 158, 11, 0.18)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(w - 375, 42, 325, 50, 25);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(w - 78, 67, 7 + Math.sin(t * 7) * 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef3c7';
    ctx.font = `800 24px ${FONT_STACK}`;
    ctx.fillText('امدادخودرو شبانه‌روزی ۲۴/۷', w - 98, 68);

    // Giant Brand Headline
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 18;
    ctx.font = `900 94px ${FONT_STACK}`;
    ctx.fillText('یدک کش دماوند', w - 48, 162);
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#fcd34d';
    ctx.font = `800 34px ${FONT_STACK}`;
    ctx.fillText('اعزام فوری • خودروبر کفی • جرثقیل • باطری', w - 50, 240);

    // Pulsing phone CTA button on right-bottom above road
    const pulse = 1 + Math.sin(t * 5.2) * 0.025;
    ctx.save();
    ctx.translate(w - 255, 326);
    ctx.scale(pulse, pulse);
    const btnGrad = ctx.createLinearGradient(-205, 0, 205, 0);
    btnGrad.addColorStop(0, '#f59e0b');
    btnGrad.addColorStop(1, '#fbbf24');
    ctx.fillStyle = btnGrad;
    ctx.beginPath();
    ctx.roundRect(-205, -42, 410, 84, 20);
    ctx.fill();

    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0b1120';
    ctx.font = `900 48px ${FONT_STACK}`;
    ctx.fillText('0919 205 2778', 0, 2);
    ctx.restore();
  };

  const drawScene1 = (t: number, localT: number) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0a1628');
    bg.addColorStop(0.6, '#132a4a');
    bg.addColorStop(1, '#09111f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Dynamic diagonal amber accent slash
    ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(310, 0);
    ctx.lineTo(150, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fbbf24';
    ctx.font = `800 32px ${FONT_STACK}`;
    ctx.fillText('خدمات تخصصی و شبانه‌روزی یدک کش دماوند', w / 2, 68);

    const cards = [
      { title: 'خودروبر کفی و چرخگیر', sub: 'حمل ایمن بدون آسیب به سپر' },
      { title: 'جرثقیل دماوند', sub: 'رهاسازی و حمل خودروهای تصادفی' },
      { title: 'باطری و امداد سیار', sub: 'باطری به باطری و تعویض در محل' },
      { title: 'تجهیزات کشاورزی و کارخانه‌ای', sub: 'تراکتور، لیفتراک و ژنراتور' },
    ];

    cards.forEach((card, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cx = col === 0 ? 540 : 60;
      const cy = row === 0 ? 118 : 254;
      const slide = Math.min(1, Math.max(0, (localT - i * 0.12) * 3.2));
      const ease = 1 - Math.pow(1 - slide, 3);
      const active = Math.floor(t * 2) % 4 === i;

      ctx.save();
      ctx.globalAlpha = ease;
      ctx.translate(0, (1 - ease) * 18);
      ctx.fillStyle = active ? 'rgba(245, 158, 11, 0.22)' : 'rgba(15, 23, 42, 0.78)';
      ctx.strokeStyle = active ? '#fbbf24' : 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = active ? 3.5 : 2;
      ctx.beginPath();
      ctx.roundRect(cx, cy, 424, 112, 18);
      ctx.fill();
      ctx.stroke();

      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 32px ${FONT_STACK}`;
      ctx.fillText(card.title, cx + 394, cy + 42);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = `600 24px ${FONT_STACK}`;
      ctx.fillText(card.sub, cx + 394, cy + 82);
      ctx.restore();
    });

    // Bottom bright strip
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.roundRect(60, 396, w - 120, 78, 18);
    ctx.fill();

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#0b1120';
    ctx.font = `900 34px ${FONT_STACK}`;
    ctx.fillText('اعزام فوری ۱۵ دقیقه‌ای با تعرفه منصفانه', w - 94, 436);

    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.font = `900 44px ${FONT_STACK}`;
    ctx.fillText('0919 205 2778', 96, 437);
  };

  const drawScene2 = (t: number) => {
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.4, 40, w * 0.5, h * 0.5, 620);
    bg.addColorStop(0, '#16355e');
    bg.addColorStop(1, '#070f1d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Radiating coverage radar rings
    for (let i = 0; i < 4; i++) {
      const r = ((t * 95 + i * 110) % 440) + 30;
      const alpha = Math.max(0, 1 - r / 470) * 0.34;
      ctx.strokeStyle = `rgba(251, 191, 36, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(w / 2, 235, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fbbf24';
    ctx.font = `800 34px ${FONT_STACK}`;
    ctx.fillText('پوشش سراسری دماوند و تمامی مناطق حومه', w / 2, 82);

    ctx.fillStyle = '#ffffff';
    ctx.font = `800 38px ${FONT_STACK}`;
    ctx.fillText('دماوند • گیلاوند • آبسرد • جابان • سربندان • گدوک', w / 2, 168);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = `700 34px ${FONT_STACK}`;
    ctx.fillText('آیینه‌ورزان • مهرآباد • رودهن • بومهن • پردیس • دلیچایی', w / 2, 230);
    ctx.fillText('مشا • آبعلی • فیروزان • شرق تهران', w / 2, 288);

    // Big pulsing phone banner
    const pulse = 1 + Math.sin(t * 5.6) * 0.03;
    ctx.save();
    ctx.translate(w / 2, 396);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.roundRect(-295, -52, 590, 104, 26);
    ctx.fill();
    ctx.direction = 'ltr';
    ctx.fillStyle = '#090f1c';
    ctx.font = `900 64px ${FONT_STACK}`;
    ctx.fillText('0919 205 2778', 0, 2);
    ctx.restore();
  };

  const update = (elapsed: number, nightFactor: number, force = false) => {
    // Throttle LED redraw to ~24 fps for silky animation and effortless 60fps 3D rendering
    if (!force && elapsed - lastDraw < 0.042) return;
    lastDraw = elapsed;

    const cycle = 13.5; // 5.5s truck cinema, 4.2s services, 3.8s coverage
    const mod = elapsed % cycle;
    if (mod < 5.5) {
      drawScene0(elapsed, mod);
    } else if (mod < 9.7) {
      drawScene1(elapsed, mod - 5.5);
    } else {
      drawScene2(elapsed);
    }

    // Subtle LED scanline texture & sleek border glow
    ctx.fillStyle = nightFactor > 0.5 ? 'rgba(0,0,0,0.09)' : 'rgba(0,0,0,0.06)';
    for (let y = 0; y < h; y += 6) {
      ctx.fillRect(0, y, w, 1.5);
    }

    // Subtle diagonal glass/LED sheen sweep
    const sheenX = ((elapsed * 190) % (w + 480)) - 240;
    const sheen = ctx.createLinearGradient(sheenX - 90, 0, sheenX + 90, h * 0.45);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.5, 'rgba(255,255,255,0.08)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);

    // Crisp outer amber inner-bezel line
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    texture.needsUpdate = true;
  };

  update(0, 0, true);

  return {
    texture,
    update,
    dispose: () => texture.dispose(),
  };
}
