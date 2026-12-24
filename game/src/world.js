// Pulau Arus — island layout, terrain maths and every placed thing in the world.
// One seamless map, no loading screens: village, forest, volcano, lighthouse,
// beaches, a river with a broken bridge, market stalls and a spice garden.

export const WORLD = { w: 3200, h: 2200 };
export const ISLAND = { cx: 1600, cy: 1100, rx: 1420, ry: 920 };

// Deterministic RNG so the island is the same every visit (and in screenshots).
export function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Wobbly island outline: an ellipse whose radius breathes with angle,
// giving bays and headlands instead of a plain oval.
export function islandEdge(angle) {
  const wobble = 1
    + 0.055 * Math.sin(angle * 3 + 1.2)
    + 0.04 * Math.sin(angle * 5 - 0.6)
    + 0.028 * Math.sin(angle * 8 + 2.4);
  return wobble;
}

// Normalised distance from island centre: <1 is land, ~1 is the shoreline.
export function landDist(x, y) {
  const dx = (x - ISLAND.cx) / ISLAND.rx;
  const dy = (y - ISLAND.cy) / ISLAND.ry;
  const ang = Math.atan2(dy, dx);
  return Math.hypot(dx, dy) / islandEdge(ang);
}
export function isLand(x, y, margin = 0) {
  return landDist(x, y) < 1 - margin;
}
export function isBeach(x, y) {
  const d = landDist(x, y);
  return d >= 0.9 && d < 1.02;
}

// The river runs north–south through the middle of the island, bending as it goes.
export function riverX(y) {
  return 1390 + 130 * Math.sin((y - 200) / 520) + 60 * Math.sin(y / 210);
}
export function inRiver(x, y) {
  return y > 260 && y < 1960 && Math.abs(x - riverX(y)) < 52;
}
export const BRIDGE = { x: riverX(1420), y: 1420, w: 190, h: 74 };
export function onBridge(x, y) {
  return Math.abs(x - BRIDGE.x) < BRIDGE.w / 2 && Math.abs(y - BRIDGE.y) < BRIDGE.h / 2;
}

export const LANDMARKS = [
  { id: 'desa', name: 'Desa Nelayan', x: 720, y: 1520, r: 300, icon: '⌂' },
  { id: 'bakau', name: 'Hutan Bakau', x: 620, y: 720, r: 330, icon: '♣' },
  { id: 'gunung', name: 'Gunung Arus', x: 2120, y: 560, r: 380, icon: '▲' },
  { id: 'mercusuar', name: 'Mercusuar', x: 2780, y: 900, r: 300, icon: '✦' },
  { id: 'pantai', name: 'Pantai Karang', x: 2280, y: 1720, r: 340, icon: '≈' },
  { id: 'kebun', name: 'Kebun Rempah', x: 1720, y: 1180, r: 300, icon: '❀' },
];

export const HOUSES = [
  { x: 560, y: 1430, w: 118, h: 92, wall: '#f3e2c2', roof: '#b5542d', label: 'Rumah Pak Raka' },
  { x: 730, y: 1380, w: 128, h: 98, wall: '#f7ead0', roof: '#9c4a2f', label: 'Warung Ibu Sari' },
  { x: 880, y: 1500, w: 112, h: 88, wall: '#eed9b8', roof: '#c06a35', label: '' },
  { x: 620, y: 1620, w: 108, h: 86, wall: '#f3e2c2', roof: '#a85732', label: '' },
  { x: 830, y: 1660, w: 116, h: 90, wall: '#f7ead0', roof: '#8f4529', label: 'Balai Desa' },
  { x: 1010, y: 1400, w: 104, h: 84, wall: '#eed9b8', roof: '#b5542d', label: '' },
  { x: 1740, y: 1060, w: 108, h: 86, wall: '#f3e2c2', roof: '#7d8c3f', label: 'Pondok Nenek Luma' },
  { x: 2620, y: 1080, w: 104, h: 84, wall: '#f7ead0', roof: '#4d7d8c', label: 'Pondok Penjaga' },
];

export const STALLS = [
  { x: 660, y: 1540, awning: '#d94f3d', goods: '#f2b134' },
  { x: 790, y: 1560, awning: '#2e8b7a', goods: '#e4572e' },
  { x: 920, y: 1580, awning: '#e9a13b', goods: '#7fb069' },
];

export const DOCK = { x: 470, y: 1820 };
export const LIGHTHOUSE = { x: 2780, y: 880 };
export const VOLCANO = { x: 2120, y: 540, r: 300 };
export const BUOY = { x: 2920, y: 1330 };

const rng = mulberry(20261224);

// Trees: palms on the beach ring, round canopy in the forest, pines near the volcano.
export const TREES = [];
{
  let guard = 0;
  while (TREES.length < 240 && guard++ < 6000) {
    const x = 180 + rng() * (WORLD.w - 360);
    const y = 140 + rng() * (WORLD.h - 280);
    const d = landDist(x, y);
    if (d > 0.97 || inRiver(x, y)) continue;
    const nearVillage = Math.hypot(x - 740, y - 1520) < 330;
    const nearGarden = Math.hypot(x - 1720, y - 1180) < 240;
    const onVolcano = Math.hypot(x - VOLCANO.x, y - VOLCANO.y) < 250;
    if (nearVillage || nearGarden || onVolcano) continue;
    if (HOUSES.some((h) => Math.abs(x - h.x) < 110 && Math.abs(y - h.y) < 100)) continue;
    let kind = 'round';
    if (d > 0.86) kind = 'palm';
    else if (Math.hypot(x - VOLCANO.x, y - VOLCANO.y) < 560) kind = 'pine';
    else if (Math.hypot(x - 620, y - 720) < 430) kind = rng() < 0.5 ? 'mangrove' : 'round';
    TREES.push({ x, y, kind, s: 0.8 + rng() * 0.55, seed: rng() * 10, chop: 0, gone: 0 });
  }
}

// Harvestable wood trees glow faintly; chopping one yields wood, then it regrows.
export const WOOD_TREES = TREES.filter((t) => t.kind === 'round' || t.kind === 'mangrove')
  .filter((_, i) => i % 3 === 0)
  .map((t) => { t.harvest = true; return t; });

// Spice plants in the garden + a few wild ones in the forest.
export const SPICES = [];
{
  const spots = [
    [1620, 1120], [1680, 1220], [1760, 1110], [1820, 1210], [1580, 1250],
    [1860, 1140], [1700, 1310], [1790, 1300], [700, 640], [540, 800],
    [760, 820], [1960, 900],
  ];
  const kinds = ['cabai', 'kunyit', 'pala', 'cengkeh'];
  spots.forEach(([x, y], i) => SPICES.push({ x, y, kind: kinds[i % 4], taken: 0, seed: i * 1.7 }));
}

// Decorative scatter: grass tufts, flowers, beach rocks, shells.
export const TUFTS = [];
export const ROCKS = [];
{
  let guard = 0;
  while (TUFTS.length < 700 && guard++ < 9000) {
    const x = 140 + rng() * (WORLD.w - 280);
    const y = 110 + rng() * (WORLD.h - 220);
    const d = landDist(x, y);
    if (d > 0.94 || inRiver(x, y)) continue;
    TUFTS.push({ x, y, s: 0.6 + rng(), flower: rng() < 0.22, hue: rng() });
  }
  guard = 0;
  while (ROCKS.length < 90 && guard++ < 3000) {
    const x = 120 + rng() * (WORLD.w - 240);
    const y = 90 + rng() * (WORLD.h - 180);
    const d = landDist(x, y);
    if (d < 0.88 || d > 1.06) continue;
    ROCKS.push({ x, y, s: 0.5 + rng() * 1.3, seed: rng() * 9 });
  }
}

// Dirt paths linking the landmarks — the route across the island, drawn on the ground.
export const PATHS = [
  [[740, 1520], [1010, 1470], [1240, 1440], [BRIDGE.x, BRIDGE.y], [1600, 1300], [1720, 1180], [2050, 1120], [2400, 1010], [2620, 1030], [LIGHTHOUSE.x, LIGHTHOUSE.y + 90]],
  [[740, 1520], [700, 1250], [660, 980], [620, 760]],
  [[740, 1600], [620, 1740], [DOCK.x + 60, DOCK.y - 30]],
  [[1720, 1180], [1900, 920], [2050, 720]],
  [[2050, 1120], [2180, 1400], [2280, 1660]],
];

export const NPC_DEFS = [
  { id: 'raka', name: 'Pak Raka', role: 'Nelayan', x: 520, y: 1760, home: [520, 1760], shirt: '#2e6f8e', hat: 'cap', skin: '#c68642' },
  { id: 'sari', name: 'Ibu Sari', role: 'Pemilik Warung', x: 745, y: 1465, home: [745, 1465], shirt: '#c94f6d', hat: 'scarf', skin: '#a9713f' },
  { id: 'luma', name: 'Nenek Luma', role: 'Petani Rempah', x: 1700, y: 1140, home: [1700, 1140], shirt: '#5d7d3a', hat: 'bun', skin: '#b07a45' },
  { id: 'bimo', name: 'Kapten Bimo', role: 'Pembuat Perahu', x: 560, y: 1800, home: [560, 1800], shirt: '#e07a2f', hat: 'cap', skin: '#8d5a33' },
  { id: 'dara', name: 'Dara', role: 'Penjaga Mercusuar', x: 2680, y: 1010, home: [2680, 1010], shirt: '#4456a8', hat: 'bun', skin: '#c68642' },
  { id: 'tino', name: 'Tino', role: 'Anak Desa', x: 860, y: 1560, home: [860, 1560], shirt: '#e9b949', hat: 'none', skin: '#a9713f' },
];

export const LAMPS = [
  [660, 1480], [800, 1500], [900, 1600], [740, 1660], [560, 1700],
  [1720, 1130], [2620, 1020], [BRIDGE.x - 90, BRIDGE.y - 40], [BRIDGE.x + 90, BRIDGE.y + 40],
];
