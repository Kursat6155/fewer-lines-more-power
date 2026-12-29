# Fewer Lines, More Power: Braess' Paradox on a Power Grid

A browser game and checked JavaScript model of Braess' paradox in a small power grid.

### [▶ Play in your browser](https://kursat6155.github.io/fewer-lines-more-power/) (five grids, and a new one every day)

[![Power lines are switched off one after another. The delivered power falls or stalls at first and then rises far above the start.](docs/img/game.gif)](https://kursat6155.github.io/fewer-lines-more-power/)

[![CI](https://github.com/Kursat6155/fewer-lines-more-power/actions/workflows/ci.yml/badge.svg)](https://github.com/Kursat6155/fewer-lines-more-power/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![No dependencies](https://img.shields.io/badge/dependencies-none-blue.svg)

Switch off a power line and the grid can deliver **more**. In the first grid of this game it goes from 60 to 100 MW. Can you find the best combination?

## Why does this happen?

Electricity does not look for free space. It splits over all paths by a law of physics. A short, thin line attracts more flow than it can carry, and once it is full, nothing more can be sent, even if every other line is almost empty. Remove the thin line, and the wide ones take over.

This is Braess' paradox, first described for road traffic in 1968. In 2022 researchers [demonstrated it experimentally in an AC power grid](https://doi.org/10.1038/s41467-022-32917-6).

## Three things to find out

1. **Can the best next step be wrong?** Yes. In grids 2 to 5 it leads to a dead end. A step that looks worse can be the right one.
2. **How good can it get?** The maximum shown is not a guess. The program calculates every combination, up to 8,192 of them.
3. **What does the grid want?** It minimises something, just not what we care about. [The proof is five lines long](docs/PROOF.md#4-what-the-grid-optimises-instead).

## The idea behind it

| Level | Topic | Where |
| --- | --- | --- |
| Beginner | The paradox with three lines and fractions | [Part 1](docs/PROOF.md#1-an-example-you-can-do-in-your-head) |
| Intermediate | How power splits, and what limits a grid | [Part 2](docs/PROOF.md#2-the-law-behind-the-split) |
| Advanced | Maximum flow as an upper bound, and why the search is hard | [Part 3](docs/PROOF.md#3-limits-that-no-switching-can-beat) |
| Advanced | Thomson's principle and the reason for the paradox | [Part 4](docs/PROOF.md#4-what-the-grid-optimises-instead) |

## Use the code

```js
import { allOn, best, deliver, level } from "./web/js/switching.js";

const grid = level(0);
deliver(grid, allOn(grid)).power;   // 60
best(grid).power;                   // 100
```

## How it is checked

```bash
node --test tests_web/*.test.mjs
```

The tests confirm both circuit laws in 2,000 random switchings, compare every maximum with an upper bound from a separate maximum flow calculation, and check that an extra line always lowers the losses, even when it lowers the delivery.

## Limits

**Do not switch off lines in a real grid because of this game.** Operators must survive the sudden loss of any line, and every line that is off makes that harder. The model is linear, with one plant and fixed shares for the cities. [Part 5](docs/PROOF.md#5-from-the-game-to-real-grids) lists what is missing.

## Related projects

- [guard-the-grid](https://github.com/Kursat6155/guard-the-grid): stop false meter readings that no alarm can see, at the lowest possible price
- [grid-operator-sim](https://github.com/Kursat6155/grid-operator-sim): keep a power grid alive in a browser game on real grid physics
- [lightest-bridge](https://github.com/Kursat6155/lightest-bridge): draw a bridge and compare it with the provably lightest one

## Related simulations

- [Pathfinding](https://eigenarium.com/en/sim/pathfinding/): how algorithms search networks for the best route.

[Eigenarium](https://eigenarium.com/en/) is my free, open collection of interactive science simulations.

## Contribute

A grid with a stronger paradox, a clearer proof or a translation is welcome as an [issue](https://github.com/Kursat6155/fewer-lines-more-power/issues).

## Citation and author

I study Engineering Technology for Strategy and Security (STRATEGOS) at the University of Genoa. This is an independent project, not course material. Citation data is in [`CITATION.cff`](CITATION.cff). Written by [Kürşat Deniz](https://github.com/Kursat6155) ([kursatdeniz.me](https://kursatdeniz.me)). MIT licence.
