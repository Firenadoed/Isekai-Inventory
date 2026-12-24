# Auto-Battle

**Status:** implemented · **Updated:** 2026-12-24 · [GDD](../../GDD.md)

The headless, deterministic combat simulation that resolves packed backpacks against monster archetypes, player ghosts, and live opponents, plus the run HP progression loop.

## Rules

- **Deterministic simulation:** Combat advances in fixed 0.1s ticks with zero DOM or audio side effects inside `tickBattle`. All randomness routes through `b.rng` (`mulberry32` when seeded) so replays are byte-identical.
- **Stamina & cooldowns:** Weapons consume stamina and respect item cooldowns modified by star buffs, bag effects, Heat, and Cold. Starving stamina delays weapon swings.
- **Status & defense systems:** Supports Block, Poison, Cold, Heat, Empower, Crit, Dodge, Lifesteal, Regen, Spikes/Reflect, Mana, Resist, and Fullness (each new Fullness stack grants +1 Block up to cap).
- **Fatigue / Night:** At 17s elapsed, Night/Fatigue begins dealing escalating pressure so stall-only builds cannot deadlock matches.
- **Monster archetype kits:** Solo monster rounds use themed kits (Poison/Resist, Cold/Dodge, Armored Block/DR/Spikes, Lifesteal/Regen, Heat Ramp/Crit, Swift/Crit/Dodge, and Demon Lord boss every 10th round). Next-opponent traits preview during prep.
- **Run HP pool & R18 Victory:** Players start with a 100 HP run pool. Winning heals a small amount; losing deals round-scaled damage plus a winner-remaining-HP bonus. Reaching 0 ends the run. Clearing Round 18 awards Run Victory with an opt-in Endless Mode (R19+ scaling).
- **Loss-cause diagnostics:** On defeat, `BattleResultCard` surfaces targeted counter tips (e.g. missing weapon, stamina starvation, high poison/cold, heavy block, fatigue, close fight, enemy sustain).

## Numbers

| Parameter | Value | Source |
|---|---|---|
| Simulation tick | `0.1`s fixed step | `src/game/battle.ts` (`TICK`) |
| Combatant HP (R1–R18) | `25, 35, 45, 55, 65, 80, 95, 110, 130, 150, 175, 200, 225, 250, 275, 300, 325, 350` (clamped at 350) | `src/game/items.ts` (`HP_BY_ROUND`) |
| Base max stamina | `5` (+ bag bonuses) | `src/game/battle.ts` |
| Fullness cap | `20` (+1 Block per new stack) | `src/game/battle.ts` (`FULLNESS_MAX`) |
| Fatigue / Night start | `elapsed >= 17`s | `src/game/battle.ts` |
| Run HP pool / win heal | `100` max HP / `+3` HP on win | `src/game/items.ts` (`RUN_MAX_HP`, `RUN_WIN_HEAL`) |
| Run loss base damage | R1–R3: `2 / 4 / 6`; R4+: `min(30, 8 + (r - 4) * 2)` + up to `+10` winner HP bonus | `src/game/items.ts` (`runBaseDamageForRound`) |
| Endless scaling (R19+) | `+14%` HP/round, `+1.4` dmg/round, `+4` start Block/round, `+1` Empower per 3 Endless rounds | `src/game/items.ts` |

## Edge cases

- **No-weapon builds:** A backpack with zero weapons still runs to Fatigue or thorns/poison resolution; if lost, loss diagnostics explicitly flag the missing weapon.
- **Simultaneous lethal ticks:** Both combatants resolve tick effects deterministically in fixed order; seeded PvP replays produce the same winner on every client.

## History

- **2026-12-24:** Documented deterministic tick engine, combat constants, monster archetype kits, Run HP pool, Round 18 victory, Endless scaling, and loss-cause diagnostics.
