[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/mgigin/makefun-best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/mgigin/makefun-best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

# Ember Clash — Twin-Flame Arena Duel

A complete, original two-player fighting game that plays offline in a desktop
browser from its own files. Two fighters share one screen and one keyboard in
the Ember Arena: health bars, a 60-second timer, best-of-three rounds, and a
round that ends with a winner — by K.O. or by the clock.

Entry for the [make.fun bounty "Make the best two-player fighting game"](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).

## Play

Open `game/index.html` in desktop Chrome (or serve the `game/` folder with
any static server — `node serve.ts`, then http://localhost:8080), and play
with keyboard and mouse:

- **Title** — 1: 1P vs CPU, 2: 2 players, 3: CPU vs CPU demo; click a mode
  or press Enter.
- **Fighter select** — four original fighters: Kira (Ember Fist), Rook
  (Stone Guard), Mira (Storm Blade) and Drak (Inferno Brute), each with
  their own reach, speed, health and special move.
- **P1** — A/D move, W jump, S block/crouch, F punch, G kick, H special.
- **P2** — Arrow keys move, Down block/crouch, K punch, L kick, ; special
  (numpad 1/2/3 also work).
- **In a fight** — P pause, M mute, Esc back to the title. R rematches
  after a victory.

## The fight

- **Moves with ranges** — jabs are fast and short, kicks reach further,
  crouching kicks sweep low (block them crouching), and each fighter's
  special fires a projectile with its own speed, size and damage.
- **Block** — hold away from your opponent or crouch to guard; blocking
  still takes a little chip damage, and a low sweep beats a standing guard.
- **Meter** — landing and taking hits builds your SUPER meter; spend it on
  your special. Combos are counted and shown.
- **Rounds** — first to two round wins takes the match. Hit sparks,
  hit-stop, screen shake, a slow-motion K.O. and a victory screen with
  damage and combo stats.
- **CPU opponent** — a single-player mode with a CPU that closes distance,
  blocks, jumps projectiles and mixes up attacks; a demo mode lets two
  CPUs fight while you watch.

## Tech

- 2D canvas, all art drawn in code on a canvas; all sounds synthesized
  with WebAudio (hits, blocks, specials, K.O., a bass-and-hats loop). No
  network requests, no external files, no vendored library.
- Source is split by job: `src/config.js` (fighters and tuning),
  `src/fighters.js` (state machine, hitboxes, CPU brain),
  `src/world.js` (rounds, timer, projectiles),
  `src/render.js` (stage, fighters, HUD, screens),
  `src/particles.js` (sparks, embers, dust),
  `src/audio.js` (synth sounds and music), `src/input.js` (keyboard and
  mouse), `src/shots.js` (staged scenes for screenshots),
  `src/random.js` (seeded random) and `src/main.js` (screens and loop).

## Screenshots

Four real renders of the game's own code, under `screenshots/` — the cover
shows the title screen, then a punch landing mid-fight, a special
projectile in flight against a guarding opponent, and the victory screen.
Reproduce them with `shots.json` (for example
`http://localhost:8080/?shot=clash&seed=1`).

## Hand in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored
`vendor/makefun-game.ts` library:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
