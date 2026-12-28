import * as THREE from 'three';

const cache = new Map();

function makeCanvas(w, h, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function getGrassTexture() {
  if (cache.has('grass')) return cache.get('grass');
  const tex = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#7bc96f';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 650; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const r = 2 + Math.random() * 6;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(138,214,114,0.45)' : 'rgba(98,178,86,0.35)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // subtle mowing stripes
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    for (let y = 0; y < h; y += 32) {
      ctx.fillRect(0, y, w, 16);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  cache.set('grass', tex);
  return tex;
}

export function getRoadTexture() {
  if (cache.has('road')) return cache.get('road');
  const tex = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#434a54';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) {
      const shade = 60 + Math.floor(Math.random() * 24);
      ctx.fillStyle = `rgba(${shade},${shade + 4},${shade + 10},0.32)`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  cache.set('road', tex);
  return tex;
}

export function getSidewalkTexture() {
  if (cache.has('sidewalk')) return cache.get('sidewalk');
  const tex = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#dfe4e8';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c4cbd1';
    ctx.lineWidth = 4;
    for (let x = 0; x <= w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.2)' : 'rgba(150,160,170,0.12)';
      ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  cache.set('sidewalk', tex);
  return tex;
}

export function getPlazaTexture() {
  if (cache.has('plaza')) return cache.get('plaza');
  const tex = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#ebe6dc';
    ctx.fillRect(0, 0, w, h);
    const s = 64;
    for (let y = 0; y < h; y += s) {
      for (let x = 0; x < w; x += s) {
        const alt = ((x + y) / s) % 2 === 0;
        ctx.fillStyle = alt ? '#eee9df' : '#e2dcd0';
        ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
      }
    }
    ctx.strokeStyle = '#cec6b7';
    ctx.lineWidth = 3;
    for (let i = 0; i <= w; i += s) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  cache.set('plaza', tex);
  return tex;
}

export function getBrickTexture(baseColor = '#c86a51', mortarColor = '#e8dfd5') {
  const key = `brick_${baseColor}_${mortarColor}`;
  if (cache.has(key)) return cache.get(key);
  const tex = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = mortarColor;
    ctx.fillRect(0, 0, w, h);
    const bh = 32;
    const bw = 64;
    for (let row = 0; row < h / bh; row++) {
      const offset = (row % 2) * (bw / 2);
      for (let col = -1; col < w / bw + 1; col++) {
        ctx.fillStyle = baseColor;
        ctx.fillRect(col * bw + offset + 3, row * bh + 3, bw - 6, bh - 6);
        ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.08})`;
        ctx.fillRect(col * bw + offset + 3, row * bh + 3, bw - 6, bh - 6);
      }
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  cache.set(key, tex);
  return tex;
}

export function getWoodFloorTexture(base = '#c9a176', line = '#b0865c') {
  const key = `wood_${base}`;
  if (cache.has(key)) return cache.get(key);
  const tex = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      ctx.fillStyle = (y / 32) % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)';
      ctx.fillRect(0, y, w, 32);
      ctx.strokeStyle = line;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.08)';
    for (let x = 0; x < w; x += 128) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 128); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 64, 128); ctx.lineTo(x + 64, 256); ctx.stroke();
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  cache.set(key, tex);
  return tex;
}

export function getTileTexture(c1 = '#f4f6f8', c2 = '#e3eaf0') {
  const key = `tile_${c1}_${c2}`;
  if (cache.has(key)) return cache.get(key);
  const tex = makeCanvas(128, 128, (ctx, w, h) => {
    const s = 32;
    for (let y = 0; y < h; y += s) {
      for (let x = 0; x < w; x += s) {
        ctx.fillStyle = ((x + y) / s) % 2 === 0 ? c1 : c2;
        ctx.fillRect(x, y, s, s);
      }
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  cache.set(key, tex);
  return tex;
}

export function createSignTexture(text, opts = {}) {
  const w = opts.width || 512;
  const h = opts.height || 128;
  const bg = opts.bg || '#1f2937';
  const fg = opts.fg || '#ffffff';
  const sub = opts.sub || '';
  const border = opts.border || null;
  const accent = opts.accent || null;
  return makeCanvas(w, h, (ctx) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, w - 10, h - 10);
    }
    if (accent) {
      ctx.fillStyle = accent;
      ctx.fillRect(0, h - 14, w, 14);
    }
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fontSize = opts.fontSize || (sub ? 52 : 62);
    ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(text, w / 2, sub ? h * 0.41 : h * 0.52);
    if (sub) {
      ctx.fillStyle = opts.subColor || 'rgba(255,255,255,0.82)';
      ctx.font = `600 ${opts.subSize || 26}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText(sub, w / 2, h * 0.74);
    }
  });
}

export function createAwningTexture(colorA, colorB) {
  const key = `awning_${colorA}_${colorB}`;
  if (cache.has(key)) return cache.get(key);
  const tex = makeCanvas(256, 64, (ctx, w, h) => {
    const stripe = 32;
    for (let x = 0; x < w; x += stripe) {
      ctx.fillStyle = (x / stripe) % 2 === 0 ? colorA : colorB;
      ctx.fillRect(x, 0, stripe, h);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  cache.set(key, tex);
  return tex;
}

export function createNametagTexture(name, role, roleColor = '#2563eb') {
  return makeCanvas(512, 160, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // Pill background
    const drawRoundRect = (x, y, rw, rh, r) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + rw, y, x + rw, y + rh, r);
      ctx.arcTo(x + rw, y + rh, x, y + rh, r);
      ctx.arcTo(x, y + rh, x, y, r);
      ctx.arcTo(x, y, x + rw, y, r);
      ctx.closePath();
    };

    const safeName = (name || 'Citizen').slice(0, 20);
    const safeRole = (role || 'Citizen').slice(0, 18).toUpperCase();

    ctx.font = '800 44px "Plus Jakarta Sans", system-ui, sans-serif';
    const nameW = Math.min(460, Math.max(160, ctx.measureText(safeName).width + 54));
    drawRoundRect((w - nameW) / 2, 18, nameW, 74, 37);
    ctx.fillStyle = 'rgba(17, 24, 39, 0.80)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(safeName, w / 2, 56);

    ctx.font = '700 26px "Plus Jakarta Sans", system-ui, sans-serif';
    const roleW = Math.min(340, Math.max(110, ctx.measureText(safeRole).width + 44));
    drawRoundRect((w - roleW) / 2, 102, roleW, 44, 22);
    ctx.fillStyle = roleColor;
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.fillText(safeRole, w / 2, 125);
  });
}

export function createChalkboardTexture() {
  return makeCanvas(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#244738';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#8b5e3c';
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, w - 18, h - 18);
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = '700 32px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Welcome to Broohevan!', 44, 72);
    ctx.font = '500 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.fillText('• 2 + 2 = 4     • E = mc²', 44, 128);
    ctx.fillText('• Roleplay Respectfully', 44, 174);
    ctx.fillText('• Explore Town Square!', 44, 214);
  });
}
