// Pulau Arus — main loop and game state. A seamless top-down island:
// walk anywhere, talk to villagers, gather, craft a boat, sail the coast
// and light the lighthouse, under a turning day/night sky.

import {
  WORLD, LANDMARKS, HOUSES, STALLS, TREES, WOOD_TREES, SPICES, NPC_DEFS,
  BRIDGE, DOCK, LIGHTHOUSE, VOLCANO, BUOY, isLand, landDist, inRiver, onBridge, mulberry,
} from './world.js';
import {
  makeTerrain, drawTree, drawHouse, drawStall, drawBridge, drawDock, drawBoat,
  drawLighthouse, drawSpice, drawLamps, drawVolcanoSmoke, drawBuoy, daylight,
  roundRectPath,
} from './draw.js';
import { makePlayer, makeNpcs, updateNpc, drawActor } from './actors.js';
import { QUESTS, DIALOGUE } from './quests.js';
import { initInput, moveVector, sprinting, consumePress, endFrame, keys, mouse } from './input.js';
import { initAudio, toggleMute, isMuted, sfx } from './audio.js';
import {
  panel, drawCompass, drawMinimap, drawQuestTracker, drawQuestLog, drawChecklist,
  drawInventory, drawDialogue, drawToasts, drawPickups, drawPrompt, drawMarker, star,
} from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const terrain = makeTerrain();

const state = {
  screen: 'title',
  time: 0,
  timeOfDay: 0.34,
  elapsed: 0,
  player: makePlayer(),
  npcs: makeNpcs(NPC_DEFS),
  inv: { wood: 0, fish: 0, spice: 0, rope: 0 },
  questIdx: 0,
  stepIdx: 0,
  bridgeRepaired: false,
  boat: { built: false, x: 420, y: 1905, face: 1, angle: 0 },
  lighthouseLit: false,
  found: new Set(),
  dialogue: null,
  toasts: [],
  pickups: [],
  particles: [],
  cam: { x: 1600, y: 1080, zoom: 0.37, targetZoom: 0.37 },
  moveTarget: null,
  showLog: false,
  showList: false,
  rain: { active: false, timer: 55, left: 0 },
  clouds: [],
  birds: [],
  winTimer: 0,
  frozen: false,
  interactCooldown: 0,
  stepSound: 0,
};

{
  const rng = mulberry(99);
  for (let i = 0; i < 16; i++) {
    state.clouds.push({ x: rng() * WORLD.w, y: rng() * WORLD.h, s: 0.7 + rng() * 1.1, v: 9 + rng() * 14 });
  }
  for (let i = 0; i < 7; i++) {
    state.birds.push({ x: rng() * WORLD.w, y: 300 + rng() * 900, v: 55 + rng() * 40, ph: rng() * 9 });
  }
}

initInput(canvas, () => initAudio());
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (state.screen !== 'play') return;
  state.cam.targetZoom = Math.max(0.36, Math.min(1.35, state.cam.targetZoom * (e.deltaY < 0 ? 1.12 : 0.89)));
}, { passive: false });

const npcById = (id) => state.npcs.find((n) => n.id === id);
const quest = () => QUESTS[state.questIdx];
const step = () => quest()?.steps[state.stepIdx];

function objectivePos() {
  const s = step();
  if (!s) return null;
  if (s.target.npc) {
    const n = npcById(s.target.npc);
    return { x: n.x, y: n.y - 10, npc: n };
  }
  return { x: s.target.x, y: s.target.y };
}

function toast(text, big = false) {
  state.toasts.push({ text, big, ttl: big ? 3.6 : 2.8, max: big ? 3.6 : 2.8 });
  if (state.toasts.length > 3) state.toasts.shift();
}

function pickup(text, wx, wy) {
  state.pickups.push({ text, wx, wy, ttl: 1.9, sx: 0, sy: 0 });
}

function burst(wx, wy, colors, n = 26, speed = 150) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.85);
    state.particles.push({
      x: wx, y: wy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90,
      ttl: 0.9 + Math.random() * 0.7, color: colors[i % colors.length], r: 3 + Math.random() * 4,
    });
  }
}

function completeQuest() {
  const q = quest();
  sfx.questDone();
  toast(`Misi selesai: ${q.title}`, true);
  burst(state.player.x, state.player.y - 40, ['#ffd166', '#7fb069', '#ff8fab', '#57b8c4'], 34);
  state.questIdx++;
  state.stepIdx = 0;
}

function advanceStep() {
  state.stepIdx++;
  sfx.pickup();
}

// ---------- dialogue ----------
function openDialogue(npc, lines, onDone) {
  state.dialogue = { npc, lines, idx: 0, onDone };
  npc.face = state.player.x >= npc.x ? 1 : -1;
  sfx.talk();
}

function talkTo(npc) {
  const q = state.questIdx, s = state.stepIdx;
  const D = DIALOGUE[npc.id];
  if (npc.id === 'raka' && q === 0 && s === 0) {
    openDialogue(npc, D.start, () => {
      state.inv.fish += 3;
      pickup('+3 Ikan', state.player.x, state.player.y - 70);
      advanceStep();
    });
  } else if (npc.id === 'sari' && q === 0 && s === 1) {
    openDialogue(npc, D.start, () => {
      state.inv.fish = Math.max(0, state.inv.fish - 3);
      completeQuest();
    });
  } else if (npc.id === 'luma' && q === 2 && s === 0) {
    openDialogue(npc, D.start, () => advanceStep());
  } else if (npc.id === 'luma' && q === 2 && s === 2) {
    openDialogue(npc, D.done, () => {
      state.inv.spice = Math.max(0, state.inv.spice - 5);
      if (!state.inv.rope) { state.inv.rope += 1; pickup('+1 Tali', state.player.x, state.player.y - 70); }
      completeQuest();
    });
  } else if (npc.id === 'dara' && q === 4 && s === 0) {
    openDialogue(npc, D.start, () => advanceStep());
  } else if (npc.id === 'bimo' && q === 3) {
    openDialogue(npc, s === 0 ? D.start : D.waiting, null);
  } else {
    const giverDone = QUESTS.findIndex((qq) => qq.giver === npc.id) < q;
    openDialogue(npc, giverDone ? D.done : D.waiting, null);
  }
}

// ---------- collision ----------
function blockedOnFoot(x, y) {
  if (x < 60 || y < 60 || x > WORLD.w - 60 || y > WORLD.h - 60) return true;
  if (landDist(x, y) > 0.985) return true;
  if (inRiver(x, y) && !(state.bridgeRepaired && onBridge(x, y))) return true;
  if (Math.hypot(x - VOLCANO.x, y - VOLCANO.y + 240) < 105) return true;
  if (Math.hypot(x - LIGHTHOUSE.x, y - LIGHTHOUSE.y - 60) < 44) return true;
  for (const h of HOUSES) {
    if (Math.abs(x - h.x) < h.w / 2 + 8 && Math.abs(y - h.y) < h.h / 2 + 4 && y > h.y - h.h / 2 - 6) return true;
  }
  for (const t of TREES) {
    if (t.gone > 0) continue;
    if (Math.abs(x - t.x) < 20 && Math.abs(y - t.y) < 20 && Math.hypot(x - t.x, y - t.y) < 15) return true;
  }
  return false;
}

function tryMove(actor, dx, dy, inBoat) {
  const test = inBoat
    ? (x, y) => x < 50 || y < 50 || x > WORLD.w - 50 || y > WORLD.h - 50 || landDist(x, y) < 0.93
    : blockedOnFoot;
  if (!test(actor.x + dx, actor.y)) actor.x += dx;
  if (!test(actor.x, actor.y + dy)) actor.y += dy;
}

// ---------- interaction ----------
function nearestInteract() {
  const p = state.player;
  const near = (x, y, r) => Math.hypot(p.x - x, p.y - y) < r;
  if (p.inBoat) {
    if (landDist(p.x, p.y) < 1.12) return { kind: 'exitBoat', label: 'E — Turun ke pantai' };
    return null;
  }
  // quest-critical spots first
  if (state.questIdx === 1 && state.stepIdx === 1 && near(BRIDGE.x - 120, BRIDGE.y, 110)) {
    return { kind: 'bridge', label: state.inv.wood >= 6 ? 'E — Perbaiki jembatan (6 kayu)' : `Butuh 6 kayu (${state.inv.wood}/6)` };
  }
  if (state.questIdx === 3 && state.stepIdx === 1 && near(DOCK.x + 70, DOCK.y - 30, 130)) {
    return { kind: 'craft', label: state.inv.rope ? 'E — Rakit perahu (4 kayu + tali)' : 'Butuh tali dari Nenek Luma' };
  }
  if (state.questIdx === 4 && state.stepIdx === 1 && !state.lighthouseLit && near(LIGHTHOUSE.x, LIGHTHOUSE.y + 80, 130)) {
    return { kind: 'light', label: 'E — Nyalakan Mercusuar' };
  }
  if (state.boat.built && near(state.boat.x, state.boat.y, 105)) {
    return { kind: 'enterBoat', label: 'E — Naik perahu' };
  }
  for (const npc of state.npcs) {
    if (near(npc.x, npc.y, 78)) return { kind: 'talk', npc, label: `E — Bicara dengan ${npc.name}` };
  }
  for (const sp of SPICES) {
    if (sp.taken <= 0 && near(sp.x, sp.y, 62)) return { kind: 'spice', sp, label: `E — Petik ${sp.kind}` };
  }
  let best = null, bestD = 76;
  for (const t of WOOD_TREES) {
    if (t.gone > 0) continue;
    const d = Math.hypot(p.x - t.x, p.y - t.y);
    if (d < bestD) { bestD = d; best = t; }
  }
  if (best) return { kind: 'chop', tree: best, label: 'E — Tebang kayu' };
  return null;
}

function doInteract(it) {
  const p = state.player;
  if (!it || state.interactCooldown > 0) return;
  state.interactCooldown = 0.32;
  switch (it.kind) {
    case 'talk': talkTo(it.npc); break;
    case 'chop': {
      p.chopAnim = 0.35;
      p.face = it.tree.x >= p.x ? 1 : -1;
      sfx.chop();
      it.tree.chop++;
      state.inv.wood++;
      pickup('+1 Kayu', it.tree.x, it.tree.y - 95);
      burst(it.tree.x, it.tree.y - 55, ['#7fb069', '#a5713f', '#ffd166'], 10, 90);
      if (it.tree.chop >= 2) {
        it.tree.gone = 26;
        it.tree.chop = 0;
        pickup('Pohon tumbang!', it.tree.x, it.tree.y - 125);
      }
      break;
    }
    case 'spice':
      it.sp.taken = 30;
      state.inv.spice++;
      sfx.pickup();
      pickup(`+1 Rempah (${it.sp.kind})`, it.sp.x, it.sp.y - 55);
      burst(it.sp.x, it.sp.y - 20, ['#e4572e', '#ffd166', '#7fb069'], 12, 80);
      break;
    case 'bridge':
      if (state.inv.wood < 6) { sfx.denied(); toast('Kayunya belum cukup untuk jembatan.'); break; }
      state.inv.wood -= 6;
      state.bridgeRepaired = true;
      sfx.craft();
      burst(BRIDGE.x, BRIDGE.y - 30, ['#ffd166', '#a5713f', '#57b8c4'], 36);
      toast('Jembatan kokoh lagi!', true);
      completeQuest();
      break;
    case 'craft':
      if (state.inv.wood < 4 || state.inv.rope < 1) { sfx.denied(); toast('Butuh 4 kayu dan 1 tali.'); break; }
      state.inv.wood -= 4;
      state.inv.rope -= 1;
      state.boat.built = true;
      state.boat.x = 420; state.boat.y = 1905;
      sfx.craft();
      burst(state.boat.x, state.boat.y - 40, ['#ffd166', '#57b8c4', '#fff6e5'], 36);
      toast('Perahu jadi! Naik dengan tombol E.', true);
      advanceStep();
      break;
    case 'enterBoat':
      p.inBoat = true;
      p.x = state.boat.x; p.y = state.boat.y;
      sfx.splash();
      toast('Berlayar! WASD untuk mengemudi, E untuk turun.');
      break;
    case 'exitBoat': {
      p.inBoat = false;
      // step toward the island heart until feet touch sand
      for (let i = 0; i < 40 && !isLand(p.x, p.y, 0.03); i++) {
        const dx = 1600 - p.x, dy = 1100 - p.y;
        const d = Math.hypot(dx, dy) || 1;
        p.x += (dx / d) * 22; p.y += (dy / d) * 22;
      }
      sfx.splash();
      break;
    }
    case 'light':
      state.lighthouseLit = true;
      sfx.finale();
      burst(LIGHTHOUSE.x, LIGHTHOUSE.y - 240, ['#ffe9a3', '#ffd166', '#ff8fab', '#57b8c4'], 60, 230);
      toast('Mercusuar menyala!', true);
      completeQuest();
      state.winTimer = 2.4;
      break;
  }
}

// ---------- update ----------
function update(dt) {
  state.time += dt;
  const p = state.player;

  if (state.screen === 'title') {
    if (!state.frozen) {
      state.cam.x = 1600 + Math.sin(state.time * 0.05) * 60;
      state.cam.y = 1080 + Math.cos(state.time * 0.04) * 34;
      state.cam.zoom += (0.37 - state.cam.zoom) * dt * 2;
    }
    for (const npc of state.npcs) updateNpc(npc, dt, state.time, state.frozen);
    updateAmbient(dt);
    if (consumePress('enter') || consumePress(' ') || mouse.clicked) startGame();
    return;
  }
  if (state.screen === 'win') {
    updateAmbient(dt);
    if (Math.random() < dt * 2.2) {
      burst(300 + Math.random() * 2600, 260 + Math.random() * 500,
        ['#ffd166', '#ff8fab', '#57b8c4', '#7fb069'], 30, 190);
    }
    if (consumePress('c')) state.screen = 'play';
    if (consumePress('r') || consumePress('enter')) location.reload();
    return;
  }
  if (state.screen === 'pause') {
    if (consumePress('p') || consumePress('escape') || consumePress('enter')) state.screen = 'play';
    return;
  }

  state.elapsed += dt;
  state.timeOfDay = (state.timeOfDay + dt / 180) % 1;
  state.interactCooldown = Math.max(0, state.interactCooldown - dt);
  p.chopAnim = Math.max(0, p.chopAnim - dt);

  if (consumePress('p') || consumePress('escape')) { state.screen = 'pause'; return; }
  if (consumePress('q')) state.showLog = !state.showLog;
  if (consumePress('l')) state.showList = !state.showList;
  if (consumePress('v')) state.cam.targetZoom = state.cam.targetZoom < 0.6 ? 1.0 : 0.37;
  if (consumePress('r') && state.questIdx >= 5) location.reload();

  // dialogue freezes the world walk, E/click advances
  if (state.dialogue) {
    if (consumePress('e') || consumePress(' ') || mouse.clicked) {
      state.dialogue.idx++;
      sfx.talk();
      if (state.dialogue.idx >= state.dialogue.lines.length) {
        const done = state.dialogue.onDone;
        state.dialogue = null;
        if (done) done();
      }
    }
    updateAmbient(dt);
    updateCamera(dt);
    return;
  }

  // movement: keys, or click-to-move
  let mv = moveVector();
  if (mv.x || mv.y) state.moveTarget = null;
  if (mouse.clicked) {
    const wx = state.cam.x + (mouse.x - 640) / state.cam.zoom;
    const wy = state.cam.y + (mouse.y - 360) / state.cam.zoom;
    state.moveTarget = { x: wx, y: wy };
  }
  if (!mv.x && !mv.y && state.moveTarget) {
    const dx = state.moveTarget.x - p.x;
    const dy = state.moveTarget.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 14) state.moveTarget = null;
    else mv = { x: dx / d, y: dy / d };
  }
  const wantSprint = sprinting() && p.stamina > 1 && !p.inBoat;
  const speed = p.inBoat ? 345 : wantSprint ? 305 : 198;
  p.moving = !!(mv.x || mv.y);
  if (p.moving) {
    p.heading = Math.atan2(mv.y, mv.x);
    if (Math.abs(mv.x) > 0.12) p.face = mv.x > 0 ? 1 : -1;
    p.walk += dt * (wantSprint ? 11 : 8.4);
    tryMove(p, mv.x * speed * dt, mv.y * speed * dt, p.inBoat);
    if (p.inBoat) {
      state.boat.x = p.x; state.boat.y = p.y;
      state.boat.face = p.face;
      state.boat.angle = mv.y * 0.5;
      if (Math.random() < dt * 9) {
        state.particles.push({
          x: p.x - mv.x * 44, y: p.y + 14, vx: -mv.x * 40, vy: 12,
          ttl: 0.7, color: 'rgba(255,255,255,0.85)', r: 4 + Math.random() * 4,
        });
      }
    } else {
      state.stepSound -= dt;
      if (state.stepSound <= 0) { sfx.step(); state.stepSound = wantSprint ? 0.24 : 0.34; }
    }
  }
  if (wantSprint && p.moving) p.stamina = Math.max(0, p.stamina - 25 * dt);
  else p.stamina = Math.min(100, p.stamina + (p.moving ? 11 : 20) * dt);

  // interact
  const it = nearestInteract();
  state.currentInteract = it;
  if (consumePress('e') || consumePress(' ')) doInteract(it);

  // count-step auto advance
  const s = step();
  if (s?.count && state.inv[s.count[0]] >= s.count[1]) {
    toast('Cukup! Lanjut ke langkah berikutnya.');
    advanceStep();
  }
  // sailing arrival
  if (state.questIdx === 3 && state.stepIdx === 2 && p.inBoat &&
      Math.hypot(p.x - BUOY.x, p.y - BUOY.y) < 110) {
    sfx.questDone();
    toast('Sampai di pelampung Pantai Karang!', true);
    burst(p.x, p.y - 50, ['#ffd166', '#57b8c4', '#ff8fab'], 36);
    completeQuest();
    toast('Mercusuar ada di timur laut. Berlayarlah ke sana!');
  }

  // landmark discovery
  for (const lm of LANDMARKS) {
    if (!state.found.has(lm.id) && Math.hypot(p.x - lm.x, p.y - lm.y) < lm.r) {
      state.found.add(lm.id);
      sfx.discover();
      toast(`Tempat ditemukan: ${lm.name} (${state.found.size}/6)`, true);
    }
  }

  for (const npc of state.npcs) updateNpc(npc, dt, state.time, state.frozen);
  for (const t of TREES) if (t.gone > 0) t.gone -= dt;
  for (const sp of SPICES) if (sp.taken > 0) sp.taken -= dt;

  if (state.winTimer > 0) {
    state.winTimer -= dt;
    if (Math.random() < dt * 5) {
      burst(LIGHTHOUSE.x + (Math.random() - 0.5) * 700, LIGHTHOUSE.y - 320 + Math.random() * 160,
        ['#ffd166', '#ff8fab', '#57b8c4', '#ffe9a3'], 32, 200);
    }
    if (state.winTimer <= 0) state.screen = 'win';
  }

  updateAmbient(dt);
  updateCamera(dt);
}

function updateAmbient(dt) {
  for (const c of state.clouds) {
    c.x += c.v * dt;
    if (c.x > WORLD.w + 320) { c.x = -320; c.y = Math.random() * WORLD.h; }
  }
  for (const b of state.birds) {
    b.x += b.v * dt;
    b.y += Math.sin(state.time * 1.4 + b.ph) * 14 * dt;
    if (b.x > WORLD.w + 80) { b.x = -80; b.y = 260 + Math.random() * 1000; }
  }
  // weather: a shower every minute or so
  const rain = state.rain;
  if (rain.active) {
    rain.left -= dt;
    if (rain.left <= 0) { rain.active = false; rain.timer = 48 + Math.random() * 50; }
  } else {
    rain.timer -= dt;
    if (rain.timer <= 0) {
      rain.active = true;
      rain.left = 16 + Math.random() * 10;
      if (state.screen === 'play') toast('Hujan turun di Pulau Arus…');
    }
  }
  for (const t of state.toasts) t.ttl -= dt;
  state.toasts = state.toasts.filter((t) => t.ttl > 0);
  for (const pk of state.pickups) { pk.ttl -= dt; pk.wy -= 34 * dt; }
  state.pickups = state.pickups.filter((pk) => pk.ttl > 0);
  for (const pt of state.particles) {
    pt.ttl -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 260 * dt;
  }
  state.particles = state.particles.filter((pt) => pt.ttl > 0);
}

function updateCamera(dt) {
  const p = state.player;
  state.cam.zoom += (state.cam.targetZoom - state.cam.zoom) * Math.min(1, dt * 4.5);
  const lead = 46;
  const tx = p.x + Math.cos(p.heading || 0) * lead * (p.moving ? 1 : 0.3);
  const ty = p.y + Math.sin(p.heading || 0) * lead * (p.moving ? 1 : 0.3) - 24;
  state.cam.x += (tx - state.cam.x) * Math.min(1, dt * 3.6);
  state.cam.y += (ty - state.cam.y) * Math.min(1, dt * 3.6);
  clampCamera();
}

function clampCamera() {
  const vw = 1280 / state.cam.zoom, vh = 720 / state.cam.zoom;
  state.cam.x = vw >= WORLD.w ? WORLD.w / 2 : Math.max(vw / 2 - 160, Math.min(WORLD.w - vw / 2 + 160, state.cam.x));
  state.cam.y = vh >= WORLD.h ? WORLD.h / 2 : Math.max(vh / 2 - 120, Math.min(WORLD.h - vh / 2 + 120, state.cam.y));
}

function startGame() {
  state.screen = 'play';
  state.cam.targetZoom = 1.02;
  state.cam.x = state.player.x;
  state.cam.y = state.player.y;
  state.found.add('desa');
  toast('Selamat datang di Pulau Arus!', true);
  toast('Temui Pak Raka di dermaga (ikuti bintang di peta).');
  sfx.questDone();
}

// ---------- render ----------
const starField = [];
{
  const rng = mulberry(1234);
  for (let i = 0; i < 190; i++) starField.push({ x: rng() * 1280, y: rng() * 430, r: 0.7 + rng() * 1.7, ph: rng() * 9 });
}

function worldToScreen(wx, wy) {
  return {
    x: 640 + (wx - state.cam.x) * state.cam.zoom,
    y: 360 + (wy - state.cam.y) * state.cam.zoom,
  };
}

function render() {
  const { dark, dusk } = daylight(state.timeOfDay);
  const night = Math.min(1, dark / 0.82);
  const zoom = state.cam.zoom;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0d5d86';
  ctx.fillRect(0, 0, 1280, 720);

  ctx.setTransform(zoom, 0, 0, zoom, 640 - state.cam.x * zoom, 360 - state.cam.y * zoom);
  ctx.drawImage(terrain, 0, 0);

  const view = {
    x0: state.cam.x - 700 / zoom, x1: state.cam.x + 700 / zoom,
    y0: state.cam.y - 420 / zoom, y1: state.cam.y + 420 / zoom,
  };
  const visible = (x, y, m = 160) => x > view.x0 - m && x < view.x1 + m && y > view.y0 - m && y < view.y1 + m;

  // cloud shadows drifting over the island
  for (const c of state.clouds) {
    if (!visible(c.x, c.y, 340)) continue;
    ctx.fillStyle = `rgba(20,50,60,${0.13 * (1 - night * 0.6)})`;
    ctx.beginPath();
    ctx.ellipse(c.x + 60, c.y + 90, 150 * c.s, 46 * c.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawDock(ctx);
  drawBridge(ctx, state.bridgeRepaired, state.time);
  if (visible(BUOY.x, BUOY.y)) drawBuoy(ctx, BUOY.x, BUOY.y, state.time);
  for (const sp of SPICES) if (visible(sp.x, sp.y, 80)) drawSpice(ctx, sp, state.time);
  if (state.boat.built && visible(state.boat.x, state.boat.y, 220)) drawBoat(ctx, state.boat, state.time);

  // y-sorted world sprites
  const sprites = [];
  for (const h of HOUSES) if (visible(h.x, h.y, 240)) sprites.push({ y: h.y + h.h / 2, fn: () => drawHouse(ctx, h, night) });
  for (const st of STALLS) if (visible(st.x, st.y, 160)) sprites.push({ y: st.y + 34, fn: () => drawStall(ctx, st, state.time) });
  for (const t of TREES) if (visible(t.x, t.y, 130)) sprites.push({ y: t.y, fn: () => drawTree(ctx, t, state.time) });
  if (visible(LIGHTHOUSE.x, LIGHTHOUSE.y, 420)) {
    sprites.push({ y: LIGHTHOUSE.y + 84, fn: () => drawLighthouse(ctx, state.time, state.lighthouseLit, night) });
  }
  const heroScale = zoom < 0.55 ? Math.min(1.55, 0.55 / zoom) : 1;
  for (const npc of state.npcs) {
    if (visible(npc.x, npc.y, 120)) {
      sprites.push({ y: npc.y, fn: () => drawActor(ctx, npc, state.time, zoom < 0.55 ? 1.5 : 1) });
    }
  }
  sprites.push({
    y: state.player.y + 2,
    fn: () => {
      if (state.player.inBoat) {
        const seated = { ...state.player, y: state.player.y - 6, moving: false };
        drawActor(ctx, seated, state.time, 0.92, true);
      } else {
        drawActor(ctx, state.player, state.time, heroScale, true);
      }
    },
  });
  sprites.sort((a, b) => a.y - b.y);
  for (const s of sprites) s.fn();

  drawVolcanoSmoke(ctx, state.time, night);

  // objective beacon of light
  const obj = state.screen === 'play' || state.screen === 'title' ? objectivePos() : null;
  if (obj && state.screen !== 'win') {
    const pulse = 0.6 + Math.sin(state.time * 3.2) * 0.25;
    const grad = ctx.createLinearGradient(obj.x, obj.y - 190, obj.x, obj.y);
    grad.addColorStop(0, 'rgba(255,217,102,0)');
    grad.addColorStop(1, `rgba(255,217,102,${0.4 * pulse})`);
    ctx.fillStyle = grad;
    ctx.fillRect(obj.x - 17, obj.y - 190, 34, 190);
    ctx.fillStyle = `rgba(255,217,102,${0.55 * pulse})`;
    ctx.beginPath(); ctx.ellipse(obj.x, obj.y, 42, 14, 0, 0, Math.PI * 2); ctx.fill();
  }

  // particles
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.min(1, pt.ttl / 0.5);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // clouds themselves (above everything, soft)
  for (const c of state.clouds) {
    if (!visible(c.x, c.y, 380)) continue;
    ctx.fillStyle = `rgba(255,255,255,${0.34 * (1 - night * 0.55)})`;
    for (const [ox, oy, r] of [[0, 0, 74], [-62, 14, 52], [64, 12, 56], [8, -26, 54]]) {
      ctx.beginPath();
      ctx.ellipse(c.x + ox * c.s, c.y + oy * c.s, r * c.s, r * 0.52 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // birds
  ctx.strokeStyle = `rgba(40,60,70,${0.75 * (1 - night)})`;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  for (const b of state.birds) {
    if (!visible(b.x, b.y, 80)) continue;
    const flap = Math.sin(state.time * 9 + b.ph) * 6;
    ctx.beginPath();
    ctx.moveTo(b.x - 13, b.y + flap);
    ctx.quadraticCurveTo(b.x - 4, b.y - 5, b.x, b.y);
    ctx.quadraticCurveTo(b.x + 4, b.y - 5, b.x + 13, b.y + flap);
    ctx.stroke();
  }

  // ---- sky tint, stars, moon (screen space) ----
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (dusk > 0.05 && dark < 0.6) {
    ctx.fillStyle = `rgba(240,120,60,${dusk * 0.16})`;
    ctx.fillRect(0, 0, 1280, 720);
  }
  if (dark > 0.02) {
    ctx.fillStyle = `rgba(10,18,54,${dark * 0.72})`;
    ctx.fillRect(0, 0, 1280, 720);
    for (const s of starField) {
      const tw = 0.55 + 0.45 * Math.sin(state.time * 2.4 + s.ph);
      ctx.fillStyle = `rgba(255,250,230,${night * tw})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    // moon with halo, top-left clear of the tracker
    const mx = 372, my = 66;
    const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 86);
    halo.addColorStop(0, `rgba(230,238,255,${0.4 * night})`);
    halo.addColorStop(1, 'rgba(230,238,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(mx, my, 86, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(242,246,255,${Math.min(1, night + 0.25)})`;
    ctx.beginPath(); ctx.arc(mx, my, 27, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(190,200,220,${0.7 * night})`;
    for (const [ox, oy, r] of [[-8, -6, 6], [9, 4, 4.6], [-2, 12, 3.8]]) {
      ctx.beginPath(); ctx.arc(mx + ox, my + oy, r, 0, Math.PI * 2); ctx.fill();
    }
  }

  // ---- glow pass back in world space (lamps + lighthouse beam) ----
  ctx.setTransform(zoom, 0, 0, zoom, 640 - state.cam.x * zoom, 360 - state.cam.y * zoom);
  drawLamps(ctx, night, state.time);
  if (state.lighthouseLit && night > 0.1 && visible(LIGHTHOUSE.x, LIGHTHOUSE.y, 900)) {
    drawLighthouseBeam(night);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // warm vignette
  const vig = ctx.createRadialGradient(640, 360, 430, 640, 360, 860);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, `rgba(24,30,40,${0.2 + night * 0.16})`);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 1280, 720);

  // rain streaks
  if (state.rain.active) {
    ctx.fillStyle = 'rgba(70,100,130,0.16)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.strokeStyle = 'rgba(210,235,250,0.55)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < 150; i++) {
      const rx = (i * 173 + state.time * 620) % 1400 - 60;
      const ry = (i * 291 + state.time * 980) % 780 - 30;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 7, ry + 24);
    }
    ctx.stroke();
  }

  drawHud(obj, night);
}

function drawLighthouseBeam(night) {
  const x = LIGHTHOUSE.x, y = LIGHTHOUSE.y - 240;
  const ang = state.time * 0.55;
  for (const dir of [0, Math.PI]) {
    const a = ang + dir;
    const grad = ctx.createLinearGradient(x, y, x + Math.cos(a) * 760, y + Math.sin(a) * 760);
    grad.addColorStop(0, `rgba(255,236,170,${0.55 * night})`);
    grad.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a - 0.085) * 760, y + Math.sin(a - 0.085) * 760);
    ctx.lineTo(x + Math.cos(a + 0.085) * 760, y + Math.sin(a + 0.085) * 760);
    ctx.closePath(); ctx.fill();
  }
  const halo = ctx.createRadialGradient(x, y, 6, x, y, 140);
  halo.addColorStop(0, `rgba(255,230,160,${0.7 * night})`);
  halo.addColorStop(1, 'rgba(255,230,160,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(x, y, 140, 0, Math.PI * 2); ctx.fill();
}

function drawHud(obj, night) {
  const q = quest();
  const s = step();
  // compass heading: direction of travel, north up when idle
  const headingDeg = state.player.moving
    ? ((Math.atan2(state.player.heading ? Math.sin(state.player.heading) : 0, Math.cos(state.player.heading || 0)) * 180 / Math.PI) + 90 + 360) % 360
    : 0;
  drawCompass(ctx, headingDeg, state.timeOfDay);
  drawMinimap(ctx, state, obj);
  if (q && s) {
    const progress = s.count ? [Math.min(state.inv[s.count[0]], s.count[1]), s.count[1]] : null;
    const label = s.count ? `${s.text} (${progress[0]}/${progress[1]})` : s.text;
    drawQuestTracker(ctx, q, label, progress);
  } else {
    drawQuestTracker(ctx, { title: 'Pulau Arus Aman' }, 'Jelajahi pulau sesukamu, Kapten.', null);
  }
  if (state.showLog) drawQuestLog(ctx, QUESTS, state.questIdx, state.stepIdx, state.inv);
  if (state.showList) drawChecklist(ctx, state.found);
  if (state.screen !== 'title') drawInventory(ctx, state.inv, state.player.stamina, state.boat.built);

  // quest markers over NPCs (! = talk to start/advance, ? = hand in)
  if (state.screen === 'play') {
    for (const npc of state.npcs) {
      const mark = markerFor(npc);
      if (!mark) continue;
      const sp = worldToScreen(npc.x, npc.y - 92);
      if (sp.x > -40 && sp.x < 1320 && sp.y > -40 && sp.y < 760) {
        drawMarker(ctx, sp.x, sp.y, mark, state.time, mark === '?' ? '#7fb069' : '#f2b134');
      }
    }
    if (state.currentInteract && !state.player.inBoat) {
      const sp = worldToScreen(state.player.x, state.player.y - 86);
      drawPrompt(ctx, sp.x, sp.y, state.currentInteract.label);
    } else if (state.currentInteract && state.player.inBoat) {
      drawPrompt(ctx, 640, 600, state.currentInteract.label);
    }
  }

  for (const pk of state.pickups) {
    const sp = worldToScreen(pk.wx, pk.wy);
    pk.sx = sp.x; pk.sy = sp.y;
  }
  drawPickups(ctx, state.pickups);
  drawToasts(ctx, state.toasts);

  // controls hint (hidden on the title vista so the island breathes)
  if (state.screen !== 'title') {
  ctx.font = '13.5px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,248,231,0.92)';
  const hint = 'WASD jalan · SHIFT lari · E interaksi · klik tujuan · Q jurnal · L tempat · V zoom · M suara · P jeda';
  const hw = ctx.measureText(hint).width + 28;
  ctx.fillStyle = 'rgba(30,40,35,0.55)';
  roundRectPath(ctx, 14, 720 - 40, hw, 28, 14);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,248,231,0.95)';
  ctx.fillText(hint, 28, 720 - 21);
  }
  void night;

  if (state.dialogue) {
    drawDialogue(ctx, state.dialogue.npc, state.dialogue.lines[state.dialogue.idx],
      state.dialogue.idx, state.dialogue.lines.length);
  }
  if (state.screen === 'title') drawTitle();
  if (state.screen === 'pause') drawPause();
  if (state.screen === 'win') drawWin();
}

function markerFor(npc) {
  const q = state.questIdx, s = state.stepIdx;
  if (npc.id === 'raka' && q === 0 && s === 0) return '!';
  if (npc.id === 'sari' && q === 0 && s === 1) return '!';
  if (npc.id === 'luma' && q === 2 && s === 0) return '!';
  if (npc.id === 'luma' && q === 2 && s === 2) return '!';
  if (npc.id === 'bimo' && q === 3 && s === 1) return '!';
  if (npc.id === 'dara' && q === 4 && s === 0) return '!';
  return null;
}

function drawTitle() {
  // ribbon banner across the top-centre, vista stays visible
  const w = 500, x = 640 - w / 2, y = 60;
  ctx.fillStyle = 'rgba(30,40,35,0.35)';
  roundRectPath(ctx, x + 4, y + 7, w, 108, 22); ctx.fill();
  const grad = ctx.createLinearGradient(x, y, x, y + 108);
  grad.addColorStop(0, 'rgba(255,248,231,0.97)');
  grad.addColorStop(1, 'rgba(246,223,174,0.97)');
  ctx.fillStyle = grad;
  roundRectPath(ctx, x, y, w, 108, 22); ctx.fill();
  ctx.strokeStyle = 'rgba(122,82,48,0.9)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#b5542d';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText('PULAU ARUS', 640, y + 62);
  ctx.fillStyle = '#5b4a33';
  ctx.font = 'italic 17.5px Georgia, serif';
  ctx.fillText('satu pulau, lima misi, tanpa layar loading', 640, y + 90);
  // little stars flanking the title
  ctx.fillStyle = '#e07a2f';
  star(ctx, x + 44, y + 52, 13, 6); ctx.fill();
  star(ctx, x + w - 44, y + 52, 13, 6); ctx.fill();
  // start pill
  const pulse = 1 + Math.sin(state.time * 3) * 0.03;
  ctx.save();
  ctx.translate(640, 648);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#15917b';
  roundRectPath(ctx, -230, -27, 460, 54, 27); ctx.fill();
  ctx.strokeStyle = '#fff6e5'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#fff6e5';
  ctx.font = 'bold 23px Georgia, serif';
  ctx.fillText('▶  Tekan ENTER untuk berpetualang', 0, 8);
  ctx.restore();
}

function drawPause() {
  ctx.fillStyle = 'rgba(12,26,36,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 440, 220, 400, 280, 22);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2c2418';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.fillText('Jeda', 640, 292);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = '#5b4a33';
  const lines = [
    'WASD / panah — berjalan',
    'SHIFT — berlari (stamina)',
    'E — bicara, tebang, petik, rakit',
    'Klik — berjalan ke titik itu',
    'Q jurnal · L tempat · V zoom jauh',
    'P / Esc — lanjut bermain',
  ];
  lines.forEach((l, i) => ctx.fillText(l, 640, 336 + i * 27));
}

function drawWin() {
  ctx.fillStyle = 'rgba(10,20,44,0.42)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 365, 150, 550, 400, 24);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e07a2f';
  star(ctx, 640, 212, 26, 12); ctx.fill();
  ctx.fillStyle = '#b5542d';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText('Mercusuar Menyala!', 640, 282);
  ctx.fillStyle = '#5b4a33';
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillText('Cahaya Pulau Arus menyapu laut malam ini.', 640, 316);
  ctx.fillStyle = '#2c2418';
  ctx.font = '21px Georgia, serif';
  const mins = Math.floor(state.elapsed / 60);
  const secs = Math.floor(state.elapsed % 60);
  ctx.fillText(`Waktu petualangan: ${mins} menit ${secs} detik`, 640, 368);
  ctx.fillText(`Tempat ditemukan: ${state.found.size} dari 6`, 640, 402);
  ctx.fillText(`Misi selesai: 5 dari 5`, 640, 436);
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillStyle = '#15917b';
  ctx.fillText('C — lanjut menjelajah    ·    R — main lagi', 640, 498);
}

// ---------- screenshot staging (legitimate in-game vista / poses) ----------
function applyShot(n) {
  state.frozen = true;
  if (n === 1) {
    state.screen = 'title';
    state.timeOfDay = 0.35;
    state.cam.x = 1420; state.cam.y = 1040;
    state.cam.zoom = 0.345; state.cam.targetZoom = 0.345;
    state.player.x = 1030; state.player.y = 1670;
    state.player.face = 1;
    state.found = new Set(['desa', 'bakau']);
    // villagers visible in the vista
    npcById('tino').x = 900; npcById('tino').y = 1580;
  } else if (n === 2) {
    state.screen = 'play';
    state.timeOfDay = 0.37;
    state.questIdx = 0; state.stepIdx = 1;
    state.inv.fish = 3;
    state.found = new Set(['desa']);
    state.player.x = 688; state.player.y = 1512; state.player.face = 1;
    const sari = npcById('sari');
    sari.x = 762; sari.y = 1496; sari.face = -1;
    const tino = npcById('tino');
    tino.x = 846; tino.y = 1572;
    state.cam.x = 745; state.cam.y = 1505;
    state.cam.zoom = 1.08; state.cam.targetZoom = 1.08;
    state.showLog = true;
    state.dialogue = {
      npc: sari,
      lines: DIALOGUE.sari.start,
      idx: 0,
      onDone: null,
    };
  } else if (n === 3) {
    state.screen = 'play';
    state.timeOfDay = 0.42;
    state.questIdx = 1; state.stepIdx = 0;
    state.inv.wood = 5; state.inv.spice = 3; state.inv.rope = 0;
    state.player.stamina = 58;
    state.found = new Set(['desa', 'bakau']);
    // stand beside a harvestable forest tree near the mangrove beach
    let tree = WOOD_TREES[0], best = 1e9;
    for (const t of WOOD_TREES) {
      const d = Math.hypot(t.x - 600, t.y - 860);
      if (d < best) { best = d; tree = t; }
    }
    state.player.x = tree.x - 52;
    state.player.y = tree.y + 16;
    state.player.face = 1;
    state.player.chopAnim = 0.2;
    state.player.moving = true;
    state.player.walk = 1.2;
    state.cam.x = tree.x - 30; state.cam.y = tree.y - 30;
    state.cam.zoom = 1.12; state.cam.targetZoom = 1.12;
    pickup('+1 Kayu', tree.x + 10, tree.y - 120);
    pickup('+1 Kayu', tree.x - 90, tree.y - 80);
    pickup('Kayu 5/6 untuk jembatan', tree.x - 20, tree.y - 170);
    burst(tree.x, tree.y - 60, ['#7fb069', '#ffd166', '#a5713f'], 16, 110);
  } else if (n === 4) {
    state.screen = 'play';
    state.timeOfDay = 0.93;
    state.questIdx = 4; state.stepIdx = 1;
    state.inv.wood = 2; state.inv.spice = 1; state.inv.rope = 0;
    state.bridgeRepaired = true;
    state.lighthouseLit = true;
    state.boat.built = true;
    state.boat.x = 2950; state.boat.y = 1120; state.boat.face = -1;
    state.found = new Set(['desa', 'bakau', 'gunung', 'mercusuar', 'pantai', 'kebun']);
    state.player.x = 2705; state.player.y = 1005; state.player.face = 1;
    const dara = npcById('dara');
    dara.x = 2645; dara.y = 1025; dara.face = 1;
    state.cam.x = 2740; state.cam.y = 855;
    state.cam.zoom = 0.88; state.cam.targetZoom = 0.88;
    state.showList = true;
    state.time = 3.4; // beam angled across the sea
  }
  clampCamera();
}

const shotMatch = location.hash.match(/shot([1-4])/);
if (shotMatch) {
  applyShot(Number(shotMatch[1]));
  setTimeout(() => { window.__shotReady = true; }, 1100);
}
window.__game = state;

// Mute key handled on keydown directly so it also works while paused.
window.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() === 'm' && !e.repeat && state.screen !== 'title') {
    initAudio();
    const nowMuted = toggleMute();
    toast(nowMuted ? 'Suara dimatikan (M)' : 'Suara menyala (M)');
  }
});

// ---------- loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
