// Live Arena protocol: N-player (2-4) last-man-standing, pure and
// transport-agnostic like liveMatch.ts (the 1v1 reducer is untouched).
// No DOM, no sockets here -- a transport delivers the same plain-object
// messages this module reduces, and every client runs reduceArenaMatch
// locally so all copies of the state converge on the same transitions.
//
// Match shape (open-ended rounds until one player is left):
//   every round except every 5th : monster round. Each alive player fights
//     their OWN seeded monster (seed from code+round+playerId, see
//     seedForArenaMonsterBattle). Results are independent per player.
//   every 5th round (5, 10, 15, ...) : PvP round. Alive players sorted by
//     id are paired (0,1) and (2,3). With 3 alive the odd player fights a
//     "ghost" copy of the first alive player's locked build (damage from
//     the ghost pairing applies only to the odd player). Both clients in a
//     real pairing simulate the same canonical battle (lower id as the
//     player side, shared seedForArenaPvP) -- that simulation and the
//     outcome flip for the non-canonical side are the app layer's job;
//     this module only reduces the reported results.
// Damage: everyone starts on a 100-point pool (RUN_MAX_HP). A loss costs
// runLossDamage(round, winnerRemainingHp) (round base + remaining-HP bonus
// capped at +10). A win heals +RUN_WIN_HEAL, capped at 100. Pool <= 0 means
// eliminated; places are assigned by elimination order (players eliminated
// on the same round are ranked by pool before damage, then hpFrac). The
// match ends when at most one player is alive: the last alive player wins,
// or if everyone alive died on the same round the player with the highest
// pool before damage (tie-break hpFrac) wins -- an exact tie is a draw.
//
// winnerRemainingHp units: absolute HP remaining on the WINNING side of the
// reporter's battle. Monster loss: the monster's remaining HP as reported
// by the loser (the only reporter; the +10 bonus cap bounds a padded
// value). PvP loss: the winner's own remaining HP, taken from the WINNER's
// own result message when both pair members reported (canonical sims
// agree, so either report should match; the winner's is authoritative);
// if the winner's report is missing or disagrees about who won, fall back
// to the loser's reported winnerRemainingHp. Ghost loss: the ghost
// combatant's remaining HP as reported by the odd player (only reporter
// of the ghost battle).
//
// Phases: lobby -> prep -> locked-wait -> battle -> round-result ->
// (advance) -> prep ... -> match-end.
//
// ANTI-CHEAT (honest v1): same trust model as liveMatch.ts -- snapshots
// are validated with sanitizeLayout plus a weapons-present check, battle
// outcomes are self-reported. Casual play only, not ranked-safe.

import { RUN_MAX_HP, RUN_WIN_HEAL, runLossDamage } from "./items.ts";
import type { PlacedItem } from "./items.ts";
import {
  validateBuildSnapshot, buildSnapshotFromPlaced, normalizeRoomCode,
  seedForPvP, seedForMonsterBattle, isUuid, generateMatchId, deriveNextMatchId,
} from "./liveMatch.ts";

export type ArenaPhase = "lobby" | "prep" | "locked-wait" | "battle" | "round-result" | "match-end";
export type ArenaOutcome = "win" | "loss";

export interface ArenaPlayer {
  id: string;
  name: string;
  pool: number;
  lockedRound: number;
  alive: boolean;
  place?: number;
  rematch?: boolean;
}

export interface ArenaResultRec {
  outcome: ArenaOutcome;
  hpFrac: number;
  winnerRemainingHp: number;
}

export interface ArenaState {
  phase: ArenaPhase;
  code: string;
  matchId: string;
  matchSeq: number;
  localId: string | null;
  players: Record<string, ArenaPlayer>;
  // builds[pid][round] = sanitized placed snapshot locked for that round.
  builds: Record<string, Record<string, PlacedItem[]>>;
  // results[pid][round] = that player's reported result for that round.
  results: Record<string, Record<string, ArenaResultRec>>;
  round: number;
  hostId: string;
  started: boolean;
  winnerId: string | null;
  draw: boolean;
  endReason: string | null;
  lastError: string | null;
  lastTransition: string | null;
}

export interface ArenaEvent {
  type?: string;
  from?: string | null;
  peerId?: string | null;
  name?: string;
  hostId?: string;
  matchId?: string;
  round?: number;
  build?: any;
  outcome?: string;
  hpFrac?: number;
  winnerRemainingHp?: number;
  [key: string]: any;
}

export interface ArenaPairing {
  kind: "monster" | "pvp" | "ghost";
  a: string;
  b: string | null;
  ghostOf: string | null;
}

export const ARENA_MAX_PLAYERS = 4;
export const ARENA_MIN_PLAYERS = 2;
export const ARENA_START_POOL = RUN_MAX_HP;
export const ARENA_PVP_EVERY = 5;

export const ARENA_MSG = {
  HELLO: "hello",
  START: "start",
  LOCK: "lock",
  RESULT: "result",
  FORFEIT: "forfeit",
  REMATCH: "rematch",
  LEAVE: "leave",
};

// Round schedule (local to arena; liveMatch's roundKind has a boss round
// and fixed PvP rounds, neither of which applies here): every 5th round
// is PvP, everything else is a monster round. Round 15 is PvP (15 % 5 = 0).
export function arenaRoundKind(round: number): "monster" | "pvp" | null {
  const r = round | 0;
  if (r < 1) return null;
  return r % ARENA_PVP_EVERY === 0 ? "pvp" : "monster";
}

export function isArenaPvPRound(round: number): boolean {
  return arenaRoundKind(round) === "pvp";
}

// Pairings for one round from the alive player ids (sorted inside for
// determinism). Monster rounds: one monster pairing per alive player.
// PvP rounds: pairs (0,1), (2,3) in sorted order; with 3 alive the odd
// player (index 2) gets a ghost pairing against the first alive player's
// build. A single alive player has no pairings (the match is over).
export function pairingsForRound(aliveIds: string[], round: number): ArenaPairing[] {
  const ids = [...new Set(aliveIds.filter(Boolean))].sort();
  if (arenaRoundKind(round) !== "pvp") {
    return ids.map((id) => ({ kind: "monster" as const, a: id, b: null, ghostOf: null }));
  }
  if (ids.length < 2) return [];
  const pairs: ArenaPairing[] = [];
  for (let i = 0; i + 1 < ids.length; i += 2) {
    pairs.push({ kind: "pvp", a: ids[i], b: ids[i + 1], ghostOf: null });
  }
  if (ids.length % 2 === 1) {
    const odd = ids[ids.length - 1];
    pairs.push({ kind: "ghost", a: odd, b: ids[0], ghostOf: ids[0] });
  }
  return pairs;
}

// Seeds (app-layer battle generation): monster battles are per-player
// seeded from code+round+playerId; PvP battles share code+round so both
// clients simulate the identical canonical battle.
export function seedForArenaPvP(code: unknown, round: number): number {
  return seedForPvP(code, round);
}
export function seedForArenaMonsterBattle(code: unknown, round: number, playerId: string): number {
  return seedForMonsterBattle(code, round, playerId);
}

// State -------------------------------------------------------------------
function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)); }
const clamp01 = (v: number): number => Math.max(0, Math.min(1, typeof v === "number" && Number.isFinite(v) ? v : 0));
const clampHp = (v: unknown): number => Math.max(0, typeof v === "number" && Number.isFinite(v) ? v : 0);
function sanitizeName(name: unknown, fallback = "Player"): string {
  const n = String(name ?? "").trim().slice(0, 24);
  return n || fallback;
}

function freshPlayer(id: string, name?: string): ArenaPlayer {
  return { id, name: sanitizeName(name), pool: ARENA_START_POOL, lockedRound: 0, alive: true, rematch: false };
}

export function createArenaState(opts: { code?: unknown; playerId?: string | null; name?: string; hostId?: string; matchId?: string; matchSeq?: number } = {}): ArenaState {
  const players: Record<string, ArenaPlayer> = {};
  if (opts.playerId) players[opts.playerId] = freshPlayer(opts.playerId, opts.name || "You");
  return {
    phase: "lobby",
    code: normalizeRoomCode(opts.code),
    matchId: isUuid(opts.matchId) ? opts.matchId : generateMatchId(),
    matchSeq: Math.max(1, (opts.matchSeq ?? 1) | 0),
    localId: opts.playerId || null,
    players,
    builds: {},
    results: {},
    round: 1,
    hostId: opts.hostId ?? opts.playerId ?? "",
    started: false,
    winnerId: null,
    draw: false,
    endReason: null,
    lastError: null,
    lastTransition: null,
  };
}

export function aliveIdsOf(state: ArenaState): string[] {
  return Object.values(state.players).filter((p) => p.alive).map((p) => p.id).sort();
}

export function buildFor(state: ArenaState, pid: string, round: number): PlacedItem[] | null {
  return state.builds[pid]?.[String(round)] || null;
}

export function resultFor(state: ArenaState, pid: string, round: number): ArenaResultRec | null {
  return state.results[pid]?.[String(round)] || null;
}

// Final / in-progress ordering: placed players first by place, then the
// rest by pool (desc), latest hpFrac (desc), id.
export function arenaStandings(state: ArenaState): ArenaPlayer[] {
  const lastFrac = (p: ArenaPlayer): number => {
    const rounds = state.results[p.id] ? Object.keys(state.results[p.id]).map(Number) : [];
    const last = rounds.length ? Math.max(...rounds) : null;
    return last != null ? (resultFor(state, p.id, last)?.hpFrac ?? 0) : 0;
  };
  return Object.values(state.players).sort((x, y) => {
    if (x.place != null || y.place != null) {
      if (x.place == null) return 1;
      if (y.place == null) return -1;
      if (x.place !== y.place) return x.place - y.place;
    }
    if (x.pool !== y.pool) return y.pool - x.pool;
    const fx = lastFrac(x), fy = lastFrac(y);
    if (fx !== fy) return fy - fx;
    return x.id < y.id ? -1 : x.id > y.id ? 1 : 0;
  });
}

// Internal helpers ---------------------------------------------------------
function storeBuild(state: ArenaState, pid: string, round: number, placed: PlacedItem[]): void {
  if (!state.builds[pid]) state.builds[pid] = {};
  state.builds[pid][String(round)] = placed;
}

function storeResult(state: ArenaState, pid: string, round: number, rec: ArenaResultRec): void {
  if (!state.results[pid]) state.results[pid] = {};
  state.results[pid][String(round)] = rec;
}

function maybeBattle(state: ArenaState): boolean {
  if (!state.started) return false;
  if (state.phase !== "prep" && state.phase !== "locked-wait") return false;
  const alive = aliveIdsOf(state);
  if (alive.length >= 2 && alive.every((id) => state.players[id].lockedRound === state.round)) {
    state.phase = "battle";
    state.lastTransition = "locked-wait->battle";
    return true;
  }
  return false;
}

function updateWaitPhase(state: ArenaState): void {
  if (state.phase !== "prep" && state.phase !== "locked-wait") return;
  const me = state.localId ? state.players[state.localId] : undefined;
  state.phase = me && me.alive && me.lockedRound === state.round ? "locked-wait" : "prep";
}

// Apply this round's reported outcomes to the pools and either advance to
// the next round's prep or end the match. Missing results (only possible
// via a result-timeout) are simply not scored this round.
function applyRoundDamage(state: ArenaState): void {
  const round = state.round;
  const aliveBefore = aliveIdsOf(state);
  if (!aliveBefore.length) return;
  const poolBefore: Record<string, number> = {};
  const fracBefore: Record<string, number> = {};
  for (const id of aliveBefore) {
    poolBefore[id] = state.players[id].pool;
    fracBefore[id] = resultFor(state, id, round)?.hpFrac ?? 0;
  }
  // Winner-side remaining HP for a loss, per the pairing rules in the
  // header comment (winner's own report preferred for real PvP pairs).
  const partnerOf = new Map<string, ArenaPairing>();
  for (const pr of pairingsForRound(aliveBefore, round)) {
    partnerOf.set(pr.a, pr);
    if (pr.kind === "pvp" && pr.b) partnerOf.set(pr.b, pr);
  }
  for (const id of aliveBefore) {
    const res = resultFor(state, id, round);
    if (!res) continue;
    const p = state.players[id];
    if (res.outcome === "win") {
      p.pool = Math.min(RUN_MAX_HP, p.pool + RUN_WIN_HEAL);
      continue;
    }
    const pairing = partnerOf.get(id);
    let winnerHp = res.winnerRemainingHp;
    if (pairing && pairing.kind === "pvp" && pairing.b) {
      const partnerId = pairing.a === id ? pairing.b : pairing.a;
      const partnerRes = resultFor(state, partnerId, round);
      if (partnerRes && partnerRes.outcome === "win") winnerHp = partnerRes.winnerRemainingHp;
    }
    p.pool = Math.max(0, p.pool - runLossDamage(round, winnerHp));
  }
  const newlyDead = aliveBefore.filter((id) => state.players[id].pool <= 0);
  // Simultaneous eliminations: better pool before damage, then hpFrac,
  // then id (deterministic internal ordering only).
  const rankedDead = [...newlyDead].sort((x, y) =>
    (poolBefore[y] - poolBefore[x]) || (fracBefore[y] - fracBefore[x]) || (x < y ? -1 : x > y ? 1 : 0));
  for (const id of newlyDead) state.players[id].alive = false;
  const remaining = aliveBefore.filter((id) => state.players[id].alive);

  if (remaining.length === 1) {
    const winner = remaining[0];
    state.players[winner].place = 1;
    rankedDead.forEach((id, i) => { state.players[id].place = 2 + i; });
    state.winnerId = winner;
    state.draw = false;
    state.endReason = "last-alive";
    state.phase = "match-end";
    state.lastTransition = "round-result->match-end(last-alive)";
    return;
  }
  if (remaining.length === 0) {
    const tiedTop = rankedDead.length >= 2
      && poolBefore[rankedDead[0]] === poolBefore[rankedDead[1]]
      && fracBefore[rankedDead[0]] === fracBefore[rankedDead[1]];
    if (tiedTop) {
      state.winnerId = null;
      state.draw = true;
      rankedDead.forEach((id, i) => { state.players[id].place = i < 2 ? 1 : i + 1; });
    } else {
      state.winnerId = rankedDead[0];
      state.draw = false;
      rankedDead.forEach((id, i) => { state.players[id].place = i + 1; });
    }
    state.endReason = "elimination";
    state.phase = "match-end";
    state.lastTransition = "round-result->match-end(elimination)";
    return;
  }
  rankedDead.forEach((id, i) => { state.players[id].place = remaining.length + 1 + i; });
  state.round += 1;
  state.phase = "prep";
  state.lastTransition = "round-result->next-round->prep";
}

function allAliveReported(state: ArenaState): boolean {
  const alive = aliveIdsOf(state);
  return alive.length > 0 && alive.every((id) => resultFor(state, id, state.round) != null);
}

function finishIfOneAlive(state: ArenaState): boolean {
  const alive = aliveIdsOf(state);
  if (alive.length > 1 || !state.started) return false;
  if (alive.length === 1) {
    state.players[alive[0]].place = 1;
    state.winnerId = alive[0];
    state.draw = false;
  } else {
    state.winnerId = null;
    state.draw = true;
  }
  state.endReason = "forfeit";
  state.phase = "match-end";
  state.lastTransition = "leave->match-end(forfeit)";
  return true;
}

function maybeRematchReset(state: ArenaState): ArenaState {
  const present = Object.values(state.players);
  if (state.phase !== "match-end" || present.length < ARENA_MIN_PLAYERS) return state;
  if (!present.every((p) => p.rematch)) return state;
  const preserved = present.map((p) => ({ id: p.id, name: p.name })).sort((a, b) => (a.id < b.id ? -1 : 1));
  const myName = state.localId ? state.players[state.localId]?.name : undefined;
  const hostId = state.players[state.hostId] ? state.hostId : (preserved[0]?.id ?? state.hostId);
  const nextSeq = (state.matchSeq || 1) + 1;
  const next = createArenaState({
    code: state.code,
    playerId: state.localId,
    name: myName || "You",
    hostId,
    matchId: deriveNextMatchId(state.matchId, nextSeq),
    matchSeq: nextSeq,
  });
  next.players = {};
  for (const { id, name } of preserved) next.players[id] = freshPlayer(id, name);
  if (next.localId && !next.players[next.localId]) next.players[next.localId] = freshPlayer(next.localId, myName || "You");
  next.started = true;
  next.phase = "prep";
  next.round = 1;
  next.lastTransition = "match-end->rematch->prep";
  return next;
}

function removePlayer(state: ArenaState, pid: string): void {
  delete state.players[pid];
  if (state.hostId === pid) {
    const rest = Object.keys(state.players).sort();
    state.hostId = rest[0] ?? "";
  }
}

// Pure reducer: reduceArenaMatch(state, event) -> new state (input untouched).
// Events are the wire messages:
export function reduceArenaMatch(input: ArenaState, event?: ArenaEvent | null): ArenaState {
  const state = clone(input);
  if (!event || !event.type) return state;
  const from = event.from || event.peerId || null;

  switch (event.type) {
    case "hello":
    case "peer-joined": {
      const pid = from || (event as any).playerId || null;
      if (!pid) return state;
      if (!state.hostId && event.hostId) state.hostId = event.hostId;
      if (isUuid(event.matchId) && !state.started && state.phase === "lobby" && pid === state.hostId) {
        state.matchId = event.matchId;
      }
      const existing = state.players[pid];
      if (existing) {
        if (event.name) existing.name = sanitizeName(event.name, existing.name);
        return state;
      }
      if (state.started || state.phase !== "lobby") { state.lastError = "arena already started"; return state; }
      if (Object.keys(state.players).length >= ARENA_MAX_PLAYERS) { state.lastError = `arena full (max ${ARENA_MAX_PLAYERS} players)`; return state; }
      state.players[pid] = freshPlayer(pid, event.name);
      return state;
    }
    case "start": {
      if (state.started || state.phase !== "lobby") { state.lastError = "arena already started"; return state; }
      if (!state.hostId && from) state.hostId = from;
      if (!state.hostId || (from && from !== state.hostId)) { state.lastError = "only the host can start the arena"; return state; }
      const count = Object.keys(state.players).length;
      if (count < ARENA_MIN_PLAYERS) { state.lastError = `arena needs at least ${ARENA_MIN_PLAYERS} players`; return state; }
      if (count > ARENA_MAX_PLAYERS) { state.lastError = `arena is full (max ${ARENA_MAX_PLAYERS} players)`; return state; }
      if (isUuid(event.matchId)) state.matchId = event.matchId;
      for (const p of Object.values(state.players)) {
        p.pool = ARENA_START_POOL; p.alive = true; p.lockedRound = 0; p.rematch = false; delete p.place;
      }
      state.started = true;
      state.phase = "prep";
      state.round = 1;
      state.lastTransition = "lobby->start->prep";
      state.lastError = null;
      return state;
    }
    case "lock": {
      if (((event.round || 0) | 0) !== state.round) { state.lastError = "lock for wrong round"; return state; }
      if (state.phase !== "prep" && state.phase !== "locked-wait") { state.lastError = `lock in phase ${state.phase}`; return state; }
      if (!from) { state.lastError = "lock without sender"; return state; }
      const p = state.players[from];
      if (!p) { state.lastError = "lock from unknown player"; return state; }
      if (!p.alive) { state.lastError = "lock from eliminated player"; return state; }
      if (p.lockedRound === state.round) { state.lastError = "already locked for this round"; return state; }
      const placed = validateBuildSnapshot(event.build);
      if (!placed) { state.lastError = "invalid build snapshot"; return state; }
      storeBuild(state, from, state.round, placed);
      p.lockedRound = state.round;
      if (!maybeBattle(state)) updateWaitPhase(state);
      return state;
    }
    case "result": {
      if (((event.round || 0) | 0) !== state.round) { state.lastError = "result for wrong round"; return state; }
      if (event.outcome !== "win" && event.outcome !== "loss") { state.lastError = "bad outcome"; return state; }
      if (state.phase !== "battle" && state.phase !== "round-result" && state.phase !== "prep" && state.phase !== "locked-wait") {
        state.lastError = `result in phase ${state.phase}`;
        return state;
      }
      if (!from) { state.lastError = "result without sender"; return state; }
      const p = state.players[from];
      if (!p) { state.lastError = "result from unknown player"; return state; }
      if (resultFor(state, from, state.round)) return state; // once per player per round
      if (!p.alive) { state.lastError = "result from eliminated player"; return state; }
      storeResult(state, from, state.round, {
        outcome: event.outcome,
        hpFrac: clamp01(event.hpFrac || 0),
        winnerRemainingHp: clampHp(event.winnerRemainingHp),
      });
      if (allAliveReported(state)) {
        state.phase = "round-result";
        applyRoundDamage(state);
        return state;
      }
      if (from === state.localId && state.phase === "battle") state.phase = "round-result";
      return state;
    }
    case "result-timeout": {
      // Local timeout fallback (mirrors liveMatch): the sender has already
      // reported, so apply damage from the reports in so far and advance;
      // unreported players are not scored this round and a late result for
      // the finished round is ignored as stale.
      const sender = from || state.localId;
      if (!sender || !resultFor(state, sender, state.round)) return state;
      if (state.phase !== "battle" && state.phase !== "round-result") return state;
      if (allAliveReported(state)) return state;
      state.phase = "round-result";
      const before = state.lastTransition;
      applyRoundDamage(state);
      state.lastTransition = `result-timeout->${state.lastTransition ?? before ?? "advance"}`;
      return state;
    }
    case "forfeit":
    case "leave": {
      if (!from || !state.players[from]) return state;
      const leaver = state.players[from];
      if (!state.started || state.phase === "lobby") {
        removePlayer(state, from);
        return state;
      }
      if (state.phase === "match-end") {
        removePlayer(state, from);
        return maybeRematchReset(state);
      }
      if (!leaver.alive) {
        // Eliminated spectator disconnecting: drop the record and let the
        // round conclude from whoever is still alive.
        removePlayer(state, from);
        if (finishIfOneAlive(state)) return state;
        if ((state.phase === "battle" || state.phase === "round-result") && allAliveReported(state)) {
          state.phase = "round-result";
          applyRoundDamage(state);
          return state;
        }
        if (!maybeBattle(state)) updateWaitPhase(state);
        return state;
      }
      // Alive player leaving/forfeiting mid-match: eliminated on the spot,
      // place = number alive including them (earlier places stay higher).
      const aliveBefore = aliveIdsOf(state).length;
      leaver.alive = false;
      leaver.place = aliveBefore;
      if (finishIfOneAlive(state)) return state;
      if ((state.phase === "battle" || state.phase === "round-result") && allAliveReported(state)) {
        state.phase = "round-result";
        applyRoundDamage(state);
        return state;
      }
      if (!maybeBattle(state)) updateWaitPhase(state);
      return state;
    }
    case "rematch": {
      if (state.phase !== "match-end" || !from) return state;
      const p = state.players[from];
      if (!p) return state;
      p.rematch = true;
      return maybeRematchReset(state);
    }
    default:
      return state;
  }
}

// Message builders ----------------------------------------------------------
export function arenaHelloMessage(state: ArenaState | null | undefined, name?: string): ArenaEvent | null {
  if (!state?.localId) return null;
  const isHost = state.localId === (state.hostId || state.localId);
  return {
    type: ARENA_MSG.HELLO,
    from: state.localId,
    name: sanitizeName(name ?? state.players[state.localId]?.name, "You"),
    hostId: state.hostId || state.localId,
    ...(isHost ? { matchId: state.matchId } : {}),
  };
}

export function arenaStartMessage(state: ArenaState | null | undefined): ArenaEvent | null {
  if (!state?.localId || state.localId !== state.hostId) return null;
  return { type: ARENA_MSG.START, from: state.localId, hostId: state.hostId, matchId: state.matchId };
}

export function arenaLockMessage(state: ArenaState | null | undefined, buildSnapshot: any): ArenaEvent | null {
  if (!state?.localId || state.round == null) return null;
  const placed = validateBuildSnapshot(buildSnapshot);
  if (!placed) return null;
  return { type: ARENA_MSG.LOCK, from: state.localId, round: state.round, build: buildSnapshotFromPlaced(placed) };
}

export function arenaResultMessage(state: ArenaState | null | undefined, outcome: string, hpFrac: number, winnerRemainingHp = 0): ArenaEvent | null {
  if (!state?.localId || (outcome !== "win" && outcome !== "loss")) return null;
  return {
    type: ARENA_MSG.RESULT, from: state.localId, round: state.round, outcome,
    hpFrac: clamp01(hpFrac), winnerRemainingHp: clampHp(winnerRemainingHp),
  };
}

export function arenaForfeitMessage(state?: ArenaState | null): ArenaEvent {
  return { type: ARENA_MSG.FORFEIT, from: state?.localId ?? null };
}

export function arenaLeaveMessage(state?: ArenaState | null): ArenaEvent {
  return { type: ARENA_MSG.LEAVE, from: state?.localId ?? null };
}

export function arenaRematchMessage(state?: ArenaState | null): ArenaEvent {
  return { type: ARENA_MSG.REMATCH, from: state?.localId ?? null };
}

// Thin session wrapper mirroring LiveMatchSession.
export class LiveArenaSession {
  state: ArenaState;
  constructor(opts?: { code?: unknown; playerId?: string; name?: string; hostId?: string }) {
    this.state = createArenaState(opts);
  }
  dispatch(event: ArenaEvent): ArenaState {
    this.state = reduceArenaMatch(this.state, event);
    return this.state;
  }
  get phase(): ArenaPhase { return this.state.phase; }
  get round(): number { return this.state.round; }
  get kind(): "monster" | "pvp" | null { return arenaRoundKind(this.state.round); }
  get isPvP(): boolean { return arenaRoundKind(this.state.round) === "pvp"; }
  get started(): boolean { return this.state.started; }
  get isHost(): boolean { return this.state.localId != null && this.state.localId === this.state.hostId; }
  get canStart(): boolean {
    return this.isHost && !this.state.started && this.state.phase === "lobby"
      && Object.keys(this.state.players).length >= ARENA_MIN_PLAYERS;
  }
  get playerCount(): number { return Object.keys(this.state.players).length; }
  get aliveIds(): string[] { return aliveIdsOf(this.state); }
  get alivePlayers(): ArenaPlayer[] { return this.aliveIds.map((id) => this.state.players[id]); }
  get myPlayer(): ArenaPlayer | null { return this.state.localId ? this.state.players[this.state.localId] ?? null : null; }
  get myPool(): number { return this.myPlayer?.pool ?? ARENA_START_POOL; }
  get myPlace(): number | undefined { return this.myPlayer?.place; }
  get amAlive(): boolean { return this.myPlayer?.alive ?? false; }
  get myLocked(): boolean {
    return this.myPlayer != null && this.myPlayer.alive && this.myPlayer.lockedRound === this.state.round;
  }
  buildFor(pid: string, round: number = this.state.round): PlacedItem[] | null { return buildFor(this.state, pid, round); }
  myBuild(round: number = this.state.round): PlacedItem[] | null {
    return this.state.localId ? buildFor(this.state, this.state.localId, round) : null;
  }
  resultFor(pid: string, round: number = this.state.round): ArenaResultRec | null { return resultFor(this.state, pid, round); }
  myResult(round: number = this.state.round): ArenaResultRec | null {
    return this.state.localId ? resultFor(this.state, this.state.localId, round) : null;
  }
  pairings(): ArenaPairing[] { return pairingsForRound(this.aliveIds, this.state.round); }
  pairingForMe(): ArenaPairing | null {
    if (!this.state.localId) return null;
    return this.pairings().find((pr) => pr.a === this.state.localId) ?? null;
  }
  standings(): ArenaPlayer[] { return arenaStandings(this.state); }
  hello(name?: string): ArenaEvent | null {
    const msg = arenaHelloMessage(this.state, name);
    if (msg) this.dispatch(msg);
    return msg;
  }
  start(): ArenaEvent | null {
    const msg = arenaStartMessage(this.state);
    if (msg) this.dispatch(msg);
    return msg;
  }
  lock(buildSnapshot: any): ArenaEvent | null {
    const msg = arenaLockMessage(this.state, buildSnapshot);
    if (msg) this.dispatch(msg);
    return msg;
  }
  submitResult(outcome: string, hpFrac: number, winnerRemainingHp = 0): ArenaEvent | null {
    const msg = arenaResultMessage(this.state, outcome, hpFrac, winnerRemainingHp);
    if (msg) this.dispatch(msg);
    return msg;
  }
  forfeit(): ArenaEvent {
    const msg = arenaForfeitMessage(this.state);
    this.dispatch(msg);
    return msg;
  }
  leave(): ArenaEvent {
    const msg = arenaLeaveMessage(this.state);
    this.dispatch(msg);
    return msg;
  }
  requestRematch(): ArenaEvent {
    const msg = arenaRematchMessage(this.state);
    this.dispatch(msg);
    return msg;
  }
}
