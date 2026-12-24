# Pulau Arus

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/yologie/open-world-game/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/yologie/open-world-game/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

A small tropical island open world in the browser. One seamless map — no
loading screens — with a fishing village, mangrove forest, a smoking volcano,
a lighthouse, coral beaches, a river with a broken bridge, market stalls and
spice terraces. Walk anywhere, talk to the islanders, gather wood and spices,
build a boat, sail the coast, and light the lighthouse before night falls.

Everything is drawn in code on a canvas and every sound is synthesised with
WebAudio. No libraries, no external assets, no network: open
`game/index.html` and play offline.

![Pulau Arus cover vista](screenshots/01-cover-pulau-arus.jpg)

## The five quests

1. **Antar Ikan Segar** — carry Pak Raka's fresh fish to Ibu Sari's warung.
2. **Perbaiki Jembatan** — chop 6 wood in the forest and repair the river bridge.
3. **Rempah Kebun Luma** — cross the bridge and pick 5 spices in the garden.
4. **Buat & Layarkan Perahu** — gather 4 more wood, craft a boat with Kapten
   Bimo's rope at the dock, then sail it to the buoy off Pantai Karang.
5. **Nyalakan Mercusuar** — meet Dara at the lighthouse and light the lamp.

## World systems

- **Free movement** with WASD / arrow keys or click-to-move; SHIFT sprints and
  drains stamina, resting refills it.
- **Live minimap** with landmark dots, NPC dots, a pulsing objective star and a
  dotted route across the island, plus a compass strip with a sun/moon dial.
- **Day–night cycle** (~3 minutes): warm dusk, stars and moon, glowing lamps
  and house windows, a sweeping lighthouse beam, drifting clouds with moving
  shadows, birds, and occasional rain showers.
- **NPCs with names and roles** who wander their home spots, show `!` quest
  markers, and talk through dialogue boxes (E to talk / interact).
- **Inventory & crafting**: wood, fish, spices and rope in the hotbar; the
  bridge and the boat are crafted from gathered materials. The boat is a real
  vehicle — sail it anywhere on the sea and step ashore on any beach.
- **Landmark discovery** toasts and a checklist of the six famous places:
  Desa Nelayan, Hutan Bakau, Gunung Arus, Mercusuar, Pantai Karang,
  Kebun Rempah.
- Title vista, pause (P/Esc), mute (M), quest journal (Q), landmark list (L),
  far zoom (V) or mouse wheel, and a win screen with your time and discoveries.

## Controls

| Key | Action |
| --- | --- |
| WASD / arrows | Walk (or steer the boat) |
| SHIFT | Sprint (stamina) |
| E / Space | Talk, chop, pick, repair, craft, board, light |
| Mouse click | Walk to that point / advance dialogue |
| Q / L | Quest journal / landmark checklist |
| V / wheel | Zoom out to the island vista / zoom |
| M / P / Esc | Mute / pause |

## Run it

Open `game/index.html` in any desktop browser — it works fully offline.
To produce the make.fun dossier locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` using the vendored `vendor/makefun-game.ts`.

## Layout

- `game/index.html` — page shell and canvas.
- `game/src/world.js` — island layout, terrain maths, placed objects, NPCs.
- `game/src/draw.js` — painted terrain pre-render and all world sprites.
- `game/src/actors.js` — player/NPC drawing and wandering.
- `game/src/quests.js` — the five chained quests and dialogue.
- `game/src/hud.js` — compass, minimap, tracker, journal, checklist, dialogue.
- `game/src/input.js`, `game/src/audio.js` — keyboard/mouse, WebAudio synth.
- `game/src/main.js` — game state, update loop, interaction, rendering.
- `screenshots/` — four 1280×720 captures from the game's own staged poses.
- `main.ts` — copies the entry to the output dir and builds the dossier.

## Screenshots

| Village dialogue & quest journal | Gathering wood by the mangrove beach |
| --- | --- |
| ![Village dialogue](screenshots/02-desa-dialog.jpg) | ![Gathering](screenshots/03-kumpul-kayu.jpg) |

| Night at the lighthouse |
| --- |
| ![Lighthouse at night](screenshots/04-mercusuar-malam.jpg) |

## License

MIT — see [LICENSE](LICENSE).
