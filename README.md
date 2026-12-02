# VOIDSTORM — Neon Arcade Defender

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/aoway64/voidstorm-arcade/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/aoway64/voidstorm-arcade/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

A neon vertical space shooter for the desktop browser. Pilot the last
interceptor against escalating waves of drones, weavers, tanks and kamikaze
darts. Pure static files — no libraries, no network requests, no assets to
download. Sound is synthesized live with WebAudio.

## Play

Open `game/index.html` in a desktop browser (or serve the `game/` folder
with any static server). No build step.

- **Move:** mouse or arrow keys / WASD
- **Fire:** hold click or Space
- **Pause:** P · **Sound:** M · **Restart after game over:** R

## The game

- **Waves:** each wave buys a harder mix of four enemy types from a budget —
  weaving drones, sine-diving weavers, bullet-firing tanks, kamikaze darts
  that steer into you.
- **Combo scoring:** chained kills build a multiplier up to x8; grazing
  enemy bullets earns bonus points; clearing a wave pays a bonus.
- **Power-ups:** spread shot, rapid fire, shield (absorbs one hit), extra life.
- **Feedback:** particles, screen shake, floating score popups, synthesized
  sound effects, and a persistent best score.
- **HUD:** score across the top, lives in the top-left corner, wave and
  hostiles remaining top-right, power-up timers bottom-left.

## Screenshots

The three screenshots in `screenshots/` are real browser captures of this
build, posed deterministically with `?shot=start`, `?shot=play` and
`?shot=end` (plus `&seed=1`). See `game/src/shots.js` for how each pose
plays the real game instead of staging a mock frame.

## Structure

- `main.ts` — the make.fun harness entry: copies `game/` + `screenshots/`
  to the output and writes `dossier.json`.
- `game/index.html` + `game/src/*.js` — the game (config, seeded RNG,
  input, world rules, rendering, screenshot poses, bootstrap).
- `vendor/makefun-game.ts` — the make.fun dossier builder, vendored from
  the competition kit.

## License

MIT — see `LICENSE`.
