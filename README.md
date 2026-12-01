# SKIMCORE

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/airdropjepe45-svg/arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/airdropjepe45-svg/arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An entry for [make.fun's best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

Single-screen arena survival. Thread enemy bullets through the dashed skim ring around your ship to feed the multiplier — x2, x4, x8, x16 — and every kill pays out at that rate. Take a hit and the chain shatters. Risk is the scoring system.

- 15 waves of escalating patterns, boss (Hexcore Dreadnought, 4 attack patterns) on waves 5, 10 and 15
- 3 enemy types: chaser, shooter, dasher
- 6 power-ups: shield, rapid fire, spread shot, magnet, slow-mo, extra life
- 3 lives, game over screen with final score, instant restart
- WebAudio synth sound effects, particles, screen shake

## Controls

- **WASD / arrow keys** — move
- **Mouse** — aim, hold to shoot
- **P** — pause · **R** — restart

## Run it

Static files, no build step: serve `game/` with any static HTTP server, or run `node serve.ts` and open http://localhost:8080. `node main.ts` (with `MAKEFUN_OUTPUT_DIR` set) hands the game in the way the grader does.
