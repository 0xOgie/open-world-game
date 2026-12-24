// Player and NPC actors: little chibi islanders drawn entirely in code,
// with walk bobbing, hats, backpacks and idle wandering.

export function makePlayer() {
  return {
    x: 700, y: 1580, vx: 0, vy: 0, face: 1, walk: 0, moving: false,
    stamina: 100, shirt: '#15917b', skin: '#c68642', hat: 'straw', name: 'Kamu',
    chopAnim: 0, inBoat: false,
  };
}

export function makeNpcs(defs) {
  return defs.map((d) => ({
    ...d, face: 1, walk: Math.random() * 6, moving: false,
    tx: d.x, ty: d.y, wait: Math.random() * 3, speed: 42 + Math.random() * 22,
  }));
}

// NPCs amble around their home spot, pausing to look at the sea.
export function updateNpc(npc, dt, time, frozen) {
  if (frozen) { npc.moving = false; return; }
  const dx = npc.tx - npc.x;
  const dy = npc.ty - npc.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 6) {
    npc.moving = false;
    npc.wait -= dt;
    if (npc.wait <= 0) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 30 + Math.random() * 95;
      npc.tx = npc.home[0] + Math.cos(ang) * rad;
      npc.ty = npc.home[1] + Math.sin(ang) * rad * 0.7;
      npc.wait = 1.6 + Math.random() * 3.4;
    }
    return;
  }
  npc.moving = true;
  npc.face = dx >= 0 ? 1 : -1;
  npc.walk += dt * 7;
  npc.x += (dx / dist) * npc.speed * dt;
  npc.y += (dy / dist) * npc.speed * dt;
  void time;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Draws one islander centred on (x, y) at their feet. scale lets the vista
// shot keep the hero readable from far away.
export function drawActor(ctx, a, time, scale = 1, isPlayer = false) {
  const bob = a.moving ? Math.abs(Math.sin(a.walk)) * 3.2 : Math.sin(time * 2 + a.x * 0.01) * 0.8;
  const legSwing = a.moving ? Math.sin(a.walk) * 7 : 0;
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.scale(scale * a.face, scale);

  // soft shadow
  ctx.fillStyle = 'rgba(20,40,30,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 15, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, -bob);
  // legs + sandals
  ctx.strokeStyle = '#5b4232';
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -16); ctx.lineTo(-4 + legSwing, -1);
  ctx.moveTo(5, -16); ctx.lineTo(5 - legSwing, -1);
  ctx.stroke();
  // body (shirt)
  ctx.fillStyle = a.shirt;
  roundRect(ctx, -11, -38, 22, 24, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  roundRect(ctx, -11, -38, 22, 8, 6);
  ctx.fill();
  // belt / sarong stripe
  ctx.fillStyle = 'rgba(90,50,20,0.55)';
  ctx.fillRect(-11, -19, 22, 4);
  // arms
  ctx.strokeStyle = a.skin;
  ctx.lineWidth = 5;
  const armSwing = a.moving ? Math.sin(a.walk) * 6 : Math.sin(time * 1.6 + a.y * 0.02) * 1.6;
  const chop = isPlayer && a.chopAnim > 0 ? Math.sin((0.35 - a.chopAnim) / 0.35 * Math.PI) * -14 : 0;
  ctx.beginPath();
  ctx.moveTo(-10, -33); ctx.lineTo(-15, -20 + armSwing * 0.5);
  ctx.moveTo(10, -33); ctx.lineTo(16, -20 - armSwing * 0.5 + chop);
  ctx.stroke();
  if (isPlayer && a.chopAnim > 0) {
    // little axe mid-swing
    ctx.strokeStyle = '#7a5230';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(16, -20 + chop); ctx.lineTo(27, -30 + chop * 1.4);
    ctx.stroke();
    ctx.fillStyle = '#9fb4bd';
    ctx.beginPath();
    ctx.moveTo(24, -36 + chop * 1.4); ctx.lineTo(33, -31 + chop * 1.4); ctx.lineTo(27, -24 + chop * 1.4);
    ctx.closePath(); ctx.fill();
  }
  // backpack for the hero
  if (isPlayer) {
    ctx.fillStyle = '#c65d2e';
    roundRect(ctx, -17, -37, 9, 18, 4);
    ctx.fill();
    ctx.fillStyle = '#e9a13b';
    roundRect(ctx, -17, -37, 9, 6, 3);
    ctx.fill();
  }
  // head
  ctx.fillStyle = a.skin;
  ctx.beginPath();
  ctx.arc(1, -47, 10.5, 0, Math.PI * 2);
  ctx.fill();
  // hair / hats
  if (a.hat === 'straw') {
    ctx.fillStyle = '#e8c96a';
    ctx.beginPath(); ctx.ellipse(1, -54, 17, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9b44e';
    ctx.beginPath(); ctx.ellipse(1, -56, 9.5, 6, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#15917b';
    ctx.fillRect(-8.5, -56, 19, 3);
  } else if (a.hat === 'cap') {
    ctx.fillStyle = '#33566b';
    ctx.beginPath(); ctx.arc(1, -51, 10.5, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(6, -53, 11, 3.4);
  } else if (a.hat === 'scarf') {
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.arc(0, -50, 11, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.fillRect(-12, -52, 5, 14);
  } else if (a.hat === 'bun') {
    ctx.fillStyle = '#3a2a20';
    ctx.beginPath(); ctx.arc(0, -51, 10.5, Math.PI, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-6, -60, 5, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#2e2119';
    ctx.beginPath(); ctx.arc(0, -50, 10.5, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
  }
  // eyes + smile
  ctx.fillStyle = '#26221e';
  ctx.beginPath(); ctx.arc(5.5, -47, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#26221e';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(4, -43.5, 3, 0.15 * Math.PI, 0.75 * Math.PI); ctx.stroke();
  // cheek
  ctx.fillStyle = 'rgba(232,120,90,0.45)';
  ctx.beginPath(); ctx.arc(8, -43, 2.6, 0, Math.PI * 2); ctx.fill();

  ctx.restore();
}
