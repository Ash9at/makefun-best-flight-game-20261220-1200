# BALLAST — the only way up is to let go

[![make.fun](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/c/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/Ash9at/makefun-best-flight-game-20261220-1200/rank.svg)](https://make.fun/c/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/Ash9at/makefun-best-flight-game-20261220-1200/reward.svg)](https://make.fun/c/best-flight-game-20261220-1200)

A balloon courier over one long valley. Weight is altitude: every sandbag you
drop makes her climb, and the eight bags on the rack are your whole budget.
The wind runs east on the low road, rests in the still air, and runs back
west on the high road — so choosing a height is choosing a direction.

- **12 villages, 18 contracts, 3 wind roads** — deliver medicine, lamp oil,
  bridge timber, and finally the vaccine to Last Light at dusk.
- **Ballast physics** — each dropped bag buys +1.9 m/s of climb; burner heat
  and fuel are the slow money, bags are the fast money.
- **Aim shadow** — where the bag will land if you let go now, graded
  S/A/B/C against the village ring.
- **Basket view** — altimeter, speed, heading dials and the countable rack.

Controls: **W** burn · **S** vent · **A/D** lean · **SPACE** (or click) let a
bag go · **M** valley chart · **1/2/3** flight / chart / basket.

Play: `node serve.ts`, then open http://localhost:8080 — static files, no
network, no build step. Self-test: `node selftest.mjs` (19 checks).
