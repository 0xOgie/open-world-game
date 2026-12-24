// HUD: compass strip, live minimap with dotted route, quest tracker and
// journal, landmark checklist, inventory bar, dialogue box and toasts.

import { WORLD, ISLAND, LANDMARKS, LIGHTHOUSE, VOLCANO } from './world.js';
import { islandPath, roundRectPath } from './draw.js';

const INK = '#2c2418';
const PAPER = 'rgba(255,248,231,0.94)';
const PAPER_EDGE = 'rgba(122,82,48,0.85)';

export function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = 'rgba(30,40,35,0.28)';
  roundRectPath(ctx, x + 3, y + 5, w, h, r); ctx.fill();
  ctx.fillStyle = PAPER;
  roundRectPath(ctx, x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = PAPER_EDGE;
  ctx.lineWidth = 2.4;
  ctx.stroke();
}

export function drawCompass(ctx, camAngle, timeOfDay) {
  const w = 420, x = 640 - w / 2, y = 14;
  panel(ctx, x, y, w, 38, 19);
  const dirs = [['U', 0], ['TL', 45], ['T', 90], ['TG', 135], ['S', 180], ['BD', 225], ['B', 270], ['BL', 315]];
  ctx.save();
  roundRectPath(ctx, x + 6, y + 4, w - 12, 30, 15);
  ctx.clip();
  ctx.textAlign = 'center';
  for (let rep = -1; rep <= 1; rep++) {
    for (const [label, deg] of dirs) {
      let rel = ((deg - camAngle) % 360 + 360) % 360;
      if (rel > 180) rel -= 360;
      const px = 640 + rel * 2.1 + rep * 756;
      if (px < x || px > x + w) continue;
      const major = label.length === 1;
      ctx.fillStyle = label === 'U' ? '#c0392b' : INK;
      ctx.font = major ? 'bold 19px Georgia, serif' : 'bold 13px Georgia, serif';
      ctx.fillText(label, px, y + 26);
      ctx.fillRect(px - 1, y + 30, 2, 6);
    }
  }
  ctx.restore();
  // centre needle + sun/moon dial
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(640, y + 2); ctx.lineTo(634, y - 6); ctx.lineTo(646, y - 6);
  ctx.closePath(); ctx.fill();
  const sunA = ((timeOfDay - 0.18) / 0.6) * Math.PI;
  const isDay = timeOfDay > 0.18 && timeOfDay < 0.78;
  ctx.fillStyle = isDay ? '#f2b134' : '#e8ecf5';
  ctx.beginPath();
  ctx.arc(x + w - 26, y + 19, 9, 0, Math.PI * 2);
  ctx.fill();
  if (!isDay) {
    ctx.fillStyle = PAPER;
    ctx.beginPath(); ctx.arc(x + w - 21, y + 15, 7.5, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.strokeStyle = '#f2b134'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + sunA * 0.2;
      ctx.beginPath();
      ctx.moveTo(x + w - 26 + Math.cos(a) * 12, y + 19 + Math.sin(a) * 12);
      ctx.lineTo(x + w - 26 + Math.cos(a) * 16, y + 19 + Math.sin(a) * 16);
      ctx.stroke();
    }
  }
}

export function drawMinimap(ctx, state, objective) {
  const w = 252, h = 176, x = 1280 - w - 16, y = 14;
  panel(ctx, x, y, w, h, 16);
  const mx = x + 10, my = y + 26, mw = w - 20, mh = h - 36;
  const sx = (wx) => mx + (wx / WORLD.w) * mw;
  const sy = (wy) => my + (wy / WORLD.h) * mh;
  ctx.save();
  roundRectPath(ctx, mx, my, mw, mh, 10);
  ctx.clip();
  ctx.fillStyle = '#57b8c4';
  ctx.fillRect(mx, my, mw, mh);
  // island silhouette (scaled islandPath into the minimap box)
  ctx.save();
  ctx.translate(mx, my);
  ctx.scale(mw / WORLD.w, mh / WORLD.h);
  islandPath(ctx, 1.0);
  ctx.fillStyle = '#f0d69c';
  ctx.fill();
  islandPath(ctx, 0.92);
  ctx.fillStyle = '#69b457';
  ctx.fill();
  // volcano + forest blobs
  ctx.fillStyle = '#8d7a68';
  ctx.beginPath(); ctx.arc(VOLCANO.x, VOLCANO.y, 240, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f0712e';
  ctx.beginPath(); ctx.arc(VOLCANO.x, VOLCANO.y - 240, 60, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(34,105,58,0.8)';
  ctx.beginPath(); ctx.arc(620, 720, 300, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // river
  ctx.strokeStyle = '#37b6c9';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  for (let wy = 280; wy <= 1940; wy += 120) {
    const rx = 1390 + 130 * Math.sin((wy - 200) / 520) + 60 * Math.sin(wy / 210);
    if (wy === 280) ctx.moveTo(sx(rx), sy(wy)); else ctx.lineTo(sx(rx), sy(wy));
  }
  ctx.stroke();
  // dotted route to objective
  if (objective) {
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 3.6;
    ctx.setLineDash([1, 8]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx(state.player.x), sy(state.player.y));
    const midX = (state.player.x + objective.x) / 2;
    ctx.quadraticCurveTo(sx(midX), sy(Math.min(state.player.y, objective.y) - 160), sx(objective.x), sy(objective.y));
    ctx.stroke();
    ctx.setLineDash([]);
    // objective star, pulsing
    const pulse = 1 + Math.sin(state.time * 4) * 0.22;
    ctx.fillStyle = '#f2b134';
    star(ctx, sx(objective.x), sy(objective.y), 9 * pulse, 4.2 * pulse);
    ctx.strokeStyle = '#8a5a10'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  // landmark dots
  for (const lm of LANDMARKS) {
    const found = state.found.has(lm.id);
    ctx.fillStyle = found ? '#fff6e5' : 'rgba(255,246,229,0.45)';
    ctx.beginPath(); ctx.arc(sx(lm.x), sy(lm.y), 4.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(60,80,60,0.8)'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  // lighthouse beam tick
  ctx.fillStyle = '#d94f3d';
  ctx.beginPath(); ctx.arc(sx(LIGHTHOUSE.x), sy(LIGHTHOUSE.y), 4, 0, Math.PI * 2); ctx.fill();
  // NPC dots
  ctx.fillStyle = '#7a4a9e';
  for (const npc of state.npcs) {
    ctx.beginPath(); ctx.arc(sx(npc.x), sy(npc.y), 2.8, 0, Math.PI * 2); ctx.fill();
  }
  // player arrow
  const px = sx(state.player.x), py = sy(state.player.y);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(state.player.heading || 0);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1d6f5f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(9, 0); ctx.lineTo(-6, -5.5); ctx.lineTo(-3, 0); ctx.lineTo(-6, 5.5);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.fillStyle = INK;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('PETA PULAU ARUS', x + 14, y + 19);
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = '#7a5c38';
  ctx.textAlign = 'right';
  ctx.fillText(`${state.found.size}/6 tempat`, x + w - 14, y + 19);
}

export function star(ctx, x, y, r, r2) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r2 : r;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function drawQuestTracker(ctx, quest, stepText, progress) {
  const x = 16, y = 14, w = 316;
  panel(ctx, x, y, w, progress ? 92 : 76, 14);
  ctx.fillStyle = '#b5542d';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('★ MISI UTAMA', x + 16, y + 24);
  ctx.fillStyle = INK;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(quest.title, x + 16, y + 48);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#5b4a33';
  wrapText(ctx, stepText, x + 16, y + 70, w - 32, 19, 1);
  if (progress) {
    const [have, need] = progress;
    ctx.fillStyle = 'rgba(122,82,48,0.25)';
    roundRectPath(ctx, x + 16, y + 76, w - 32, 9, 4.5); ctx.fill();
    ctx.fillStyle = '#e07a2f';
    roundRectPath(ctx, x + 16, y + 76, (w - 32) * Math.min(1, have / need), 9, 4.5); ctx.fill();
  }
}

export function drawQuestLog(ctx, quests, current, stepIdx, inv) {
  const w = 330, x = 16, y = 108;
  panel(ctx, x, y, w, 296, 16);
  ctx.fillStyle = INK;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Jurnal Misi', x + 18, y + 32);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#7a5c38';
  ctx.fillText('Lima misi mengelilingi Pulau Arus', x + 18, y + 52);
  let cy = y + 82;
  quests.forEach((q, i) => {
    const done = i < current;
    const active = i === current;
    ctx.fillStyle = done ? '#2e8b57' : active ? '#e07a2f' : 'rgba(90,74,51,0.45)';
    ctx.beginPath(); ctx.arc(x + 28, cy - 5, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff6e5';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(done ? '✓' : String(i + 1), x + 28, cy);
    ctx.textAlign = 'left';
    ctx.fillStyle = done || active ? INK : 'rgba(90,74,51,0.6)';
    ctx.font = active ? 'bold 16.5px Georgia, serif' : '15.5px Georgia, serif';
    ctx.fillText(q.title, x + 50, cy);
    if (active) {
      ctx.font = '13.5px Georgia, serif';
      ctx.fillStyle = '#5b4a33';
      q.steps.forEach((s, si) => {
        const mark = si < stepIdx ? '✓' : si === stepIdx ? '▸' : '·';
        let label = `${mark} ${s.text}`;
        if (s.count && si === stepIdx) label += ` (${Math.min(inv[s.count[0]], s.count[1])}/${s.count[1]})`;
        ctx.fillText(label, x + 50, cy + 20 + si * 18);
      });
      cy += 20 + q.steps.length * 18;
    }
    cy += 30;
  });
}

export function drawChecklist(ctx, found) {
  const w = 300, x = 1280 - w - 16, y = 204;
  panel(ctx, x, y, w, 252, 16);
  ctx.fillStyle = INK;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Tempat Terkenal', x + 18, y + 32);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#7a5c38';
  ctx.fillText(`Ditemukan ${found.size} dari 6`, x + 18, y + 52);
  LANDMARKS.forEach((lm, i) => {
    const cy = y + 86 + i * 29;
    const has = found.has(lm.id);
    ctx.fillStyle = has ? '#2e8b57' : 'rgba(122,82,48,0.3)';
    roundRectPath(ctx, x + 18, cy - 15, 20, 20, 6); ctx.fill();
    if (has) {
      ctx.strokeStyle = '#fff6e5'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + 22, cy - 5); ctx.lineTo(x + 27, cy); ctx.lineTo(x + 35, cy - 11);
      ctx.stroke();
    }
    ctx.fillStyle = has ? INK : 'rgba(90,74,51,0.55)';
    ctx.font = has ? 'bold 16px Georgia, serif' : '16px Georgia, serif';
    ctx.fillText(has ? lm.name : '???', x + 50, cy);
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = '#b5542d';
    ctx.textAlign = 'right';
    ctx.fillText(lm.icon, x + w - 18, cy);
    ctx.textAlign = 'left';
  });
}

const ITEMS = [
  ['wood', 'Kayu', '#a5713f'],
  ['fish', 'Ikan', '#57b8c4'],
  ['spice', 'Rempah', '#e4572e'],
  ['rope', 'Tali', '#d9c39a'],
];

export function drawInventory(ctx, inv, stamina, boatReady) {
  const w = 430, x = 640 - w / 2, y = 720 - 92;
  panel(ctx, x, y, w, 60, 16);
  ITEMS.forEach(([key, label, col], i) => {
    const cx = x + 52 + i * 96;
    // icon
    ctx.save();
    ctx.translate(cx - 26, y + 30);
    if (key === 'wood') {
      ctx.fillStyle = col;
      ctx.save(); ctx.rotate(-0.5); ctx.fillRect(-13, -4, 26, 8); ctx.restore();
      ctx.save(); ctx.rotate(0.35); ctx.fillRect(-13, -2, 26, 8); ctx.restore();
      ctx.fillStyle = '#e3c493';
      ctx.beginPath(); ctx.arc(11, 3, 4.4, 0, Math.PI * 2); ctx.fill();
    } else if (key === 'fish') {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(0, 0, 14, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(19, -7); ctx.lineTo(19, 7); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(-7, -1.5, 2.2, 0, Math.PI * 2); ctx.fill();
    } else if (key === 'spice') {
      ctx.fillStyle = '#2f9e5f';
      ctx.beginPath(); ctx.ellipse(0, 3, 13, 6, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col;
      for (const [ox, oy] of [[-7, -3], [0, -7], [7, -3], [-3, 1], [4, 1]]) {
        ctx.beginPath(); ctx.arc(ox, oy, 4.4, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      ctx.strokeStyle = col; ctx.lineWidth = 4.4;
      ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = INK;
    ctx.font = 'bold 19px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(String(inv[key]), cx + 2, y + 30);
    ctx.font = '12.5px Georgia, serif';
    ctx.fillStyle = '#7a5c38';
    ctx.fillText(label, cx + 2, y + 47);
  });
  // stamina bar under the hotbar
  ctx.fillStyle = 'rgba(20,40,35,0.55)';
  roundRectPath(ctx, x + 14, y + 64, w - 28, 7, 3.5); ctx.fill();
  ctx.fillStyle = stamina > 28 ? '#7fb069' : '#e4572e';
  roundRectPath(ctx, x + 14, y + 64, (w - 28) * (stamina / 100), 7, 3.5); ctx.fill();
  if (boatReady) {
    ctx.fillStyle = '#1d6f5f';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('⛵ perahu siap', 640, y - 8);
  }
}

export function drawDialogue(ctx, npc, line, lineIdx, lineCount) {
  const w = 760, x = 640 - w / 2, y = 720 - 196;
  panel(ctx, x, y, w, 104, 18);
  // portrait medallion
  ctx.fillStyle = npc.shirt;
  ctx.beginPath(); ctx.arc(x + 56, y + 52, 36, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PAPER_EDGE; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = npc.skin;
  ctx.beginPath(); ctx.arc(x + 56, y + 46, 19, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2c2418';
  ctx.beginPath(); ctx.arc(x + 49, y + 44, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 63, y + 44, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2c2418'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x + 56, y + 52, 7, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  if (npc.hat === 'straw' || npc.hat === 'cap') {
    ctx.fillStyle = npc.hat === 'straw' ? '#e8c96a' : '#33566b';
    ctx.beginPath(); ctx.ellipse(x + 56, y + 32, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
  } else if (npc.hat === 'scarf') {
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.arc(x + 56, y + 42, 20, Math.PI, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#3a2a20';
    ctx.beginPath(); ctx.arc(x + 56, y + 42, 19, Math.PI, Math.PI * 2); ctx.fill();
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = '#b5542d';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(npc.name, x + 112, y + 36);
  const nameW = ctx.measureText(npc.name).width;
  ctx.font = '13.5px Georgia, serif';
  ctx.fillStyle = '#7a5c38';
  ctx.fillText(npc.role, x + 112 + nameW + 12, y + 36);
  ctx.fillStyle = INK;
  ctx.font = '20px Georgia, serif';
  wrapText(ctx, line, x + 112, y + 68, w - 150, 26, 2);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#7a5c38';
  ctx.textAlign = 'right';
  ctx.fillText(lineIdx + 1 < lineCount ? 'E / klik ▸' : 'E / klik untuk tutup', x + w - 18, y + 88);
}

export function drawToasts(ctx, toasts) {
  ctx.textAlign = 'center';
  toasts.forEach((t, i) => {
    const alpha = Math.min(1, t.ttl / 0.6, (t.max - t.ttl) / 0.25 + 0.2);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.font = t.big ? 'bold 30px Georgia, serif' : 'bold 19px Georgia, serif';
    const w = ctx.measureText(t.text).width + 52;
    const x = 640 - w / 2, y = 74 + i * 52;
    panel(ctx, x, y, w, t.big ? 52 : 42, 14);
    ctx.fillStyle = t.big ? '#b5542d' : INK;
    ctx.fillText(t.text, 640, y + (t.big ? 36 : 28));
    ctx.restore();
  });
}

export function drawPickups(ctx, pickups) {
  ctx.textAlign = 'center';
  for (const p of pickups) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, p.ttl / 0.5);
    ctx.font = 'bold 21px Georgia, serif';
    ctx.fillStyle = 'rgba(30,40,35,0.75)';
    const w = ctx.measureText(p.text).width + 30;
    roundRectPath(ctx, p.sx - w / 2, p.sy - 20, w, 34, 17);
    ctx.fill();
    ctx.fillStyle = '#ffe9a3';
    ctx.fillText(p.text, p.sx, p.sy + 4);
    ctx.restore();
  }
}

export function drawPrompt(ctx, sx, sy, text) {
  ctx.font = 'bold 16px Georgia, serif';
  const w = ctx.measureText(text).width + 34;
  ctx.fillStyle = 'rgba(30,40,35,0.82)';
  roundRectPath(ctx, sx - w / 2, sy - 18, w, 34, 17);
  ctx.fill();
  ctx.fillStyle = '#fff6e5';
  ctx.textAlign = 'center';
  ctx.fillText(text, sx, sy + 5);
}

export function drawMarker(ctx, sx, sy, symbol, time, color = '#f2b134') {
  const bounce = Math.sin(time * 3.4) * 4;
  ctx.save();
  ctx.translate(sx, sy + bounce);
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff6e5'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#5b3a1a';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(symbol, 0, 7);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-6, 13); ctx.lineTo(6, 13); ctx.lineTo(0, 24);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function wrapText(ctx, text, x, y, maxW, lineH, maxLines = 3) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lineH);
      lines++;
      if (lines >= maxLines) return;
      line = word;
    } else line = test;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineH);
}

export { ISLAND };
