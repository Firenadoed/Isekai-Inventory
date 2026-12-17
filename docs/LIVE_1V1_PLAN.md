# Live 1v1 Rooms — Implementation Plan

> Status (2026-12-16): **PAUSED by user decision** ("dont do the 1v1 for now").
> The implementing agent was cancelled mid-task. Solo monster runs and async
> ghost battles are unaffected and remain the live game. Resume from this
> document when the user says so; do not rebuild from scratch — staged pieces
> are inventoried in §6.
>
> Companion docs: `CONTEXT.md` (project state, §11 update protocol),
> `COLOR_SCHEME.md`, `REFRAME.md`, `README.md`.

---

## 1. Goal and match format

Two players, one room, **15 synchronized rounds**. Both players run their own
economy/backpack independently (own gold, shop, stash, lives); only the round
clock and round type are shared. Prep has no turn order — both build at the
same time, then lock in.

| Rounds | Type | Battle |
|---|---|---|
| 1–3 | Monster | Each player fights their **own** seeded monster from the shared round tier |
| 4 | PvP | Each fights the **other player's locked build** |
| 5–7 | Monster | Own monsters, harder tiers |
| 8 | PvP | Locked builds |
| 9–11 | Monster | Own monsters |
| 12 | PvP | Locked builds |
| 13–14 | Monster | Elite tiers |
| 15 | Boss race | Each races their **own seeded Demon Lord** |

- Lives: existing 5-life run rule per player; running out ends the match.
- Winner: more round wins after round 15; tie-break = round-15 remaining HP
  fraction; still tied = draw. (Alternative under consideration: round 15 as a
  final PvP instead of the boss race — decide before resuming, see §7.)
- Prep timer: 60s per round (display + auto-lock on expiry). Result wait
  timeout: 20s before moving on without the peer's result (currently staged
  constants in `src/game/liveMatch.js`: `MATCH_ROUNDS=15`, `PREP_SECONDS=60`,
  `MATCH_LIVES=5`, `RESULT_TIMEOUT_MS=20000`, `PVP_ROUNDS=[4,8,12]`,
  `BOSS_ROUND=15`).

## 2. Architecture

```
Player A client                          Player B client
  prep (own shop/gold/backpack locally)    prep (own shop/gold/backpack locally)
        |  LOCK(build snapshot, round)           |
        +---------- Supabase Realtime -----------+
        |      channel live-room-<CODE>          |
        +---- presence + broadcast messages -----+
        |                                        |
  battle locally (seeded, deterministic)   battle locally (same seed/builds)
        |  RESULT(round, outcome, hpFrac)        |
        +---------- broadcast -------------------+
  advance round together (goldForRound income, shop refresh)
```

Key design decisions already made (keep them):

1. **Deterministic battles.** Both clients simulate the same battle from the
   same two builds + a shared per-round seed and must reach identical results.
   This requires every random roll on the battle path to go through an
   injectable RNG. **Done and landed:** `src/game/rng.js` (mulberry32 +
   `seedFromString`) and seeded plumbing in `src/game/battle.js`
   (`createBattle(..., {seed})` sets `b.rng`; without a seed, `Math.random`
   and solo behaviour are unchanged). Verify before building on it (§6).
2. **Transport-agnostic protocol.** `src/game/liveMatch.js` is a pure,
   headlessly-testable reducer: phases `lobby → prep → locked-wait → battle →
   round-result → next-round/match-end`, messages `hello / lock / result /
   forfeit / rematch / leave`, room codes (5 chars, unambiguous alphabet),
   scoring and tie-breaks. Transports deliver plain-object messages.
3. **Casual trust model for v1.** Build snapshots are validated with
   `sanitizeLayout` + a weapons-present check; results are self-reported but
   *reproducible* — a peer can re-simulate your battle from your snapshot +
   seed, so blatant result lies are detectable. This is **not ranked-safe**
   (a modified client can still forge builds); see §5 phase 2.

## 3. Remaining build steps (in order)

### Step A — Verify and finish the staged foundations
- [ ] Run/extend headless tests for `src/game/liveMatch.js`: state transitions
      (lobby→prep→locked→battle→result→next), schedule (monster/PvP/boss
      rounds), scoring + tie-break + draw, forfeit, rematch reset,
      snapshot validation (reject overlapping/over-socketed layouts).
- [ ] Prove determinism end-to-end: same builds + same seed simulated twice
      (two independent `createBattle` runs) produce identical winner and HP
      trace; different seed diverges. Include trigger chance rolls and
      floaters' RNG (already routed through `battleRng` — confirm by grep
      that no bare `Math.random` remains on the battle path).
- [ ] Confirm `makeMonster(round, rng)` seeded generation is reproducible
      (per-player monster seeds: `seedFromString(matchSeed + round + playerId)`).

### Step B — Transport (`src/game/liveTransport.js`, not yet written)
- [ ] Add `@supabase/supabase-js`; lazy dynamic import (keep it out of the
      main bundle, like Three.js).
- [ ] `SupabaseTransport`: Realtime channel `live-room-<CODE>`, Presence for
      join/leave/peer-count, Broadcast for `lock`/`result`/`forfeit`/
      `rematch`/`leave` messages. Reconnect handling: on disconnect mark peer
      gone → forfeit after a grace period.
- [ ] `InMemoryTransport` pair for headless tests (two protocol instances
      exchanging locks/results without any network).
- [ ] Env guard: read `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` (same
      vars as ghosts). Missing env → transport reports "not configured" and
      the UI shows setup instructions; never fake a connection.
- [ ] Protocol version field in `hello` (engine/protocol mismatch = refuse
      to start with a clear message).

### Step C — UI and App integration
- [ ] Menu: "Live 1v1" entry (top-right area near the gear, no emoji — SVG/text
      as per house rules). Opens the Live Room panel: Create Room (shows the
      5-char code + waiting-for-opponent presence state), Join by code,
      Leave. Both players ready → match starts.
- [ ] Prep phase (live mode only): Start Battle is replaced by **Lock Build**
      (button in the pinned bottom block of the right column, id preserved
      pattern `battle-start-btn`); 60s countdown display; "Opponent locked"
      indicator; auto-lock at 0s with current build. Solo mode untouched.
- [ ] Round flow: after both locks (or timeout), resolve the round type:
      monster rounds — generate own seeded monster, run existing battle stage;
      PvP rounds — build opponent combatant from peer snapshot
      (`combatantFromPlaced` on the received layout) with the shared round
      seed; boss round — own seeded Demon Lord. Battle stage, effects, and
      Three.js trails are reused unchanged.
- [ ] After battle: send `result` (outcome + own HP fraction), show waiting
      for peer (20s timeout), then advance both clients via the existing
      `handleNextRound` economy flow (goldForRound income, shop refresh with
      reserved carry-over, lives update). Round 15 or lives-out → match-end
      banner with Rematch (same room, new seed) and Leave.
- [ ] Disconnect/peer-leave mid-match → forfeit win banner. 
- [ ] Keep the locked-viewport prep layout (1366×768 unscrollable main view,
      per-column internal scroll) intact at every step.

### Step D — Verification
- [ ] `npm.cmd run build` green; bundle delta reported (supabase-js lazy chunk).
- [ ] Headless: determinism suite, protocol reducer suite, in-memory
      two-client full-match simulation (15 rounds to a winner, no network).
- [ ] Manual two-client test: two browsers/profiles (or two machines) with a
      real Supabase project — create, join, lock, PvP round, disconnect
      forfeit. Requires the env setup in §4.
- [ ] Screenshots at 1366×768 and 1920×1080 (prep live state, battle vs peer,
      match-end banner) with no overlaps/clipping.

## 4. Backend setup required (Supabase)

1. Create/open the Supabase project (same project as ghosts is fine).
2. Enable **Realtime** (Database → Replication / Realtime settings) — the
   broadcast/presence channel needs no tables for v1.
3. Set in `.env.local` (and in Vercel env vars for deployment, then redeploy):
   `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (see `.env.example`).
   The anon key is safe in browser code; never expose `service_role`.
4. No schema change needed for v1 (rooms are ephemeral channels, not rows).

## 5. Anti-cheat phases

- **V1 (this plan): casual trust.** Snapshot validation only; results are
  reproducible from seed+builds, so disputes can be audited after the fact.
- **V2 (ranked, future):** Supabase Edge Function re-simulates every PvP/boss
  battle server-side from the locked snapshots + seed, signs the result, and
  clients only render the returned log. Requires the seeded engine to be
  byte-stable across versions — pin engine version in the protocol now.

## 6. Current state of staged work (verified 2026-12-16)

| Piece | State |
|---|---|
| `src/game/rng.js` (mulberry32, seedFromString) | Present |
| Seeded RNG plumbing in `src/game/battle.js` (`createBattle {seed}`, `battleRng` everywhere on the battle path; solo default unchanged) | Present, build passes |
| `src/game/liveMatch.js` (pure protocol: schedule, phases, messages, scoring, room codes) | Present, **unverified** — the implementing agent was cancelled before its test report; run Step A tests first |
| `src/game/liveTransport.js` (Supabase/InMemory transports) | **Not written** |
| Live UI (menu entry, room panel, Lock Build, sync) | **Not built** — solo/ghost game untouched (except the additive seeded-RNG plumbing above) |
| `CONTEXT.md` §8l | In-flight note from the cancelled agent; treat as superseded by this plan |

`npm.cmd run build` passes with the staged files present (38 modules);
nothing in `src/` imports `liveMatch.js` yet.

## 7. Open decisions (resolve before resuming)

1. Round 15: boss race (current staged design) or final PvP showdown?
2. Prep timer: 60s flat for all rounds, or scaling (30s monster rounds /
   90s PvP rounds)?
3. Rematch: same room + new seed (current instinct) vs back to lobby?
4. Ranked ladder expectations: is v1 explicitly casual-only in UI copy?

## 8. Acceptance criteria for "live 1v1 done"

- [ ] Two browsers on different networks create/join by code and complete a
      full 15-round match (or earlier lives-out finish) with correct winner.
- [ ] Both clients show identical battle outcomes every round (determinism),
      including PvP rounds against each other's builds.
- [ ] Disconnect mid-match produces a forfeit win for the remaining player.
- [ ] Solo monster/ghost modes, recipes, shop economy, and battle effects
      behave exactly as before (regression checks green).
- [ ] Works deployed (Vercel + Supabase env) and locally via `npm.cmd run dev`.
