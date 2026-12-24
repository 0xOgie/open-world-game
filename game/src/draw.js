// All rendering: a pre-rendered painted island (sea, sand, grass, river,
// paths, volcano) plus dynamic sprites — houses, trees, lighthouse, boat —
// drawn fresh each frame so day/night, rain and quest changes show live.

import {
  WORLD, ISLAND, islandEdge, riverX, BRIDGE, HOUSES, STALLS, TREES, TUFTS,
  ROCKS, PATHS, VOLCANO, LIGHTHOUSE, DOCK, LAMPS, mulberry,
} from './world.js';

export function islandPath(ctx, scale = 1) {
  ctx.beginPath();
  for (let i = 0; i <= 140; i++) {
    const ang = (i / 140) * Math.PI * 2;
    const e = islandEdge(ang) * scale;
    const x = ISLAND.cx + Math.cos(ang) * ISLAND.rx * e;
    const y = ISLAND.cy + Math.sin(ang) * ISLAND.ry * e;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function blob(ctx, x, y, r, color, rng) {
  ctx.fillStyle = color;
  ctx.beginPath();
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const ang = (i / n) * Math.PI * 2;
    const rr = r * (0.72 + rng() * 0.5);
    const px = x + Math.cos(ang) * rr;
    const py = y + Math.sin(ang) * rr * 0.72;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

export function makeTerrain() {
  const c = document.createElement('canvas');
  c.width = WORLD.w; c.height = WORLD.h;
  const ctx = c.getContext('2d');
  const rng = mulberry(777);

  // --- sea: deep teal edges to bright turquoise shallows ---
  const sea = ctx.createRadialGradient(ISLAND.cx, ISLAND.cy, 500, ISLAND.cx, ISLAND.cy, 2100);
  sea.addColorStop(0, '#3ec6c0');
  sea.addColorStop(0.55, '#1f9db4');
  sea.addColorStop(1, '#0d5d86');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  // sun sparkles on the water
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 900; i++) {
    const x = rng() * WORLD.w, y = rng() * WORLD.h;
    ctx.fillRect(x, y, 6 + rng() * 16, 1.6);
  }
  // shallow shelf + foam ring
  islandPath(ctx, 1.09);
  ctx.fillStyle = 'rgba(126,231,214,0.55)';
  ctx.fill();
  islandPath(ctx, 1.045);
  ctx.fillStyle = 'rgba(196,246,228,0.65)';
  ctx.fill();

  // --- sand beach ---
  islandPath(ctx, 1.0);
  const sand = ctx.createRadialGradient(ISLAND.cx, ISLAND.cy, 600, ISLAND.cx, ISLAND.cy, 1600);
  sand.addColorStop(0, '#f6dfae');
  sand.addColorStop(1, '#eec98d');
  ctx.fillStyle = sand;
  ctx.fill();
  // wet-sand speckle
  ctx.fillStyle = 'rgba(190,150,90,0.35)';
  for (let i = 0; i < 500; i++) {
    const ang = rng() * Math.PI * 2;
    const e = islandEdge(ang) * (0.93 + rng() * 0.06);
    ctx.beginPath();
    ctx.arc(ISLAND.cx + Math.cos(ang) * ISLAND.rx * e, ISLAND.cy + Math.sin(ang) * ISLAND.ry * e, 2 + rng() * 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- grass heartland, layered greens ---
  islandPath(ctx, 0.925);
  const grass = ctx.createLinearGradient(0, 150, 0, 2050);
  grass.addColorStop(0, '#79c25e');
  grass.addColorStop(0.5, '#5da94e');
  grass.addColorStop(1, '#4c9a4a');
  ctx.fillStyle = grass;
  ctx.fill();
  ctx.save();
  islandPath(ctx, 0.925);
  ctx.clip();
  const greens = ['rgba(140,205,95,0.5)', 'rgba(70,150,70,0.45)', 'rgba(170,220,110,0.4)', 'rgba(52,130,66,0.4)'];
  for (let i = 0; i < 260; i++) {
    blob(ctx, 250 + rng() * 2700, 220 + rng() * 1760, 60 + rng() * 190, greens[i % 4], rng);
  }
  // deep forest floor in the north-west (Hutan Bakau)
  for (let i = 0; i < 46; i++) {
    blob(ctx, 620 + (rng() - 0.5) * 760, 720 + (rng() - 0.5) * 620, 70 + rng() * 130, 'rgba(34,105,58,0.5)', rng);
  }
  // golden meadow around the village
  for (let i = 0; i < 30; i++) {
    blob(ctx, 760 + (rng() - 0.5) * 700, 1520 + (rng() - 0.5) * 520, 60 + rng() * 120, 'rgba(205,220,120,0.42)', rng);
  }
  ctx.restore();

  // --- spice garden terraces (east of the river) ---
  ctx.save();
  ctx.translate(1720, 1180);
  for (let ring = 5; ring >= 1; ring--) {
    ctx.fillStyle = ring % 2 ? '#8a6a42' : '#7a5c38';
    ctx.beginPath();
    ctx.ellipse(0, 0, ring * 56, ring * 40, -0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ring % 2 ? '#6fae4e' : '#5d9c46';
    ctx.beginPath();
    ctx.ellipse(0, -6, ring * 56 - 14, ring * 40 - 12, -0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  // crop rows
  ctx.strokeStyle = 'rgba(46,110,52,0.65)';
  ctx.lineWidth = 5;
  for (let r = -4; r <= 4; r++) {
    ctx.beginPath();
    ctx.ellipse(0, r * 34, 250 - Math.abs(r) * 26, 15, 0, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();

  // --- volcano cone (Gunung Arus) ---
  drawVolcanoBase(ctx);

  // --- river with sandy banks ---
  const riverPath = (offset) => {
    ctx.beginPath();
    for (let y = 250; y <= 1980; y += 40) {
      const x = riverX(y) + offset;
      if (y === 250) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
  };
  ctx.lineCap = 'round';
  riverPath(0); ctx.strokeStyle = '#e8cf9c'; ctx.lineWidth = 128; ctx.stroke();
  riverPath(0); ctx.strokeStyle = '#37b6c9'; ctx.lineWidth = 104; ctx.stroke();
  riverPath(-16); ctx.strokeStyle = 'rgba(190,245,240,0.75)'; ctx.lineWidth = 26; ctx.stroke();
  riverPath(24); ctx.strokeStyle = 'rgba(20,120,160,0.5)'; ctx.lineWidth = 30; ctx.stroke();
  // river mouth foam
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 26; i++) {
    ctx.beginPath();
    ctx.arc(riverX(1930) + (rng() - 0.5) * 190, 1920 + rng() * 90, 5 + rng() * 12, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- dirt paths ---
  for (const path of PATHS) {
    ctx.beginPath();
    path.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.strokeStyle = 'rgba(222,192,138,0.95)';
    ctx.lineWidth = 34;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.strokeStyle = 'rgba(198,164,106,0.8)';
    ctx.lineWidth = 20;
    ctx.stroke();
  }
  // stepping stones / path speckle
  ctx.fillStyle = 'rgba(160,128,84,0.55)';
  for (const path of PATHS) {
    for (let s = 0; s < path.length - 1; s++) {
      const [x1, y1] = path[s], [x2, y2] = path[s + 1];
      const steps = Math.floor(Math.hypot(x2 - x1, y2 - y1) / 46);
      for (let i = 0; i < steps; i++) {
        const t = i / steps;
        ctx.beginPath();
        ctx.arc(x1 + (x2 - x1) * t + (rng() - 0.5) * 16, y1 + (y2 - y1) * t + (rng() - 0.5) * 16, 3 + rng() * 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // --- grass tufts, flowers, beach rocks ---
  for (const t of TUFTS) {
    ctx.strokeStyle = t.flower ? 'rgba(52,130,60,0.9)' : 'rgba(66,150,66,0.8)';
    ctx.lineWidth = 2.2;
    for (let b = -1; b <= 1; b++) {
      ctx.beginPath();
      ctx.moveTo(t.x + b * 3, t.y);
      ctx.quadraticCurveTo(t.x + b * 5, t.y - 7 * t.s, t.x + b * 7, t.y - 11 * t.s);
      ctx.stroke();
    }
    if (t.flower) {
      const cols = ['#ff8fab', '#ffd166', '#ffffff', '#c77dff'];
      ctx.fillStyle = cols[Math.floor(t.hue * 4) % 4];
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(t.x + Math.cos(a) * 3.4, t.y - 12 * t.s + Math.sin(a) * 3.4, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f2b134';
      ctx.beginPath(); ctx.arc(t.x, t.y - 12 * t.s, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  for (const r of ROCKS) drawRock(ctx, r.x, r.y, r.s, r.seed);

  // foam edge on top of sand
  islandPath(ctx, 1.005);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 7;
  ctx.setLineDash([46, 30]);
  ctx.stroke();
  ctx.setLineDash([]);
  islandPath(ctx, 1.03);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 5;
  ctx.setLineDash([70, 52]);
  ctx.stroke();
  ctx.setLineDash([]);

  return c;
}

function drawVolcanoBase(ctx) {
  const { x, y, r } = VOLCANO;
  const rng = mulberry(42);
  // ash apron
  blob(ctx, x, y + 40, r + 90, 'rgba(120,105,92,0.55)', rng);
  // cone with warm/cool sides
  const cone = ctx.createLinearGradient(x - r, y, x + r, y);
  cone.addColorStop(0, '#8d7a68');
  cone.addColorStop(0.45, '#a68b72');
  cone.addColorStop(0.72, '#7c6757');
  cone.addColorStop(1, '#5f4f45');
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(x - r, y + r * 0.78);
  ctx.quadraticCurveTo(x - r * 0.42, y - r * 0.55, x - 58, y - r * 0.86);
  ctx.lineTo(x + 58, y - r * 0.86);
  ctx.quadraticCurveTo(x + r * 0.42, y - r * 0.55, x + r, y + r * 0.78);
  ctx.quadraticCurveTo(x, y + r * 1.02, x - r, y + r * 0.78);
  ctx.closePath();
  ctx.fill();
  // lava streaks
  ctx.strokeStyle = 'rgba(240,110,50,0.85)';
  ctx.lineCap = 'round';
  for (const [off, len, w] of [[-30, 190, 13], [18, 240, 16], [52, 150, 10]]) {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x + off, y - r * 0.84);
    ctx.quadraticCurveTo(x + off * 2.2, y - r * 0.84 + len * 0.55, x + off * 3.1, y - r * 0.84 + len);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,190,80,0.9)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x + 18, y - r * 0.84);
  ctx.quadraticCurveTo(x + 40, y - r * 0.84 + 130, x + 56, y - r * 0.84 + 235);
  ctx.stroke();
  // crater
  ctx.fillStyle = '#4a3a32';
  ctx.beginPath(); ctx.ellipse(x, y - r * 0.86, 62, 20, 0, 0, Math.PI * 2); ctx.fill();
  const lava = ctx.createRadialGradient(x, y - r * 0.86, 4, x, y - r * 0.86, 52);
  lava.addColorStop(0, '#ffd166');
  lava.addColorStop(0.55, '#f0712e');
  lava.addColorStop(1, '#c23b22');
  ctx.fillStyle = lava;
  ctx.beginPath(); ctx.ellipse(x, y - r * 0.86, 50, 15, 0, 0, Math.PI * 2); ctx.fill();
}

export function drawRock(ctx, x, y, s, seed) {
  ctx.fillStyle = 'rgba(30,50,60,0.22)';
  ctx.beginPath(); ctx.ellipse(x + 4, y + 6 * s, 20 * s, 7 * s, 0, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createLinearGradient(x, y - 26 * s, x, y + 8 * s);
  g.addColorStop(0, '#aebfc4');
  g.addColorStop(1, '#6f858d');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - 20 * s, y + 6 * s);
  ctx.lineTo(x - 12 * s, y - 14 * s - (seed % 5));
  ctx.lineTo(x + 2 * s, y - 24 * s);
  ctx.lineTo(x + 16 * s, y - 10 * s);
  ctx.lineTo(x + 20 * s, y + 6 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(x - 12 * s, y - 14 * s); ctx.lineTo(x + 2 * s, y - 24 * s); ctx.lineTo(x + 4 * s, y - 6 * s); ctx.lineTo(x - 6 * s, y - 4 * s);
  ctx.closePath(); ctx.fill();
}

export function drawTree(ctx, t, time) {
  if (t.gone > 0) {
    // stump while regrowing
    ctx.fillStyle = '#8a6242';
    ctx.beginPath(); ctx.ellipse(t.x, t.y, 11, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c9a06c';
    ctx.beginPath(); ctx.ellipse(t.x, t.y - 3, 9, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    return;
  }
  const sway = Math.sin(time * 1.1 + t.seed * 3) * 2.2;
  const s = t.s;
  ctx.fillStyle = 'rgba(20,45,30,0.26)';
  ctx.beginPath(); ctx.ellipse(t.x + 8 * s, t.y + 4, 26 * s, 9 * s, 0, 0, Math.PI * 2); ctx.fill();

  if (t.kind === 'palm') {
    ctx.strokeStyle = '#8a6242';
    ctx.lineWidth = 7 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(t.x, t.y);
    ctx.quadraticCurveTo(t.x + 6 * s, t.y - 34 * s, t.x + 16 * s + sway, t.y - 62 * s);
    ctx.stroke();
    const tx = t.x + 16 * s + sway, ty = t.y - 62 * s;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + t.seed;
      ctx.strokeStyle = i % 2 ? '#2f9e5f' : '#3cb56b';
      ctx.lineWidth = 5.5 * s;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.quadraticCurveTo(tx + Math.cos(a) * 30 * s, ty + Math.sin(a) * 14 * s - 12 * s,
        tx + Math.cos(a) * 46 * s, ty + Math.sin(a) * 22 * s + 8 * s);
      ctx.stroke();
    }
    ctx.fillStyle = '#7a5230';
    ctx.beginPath(); ctx.arc(tx - 4, ty + 5, 5 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(tx + 5, ty + 6, 4.4 * s, 0, Math.PI * 2); ctx.fill();
    return;
  }

  // trunk
  ctx.fillStyle = t.kind === 'mangrove' ? '#5d4630' : '#7a5230';
  ctx.fillRect(t.x - 4.5 * s, t.y - 30 * s, 9 * s, 30 * s);
  if (t.kind === 'mangrove') {
    ctx.strokeStyle = '#5d4630';
    ctx.lineWidth = 3.4 * s;
    for (const d of [-14, -7, 7, 14]) {
      ctx.beginPath();
      ctx.moveTo(t.x, t.y - 16 * s);
      ctx.lineTo(t.x + d * s, t.y + 2);
      ctx.stroke();
    }
  }
  if (t.kind === 'pine') {
    const layers = [[34, -26], [27, -48], [19, -68]];
    layers.forEach(([w, oy], i) => {
      ctx.fillStyle = ['#2c7a4b', '#35955a', '#43ad6a'][i];
      ctx.beginPath();
      ctx.moveTo(t.x - w * s + sway * 0.4, t.y + oy * s);
      ctx.lineTo(t.x + sway, t.y + (oy - 34) * s);
      ctx.lineTo(t.x + w * s + sway * 0.4, t.y + oy * s);
      ctx.closePath(); ctx.fill();
    });
    return;
  }
  // round / mangrove canopy: layered blobs with fruit dots
  const cy = t.y - 52 * s;
  const blobs = [
    [0, 0, 34, '#2e8b57'], [-24, 10, 25, '#35955a'], [24, 10, 26, '#2c7a4b'],
    [-8, -16, 26, '#43ad6a'], [14, -13, 22, '#3cb56b'],
  ];
  for (const [ox, oy, r, col] of blobs) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(t.x + ox * s + sway * (oy === 0 ? 0.5 : 1), cy + oy * s, r * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,235,160,0.5)';
  ctx.beginPath(); ctx.arc(t.x - 12 * s + sway, cy - 20 * s, 13 * s, 0, Math.PI * 2); ctx.fill();
  if (t.harvest) {
    // gentle sparkle marks a choppable tree
    const tw = 0.5 + 0.5 * Math.sin(time * 3 + t.seed * 5);
    ctx.fillStyle = `rgba(255,230,150,${0.35 + tw * 0.5})`;
    const sx = t.x + 20 * s, sy = cy - 26 * s;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 7); ctx.lineTo(sx + 2.4, sy - 2.4); ctx.lineTo(sx + 7, sy);
    ctx.lineTo(sx + 2.4, sy + 2.4); ctx.lineTo(sx, sy + 7); ctx.lineTo(sx - 2.4, sy + 2.4);
    ctx.lineTo(sx - 7, sy); ctx.lineTo(sx - 2.4, sy - 2.4);
    ctx.closePath(); ctx.fill();
  }
}

export function drawHouse(ctx, h, night) {
  const { x, y, w, h: hh } = h;
  ctx.fillStyle = 'rgba(20,45,30,0.25)';
  ctx.beginPath(); ctx.ellipse(x + 8, y + hh / 2 + 4, w * 0.58, 14, 0, 0, Math.PI * 2); ctx.fill();
  // walls
  ctx.fillStyle = h.wall;
  ctx.fillRect(x - w / 2, y - hh / 2 + 16, w, hh - 16);
  ctx.fillStyle = 'rgba(160,120,70,0.35)';
  ctx.fillRect(x - w / 2, y + hh / 2 - 12, w, 12);
  // timber frame
  ctx.strokeStyle = 'rgba(120,82,48,0.8)';
  ctx.lineWidth = 4;
  ctx.strokeRect(x - w / 2 + 2, y - hh / 2 + 18, w - 4, hh - 20);
  // thatch roof with ridge
  const roof = ctx.createLinearGradient(x, y - hh / 2 - 44, x, y - hh / 2 + 24);
  roof.addColorStop(0, h.roof);
  roof.addColorStop(1, shade(h.roof, -38));
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 16, y - hh / 2 + 22);
  ctx.lineTo(x, y - hh / 2 - 46);
  ctx.lineTo(x + w / 2 + 16, y - hh / 2 + 22);
  ctx.quadraticCurveTo(x, y - hh / 2 + 36, x - w / 2 - 16, y - hh / 2 + 22);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 4, y - hh / 2 - 42);
    ctx.lineTo(x + i * (w / 6.4), y - hh / 2 + 24);
    ctx.stroke();
  }
  // door + windows (warm at night)
  ctx.fillStyle = '#7a4a2a';
  roundRectPath(ctx, x - 13, y + hh / 2 - 46, 26, 46, 10);
  ctx.fill();
  ctx.fillStyle = '#f2b134';
  ctx.beginPath(); ctx.arc(x + 7, y + hh / 2 - 22, 2.6, 0, Math.PI * 2); ctx.fill();
  const win = night > 0.35 ? '#ffd97a' : '#bfe6ef';
  for (const dx of [-w / 2 + 16, w / 2 - 36]) {
    ctx.fillStyle = win;
    ctx.fillRect(x + dx, y - 2, 20, 22);
    ctx.strokeStyle = '#7a4a2a';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + dx, y - 2, 20, 22);
    ctx.beginPath();
    ctx.moveTo(x + dx + 10, y - 2); ctx.lineTo(x + dx + 10, y + 20);
    ctx.stroke();
    if (night > 0.35) {
      const glow = ctx.createRadialGradient(x + dx + 10, y + 9, 4, x + dx + 10, y + 9, 46);
      glow.addColorStop(0, 'rgba(255,205,110,0.4)');
      glow.addColorStop(1, 'rgba(255,205,110,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(x + dx + 10, y + 9, 46, 0, Math.PI * 2); ctx.fill();
    }
  }
  // flower box
  ctx.fillStyle = '#c65d2e';
  ctx.fillRect(x - w / 2 + 12, y + 22, 28, 8);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = ['#ff8fab', '#ffd166', '#ff6b6b', '#ffffff'][i];
    ctx.beginPath(); ctx.arc(x - w / 2 + 17 + i * 7, y + 20, 3.4, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawStall(ctx, st, time) {
  const { x, y } = st;
  ctx.fillStyle = 'rgba(20,45,30,0.25)';
  ctx.beginPath(); ctx.ellipse(x + 5, y + 34, 52, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 5;
  for (const dx of [-42, 42]) {
    ctx.beginPath(); ctx.moveTo(x + dx, y - 26); ctx.lineTo(x + dx, y + 32); ctx.stroke();
  }
  // counter + goods
  ctx.fillStyle = '#a5713f';
  ctx.fillRect(x - 48, y + 6, 96, 26);
  ctx.fillStyle = '#8a5a30';
  ctx.fillRect(x - 48, y + 6, 96, 7);
  const cols = [st.goods, '#ff8fab', '#7fb069', '#f2b134', '#e4572e'];
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = '#c98d54';
    ctx.fillRect(x - 42 + i * 18, y - 6, 15, 12);
    ctx.fillStyle = cols[i];
    for (let j = 0; j < 3; j++) {
      ctx.beginPath(); ctx.arc(x - 38 + i * 18 + j * 5, y - 8 - (j % 2) * 4, 3.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  // striped awning, fluttering
  const flut = Math.sin(time * 3 + x) * 2;
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#fff6e5' : st.awning;
    ctx.beginPath();
    const x0 = x - 56 + i * 18.6;
    ctx.moveTo(x0, y - 24 + flut);
    ctx.lineTo(x0 + 18.6, y - 24 + flut);
    ctx.lineTo(x0 + 22, y - 44);
    ctx.lineTo(x0 + 4, y - 44);
    ctx.closePath(); ctx.fill();
  }
}

export function drawBridge(ctx, repaired, time) {
  const { x, y, w } = BRIDGE;
  // posts
  ctx.fillStyle = '#6e4c2e';
  for (const dx of [-w / 2 + 12, -30, 30, w / 2 - 12]) {
    ctx.fillRect(x + dx - 5, y - 30, 10, 66);
  }
  if (!repaired) {
    // broken: two stubs and tilted planks in the current
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(x + side * (w / 2 - 26), y);
      ctx.rotate(side * 0.1);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 ? '#a5713f' : '#96652f';
        ctx.fillRect(-26, -30 + i * 16, 52, 13);
      }
      ctx.restore();
    }
    ctx.save();
    ctx.translate(x + 6, y + 16 + Math.sin(time * 1.6) * 3);
    ctx.rotate(0.5);
    ctx.fillStyle = '#8a5a30';
    ctx.fillRect(-34, -7, 68, 13);
    ctx.restore();
    // warning sign
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(x - w / 2 - 34, y - 44, 6, 44);
    ctx.fillStyle = '#f2b134';
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 31, y - 72);
    ctx.lineTo(x - w / 2 - 14, y - 44);
    ctx.lineTo(x - w / 2 - 48, y - 44);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5b3a1a';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', x - w / 2 - 31, y - 48);
    return;
  }
  // repaired: full plank deck + rope rails
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#b07c44' : '#9c6a36';
    ctx.fillRect(x - w / 2, y - 34 + i * 15, w, 13);
  }
  ctx.strokeStyle = 'rgba(90,60,30,0.5)';
  ctx.lineWidth = 2;
  for (let dx = -w / 2 + 22; dx < w / 2; dx += 30) {
    ctx.beginPath(); ctx.moveTo(x + dx, y - 34); ctx.lineTo(x + dx, y + 38); ctx.stroke();
  }
  for (const side of [-1, 1]) {
    ctx.strokeStyle = '#d9c39a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y + side * 40);
    ctx.quadraticCurveTo(x, y + side * 50, x + w / 2, y + side * 40);
    ctx.stroke();
    ctx.fillStyle = '#7a5230';
    for (const dx of [-w / 2 + 6, 0, w / 2 - 6]) ctx.fillRect(x + dx - 3, y + side * 40 - 12, 6, 24);
  }
}

export function drawDock(ctx) {
  const { x, y } = DOCK;
  ctx.fillStyle = 'rgba(10,60,80,0.3)';
  ctx.fillRect(x - 130, y + 8, 270, 60);
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#a5713f' : '#96652f';
    ctx.fillRect(x - 128 + i * 30, y - 16, 27, 52);
  }
  ctx.fillStyle = '#6e4c2e';
  for (const dx of [-120, -40, 40, 122]) {
    ctx.beginPath(); ctx.arc(x + dx, y + 40, 8, 0, Math.PI * 2); ctx.fill();
  }
  // crates, barrels, fishing net
  ctx.fillStyle = '#c98d54';
  ctx.fillRect(x + 74, y - 44, 30, 30);
  ctx.strokeStyle = '#8a5a30'; ctx.lineWidth = 3;
  ctx.strokeRect(x + 74, y - 44, 30, 30);
  ctx.beginPath(); ctx.moveTo(x + 74, y - 44); ctx.lineTo(x + 104, y - 14); ctx.stroke();
  ctx.fillStyle = '#8a5a30';
  ctx.beginPath(); ctx.ellipse(x + 118, y - 26, 13, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(240,240,220,0.75)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(x - 116 + i * 13, y - 52);
    ctx.quadraticCurveTo(x - 110 + i * 13, y - 30, x - 116 + i * 13, y - 14);
    ctx.stroke();
  }
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x - 122, y - 56); ctx.lineTo(x - 58, y - 56); ctx.stroke();
}

export function drawBoat(ctx, boat, time) {
  const bob = Math.sin(time * 1.8 + boat.x * 0.01) * 2.4;
  ctx.save();
  ctx.translate(boat.x, boat.y + bob);
  ctx.rotate(Math.sin(time * 1.3) * 0.03 + (boat.angle || 0) * 0.12);
  ctx.scale(boat.face || 1, 1);
  // wake / foam
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.ellipse(-6, 16, 52, 9, 0, 0, Math.PI * 2); ctx.fill();
  // hull
  const hull = ctx.createLinearGradient(0, -14, 0, 22);
  hull.addColorStop(0, '#c65d2e');
  hull.addColorStop(1, '#8f3f1d');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(-52, -8);
  ctx.quadraticCurveTo(-40, 20, 0, 22);
  ctx.quadraticCurveTo(44, 20, 58, -14);
  ctx.lineTo(44, -16);
  ctx.quadraticCurveTo(0, -4, -40, -14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e9c46a';
  ctx.fillRect(-46, -15, 98, 6);
  // mast + striped sail
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(2, -12); ctx.lineTo(2, -92); ctx.stroke();
  const billow = Math.sin(time * 2.2) * 4;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? '#fff6e5' : '#15917b';
    ctx.beginPath();
    const t0 = i / 4, t1 = (i + 1) / 4;
    ctx.moveTo(4, -90 + t0 * 72);
    ctx.quadraticCurveTo(34 + billow, -90 + (t0 + t1) * 36, 4 + (t1) * 6, -90 + t1 * 72);
    ctx.lineTo(4, -90 + t1 * 72);
    ctx.closePath(); ctx.fill();
  }
  // flag
  ctx.fillStyle = '#e4572e';
  ctx.beginPath();
  ctx.moveTo(2, -92); ctx.lineTo(24 + billow, -87); ctx.lineTo(2, -81);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawLighthouse(ctx, time, lit, night) {
  const { x, y } = LIGHTHOUSE;
  // rocky point
  drawRock(ctx, x - 56, y + 66, 1.7, 3);
  drawRock(ctx, x + 62, y + 72, 1.4, 6);
  drawRock(ctx, x + 6, y + 84, 1.9, 1);
  ctx.fillStyle = 'rgba(20,45,30,0.3)';
  ctx.beginPath(); ctx.ellipse(x + 14, y + 78, 62, 15, 0, 0, Math.PI * 2); ctx.fill();
  // tapered striped tower
  const topY = y - 196, botY = y + 72;
  const stripes = ['#f7f2e7', '#d94f3d', '#f7f2e7', '#d94f3d', '#f7f2e7'];
  stripes.forEach((col, i) => {
    const t0 = i / stripes.length, t1 = (i + 1) / stripes.length;
    const w0 = 30 + t0 * 22, w1 = 30 + t1 * 22;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x - w0, topY + t0 * (botY - topY));
    ctx.lineTo(x + w0, topY + t0 * (botY - topY));
    ctx.lineTo(x + w1, topY + t1 * (botY - topY));
    ctx.lineTo(x - w1, topY + t1 * (botY - topY));
    ctx.closePath(); ctx.fill();
  });
  ctx.fillStyle = 'rgba(0,0,0,0.13)';
  ctx.beginPath();
  ctx.moveTo(x + 8, topY); ctx.lineTo(x + 30, topY); ctx.lineTo(x + 52, botY); ctx.lineTo(x + 18, botY);
  ctx.closePath(); ctx.fill();
  // door + windows
  ctx.fillStyle = '#4a3a32';
  roundRectPath(ctx, x - 12, botY - 44, 24, 44, 10); ctx.fill();
  for (const wy of [topY + 70, topY + 150]) {
    ctx.fillStyle = night > 0.35 ? '#ffd97a' : '#33566b';
    ctx.fillRect(x - 7, wy, 14, 18);
    ctx.strokeStyle = '#4a3a32'; ctx.lineWidth = 2.4;
    ctx.strokeRect(x - 7, wy, 14, 18);
  }
  // gallery + lamp room
  ctx.fillStyle = '#33566b';
  ctx.fillRect(x - 40, topY - 12, 80, 12);
  for (let i = 0; i < 7; i++) ctx.fillRect(x - 38 + i * 12, topY - 26, 3.4, 15);
  ctx.fillRect(x - 40, topY - 28, 80, 4);
  const lampGlow = lit ? 1 : 0.25;
  ctx.fillStyle = lit ? '#ffe9a3' : '#9fc6d4';
  ctx.fillRect(x - 19, topY - 62, 38, 36);
  ctx.strokeStyle = '#33566b'; ctx.lineWidth = 4;
  ctx.strokeRect(x - 19, topY - 62, 38, 36);
  ctx.beginPath(); ctx.moveTo(x, topY - 62); ctx.lineTo(x, topY - 26); ctx.stroke();
  // roof
  ctx.fillStyle = '#d94f3d';
  ctx.beginPath();
  ctx.moveTo(x - 28, topY - 62);
  ctx.lineTo(x, topY - 96);
  ctx.lineTo(x + 28, topY - 62);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2b134';
  ctx.beginPath(); ctx.arc(x, topY - 98, 5, 0, Math.PI * 2); ctx.fill();

  if (lit && night > 0.12) {
    // sweeping beam
    const ang = time * 0.55;
    for (const dir of [0, Math.PI]) {
      const a = ang + dir;
      const grad = ctx.createLinearGradient(x, topY - 44, x + Math.cos(a) * 720, topY - 44 + Math.sin(a) * 720);
      grad.addColorStop(0, `rgba(255,236,170,${0.5 * night})`);
      grad.addColorStop(1, 'rgba(255,236,170,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x, topY - 44);
      ctx.lineTo(x + Math.cos(a - 0.09) * 720, topY - 44 + Math.sin(a - 0.09) * 720);
      ctx.lineTo(x + Math.cos(a + 0.09) * 720, topY - 44 + Math.sin(a + 0.09) * 720);
      ctx.closePath(); ctx.fill();
    }
    const halo = ctx.createRadialGradient(x, topY - 44, 6, x, topY - 44, 130);
    halo.addColorStop(0, `rgba(255,230,160,${0.65 * night * lampGlow})`);
    halo.addColorStop(1, 'rgba(255,230,160,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(x, topY - 44, 130, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawSpice(ctx, sp, time) {
  if (sp.taken > 0) return;
  const cols = { cabai: '#e4572e', kunyit: '#f2b134', pala: '#c94f6d', cengkeh: '#8a5a30' };
  ctx.fillStyle = 'rgba(20,45,30,0.25)';
  ctx.beginPath(); ctx.ellipse(sp.x, sp.y + 4, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + sp.seed;
    ctx.strokeStyle = i % 2 ? '#2f9e5f' : '#43ad6a';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(sp.x, sp.y);
    ctx.quadraticCurveTo(sp.x + Math.cos(a) * 12, sp.y - 12, sp.x + Math.cos(a) * 19, sp.y - 18 - Math.sin(time * 2 + i) * 2);
    ctx.stroke();
  }
  ctx.fillStyle = cols[sp.kind];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.15 + sp.seed;
    ctx.beginPath();
    ctx.arc(sp.x + Math.cos(a) * 12, sp.y - 14 + Math.sin(a) * 6, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
  const tw = 0.5 + 0.5 * Math.sin(time * 3.4 + sp.seed * 4);
  ctx.fillStyle = `rgba(255,240,180,${0.4 + tw * 0.55})`;
  ctx.beginPath(); ctx.arc(sp.x + 14, sp.y - 30, 3 + tw * 2, 0, Math.PI * 2); ctx.fill();
}

export function drawLamps(ctx, night, time) {
  for (const [x, y] of LAMPS) {
    ctx.strokeStyle = '#4a3a32';
    ctx.lineWidth = 4.4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 44); ctx.stroke();
    ctx.fillStyle = night > 0.3 ? '#ffd97a' : '#d9e6ea';
    roundRectPath(ctx, x - 7, y - 58, 14, 16, 4); ctx.fill();
    ctx.strokeStyle = '#4a3a32'; ctx.lineWidth = 2.2;
    ctx.stroke();
    if (night > 0.25) {
      const flicker = 0.9 + Math.sin(time * 7 + x) * 0.1;
      const glow = ctx.createRadialGradient(x, y - 50, 4, x, y - 50, 74 * flicker);
      glow.addColorStop(0, `rgba(255,205,110,${0.42 * night})`);
      glow.addColorStop(1, 'rgba(255,205,110,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(x, y - 50, 74 * flicker, 0, Math.PI * 2); ctx.fill();
    }
  }
}

export function drawVolcanoSmoke(ctx, time, night) {
  const { x, y, r } = VOLCANO;
  for (let i = 0; i < 7; i++) {
    const phase = ((time * 0.14 + i / 7) % 1);
    const px = x + phase * 130 + Math.sin(time + i * 2) * 10;
    const py = y - r * 0.9 - phase * 150;
    const rad = 18 + phase * 52;
    ctx.fillStyle = `rgba(240,240,245,${(1 - phase) * (night > 0.5 ? 0.22 : 0.5)})`;
    ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(px + rad * 0.6, py + 6, rad * 0.7, 0, Math.PI * 2); ctx.fill();
  }
  if (night > 0.3) {
    const glow = ctx.createRadialGradient(x, y - r * 0.86, 8, x, y - r * 0.86, 190);
    glow.addColorStop(0, `rgba(255,130,50,${0.4 * night})`);
    glow.addColorStop(1, 'rgba(255,130,50,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y - r * 0.86, 190, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawBuoy(ctx, x, y, time) {
  const bob = Math.sin(time * 2.2) * 3;
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.ellipse(x, y + 12, 30, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d94f3d';
  ctx.beginPath();
  ctx.moveTo(x - 16, y + 10 + bob); ctx.lineTo(x, y - 30 + bob); ctx.lineTo(x + 16, y + 10 + bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff6e5';
  ctx.fillRect(x - 10, y - 8 + bob, 20, 8);
  const blink = Math.sin(time * 3.2) > 0.3;
  ctx.fillStyle = blink ? '#ffe9a3' : '#b5542d';
  ctx.beginPath(); ctx.arc(x, y - 34 + bob, 5.5, 0, Math.PI * 2); ctx.fill();
}

// Day/night: t in [0,1), 0.3 = morning. Returns darkness 0..1 + warm tint.
export function daylight(t) {
  // sun height curve; night roughly t in [0.78..1] U [0..0.18]
  const sun = Math.sin(((t - 0.18) / 0.6) * Math.PI);
  const dark = Math.max(0, Math.min(1, 1 - (sun + 0.25) / 0.75));
  const dusk = Math.max(0, 1 - Math.abs(sun) * 3.2);
  return { dark: dark * 0.82, dusk, sun };
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt));
  return `rgb(${r},${g},${b})`;
}

export function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export { TREES };
