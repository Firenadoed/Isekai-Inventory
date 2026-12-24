// Live 1v1 match protocol: pure, transport-agnostic, headlessly testable.
// No DOM, no sockets here -- transports (liveTransport.js) deliver the same
// plain-object messages this module reduces.
//
// Match shape (15 synchronized rounds):
//   rounds 1-3, 5-7, 9-11, 13-14 : monster rounds. Each player fights their
//     OWN seeded monster generated from the shared round tier (per-player
//     seed, see monsterForLiveRound). Results are independent: each side can
//     win or lose its own monster fight on the same round.
//   rounds 4, 8, 12             : PvP. Each fights the other's locked build,
//     simulated locally from the peer's build snapshot with a shared seed.
//   round 15                    : boss race. Each player races their own
//     seeded Demon Lord.
// Match ends early when a player runs out of lives (5-life rule, same as
// solo). After round 15 the winner is the player with more round wins;
// tie-break: higher round-15 remaining HP fraction (own player's remaining
// HP / max HP in their round-15 battle, reported in the result message). If
// wins and round-15 HP fractions are still equal, the match is a draw.
//
// Phases: lobby -> prep -> locked-wait -> battle -> round-result ->
// (advance through next-round) -> prep ... -> match-end.
//
// ANTI-CHEAT (honest v1): this is casual, trust-based play. Build snapshots
// are validated with sanitizeLayout plus a weapons-present check, and battle
// outcomes are self-reported. A modified client can still forge snapshots or
// results, so this is NOT ranked-safe. The ranked path is a server-
// authoritative Edge Function that re-simulates seeded battles server-side
// (see CONTEXT.md section 9); the seeded engine here is designed so that a
// server can replay any battle byte-identically.

import { sanitizeLayout, placedWeapons, makeMonster, normalizeRot } from "./items.ts";
import { mulberry32, seedFromString } from "./rng.ts";

export interface PlayerRec { id: string; score: number; lives: number; hpFrac15: number }
export interface MatchState {
  phase: string; code: string; role: string;
  matchId: string; matchSeq: number;
  localId: string | null; peerId: string | null; peerName: string | null;
  round: number; players: Record<string, PlayerRec>;
  builds: Record<string, any>; locks: Record<string, number>;
  results: Record<string, { round: number; outcome: string; hpFrac: number }>;
  myLocked: boolean; peerLocked: boolean; bothResults: boolean; resultTimeoutUsed: boolean;
  winnerId: string | null; draw: boolean; endReason: string | null;
  rematchVotes: Record<string, boolean>; lastError: string | null; lastTransition: string | null;
}
export interface MatchEvent {
  type?: string; from?: string | null; peerId?: string | null; name?: string;
  matchId?: string;
  round?: number; build?: any; outcome?: string; hpFrac?: number;
  [key: string]: any;
}

export const MATCH_ROUNDS = 15;
export const PREP_SECONDS = 60;
/** Solo prep countdown (auto-starts the battle at zero). */
export const SOLO_PREP_SECONDS = 50;
/** Host-selectable prep durations for multiplayer rooms (synced to guests). */
export const PREP_TIME_OPTIONS = [20, 40, 60] as const;
export type PrepTimeOption = (typeof PREP_TIME_OPTIONS)[number];
export function normalizePrepSeconds(v: unknown, fallback: number = PREP_SECONDS): number {
  const n = typeof v === "number" ? Math.round(v) : NaN;
  return (PREP_TIME_OPTIONS as readonly number[]).includes(n) ? n : fallback;
}
export function prepTimeLabel(seconds: number): string {
  return seconds >= 60 ? `${Math.round(seconds / 60)}m` : `${seconds}s`;
}
export const MATCH_LIVES = 5;
export const RESULT_TIMEOUT_MS = 20000;
export const PVP_ROUNDS = [4, 8, 12];
export const BOSS_ROUND = 15;

export const MSG = {
  HELLO: "hello",
  LOCK: "lock",
  RESULT: "result",
  FORFEIT: "forfeit",
  REMATCH: "rematch",
  LEAVE: "leave",
};

// Room codes: 4-6 chars from an unambiguous alphabet (no 0/O, 1/I/L).
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const ROOM_CODE_LENGTH = 5;

export function generateRoomCode(rng: () => number = Math.random, length: number = ROOM_CODE_LENGTH): string {
  const roll = typeof rng === "function" ? rng : Math.random;
  const len = Math.max(4, Math.min(6, length | 0 || ROOM_CODE_LENGTH));
  let code = "";
  for (let i = 0; i < len; i++) {
    code += ROOM_CODE_ALPHABET[Math.floor(roll() * ROOM_CODE_ALPHABET.length) % ROOM_CODE_ALPHABET.length];
  }
  return code;
}

export function normalizeRoomCode(code: unknown): string {
  return String(code ?? "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function isValidRoomCode(code: unknown): boolean {
  const c = normalizeRoomCode(code);
  if (c.length < 4 || c.length > 6) return false;
  return [...c].every((ch) => ROOM_CODE_ALPHABET.includes(ch));
}

// Round schedule -------------------------------------------------------------
export function roundKind(round: number): string | null {
  const r = round | 0;
  if (r < 1 || r > MATCH_ROUNDS) return null;
  if (r === BOSS_ROUND) return "boss";
  if (PVP_ROUNDS.includes(r)) return "pvp";
  return "monster";
}

export function roundSchedule(): Array<{ round: number; kind: string | null }> {
  return Array.from({ length: MATCH_ROUNDS }, (_, i) => ({ round: i + 1, kind: roundKind(i + 1) }));
}

// Match IDs ------------------------------------------------------------------
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(v: unknown): v is string {
  return typeof v === "string" && UUID_RE.test(v);
}

/** Deterministically derive a UUID v4-formatted string from a seed string. */
export function deterministicUuid(seedText: string): string {
  const rng = mulberry32(seedFromString(seedText));
  const bytes = new Uint8Array(16);
  for (let i = 0; i < 16; i++) bytes[i] = Math.floor(rng() * 256) & 0xff;
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function generateMatchId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return deterministicUuid(`match:${Date.now()}:${Math.random()}`);
}

export function deriveNextMatchId(prevMatchId: string, nextSeq: number): string {
  return deterministicUuid(`rematch:${prevMatchId}:${nextSeq}`);
}

// Seeds ----------------------------------------------------------------------
// PvP seed is shared by both clients (same code + round), so the same two
// builds simulated in the same orientation replay byte-identically (proven
// headlessly; see CONTEXT.md). Monster/boss seeds include the player id so
// each side generates its own opponent from the shared tier.
export function seedForPvP(code: unknown, round: number): number {
  return seedFromString(`${normalizeRoomCode(code)}:pvp:${round | 0}`);
}
export function seedForMonsterBattle(code: unknown, round: number, playerId: string): number {
  return seedFromString(`${normalizeRoomCode(code)}:battle:${round | 0}:${playerId}`);
}
export function seedForMonsterGeneration(code: unknown, round: number, playerId: string): number {
  return seedFromString(`${normalizeRoomCode(code)}:monster:${round | 0}:${playerId}`);
}

// The monster (or demon-lord) for a live monster/boss round, generated from a
// per-player seeded stream. Round 15 is a boss race: makeMonster(10, rng)
// yields the cycle-1 Demon Lord scaling appropriate to that fight.
export function monsterForLiveRound(code: unknown, round: number, playerId: string): import("./items.ts").CombatantDef | null {
  const kind = roundKind(round);
  if (kind === "pvp" || !kind) return null;
  const rng = mulberry32(seedForMonsterGeneration(code, round, playerId));
  if (kind === "boss") return makeMonster(10, rng);
  return makeMonster(round, rng);
}

// Build snapshots ------------------------------------------------------------
// Wire shape keeps everything sanitizeLayout needs and nothing else.
export function buildSnapshotFromPlaced(placed: import("./items.ts").PlacedItem[]): any[] | null {
  if (!Array.isArray(placed)) return null;
  return placed.map((p) => ({
    defId: p.defId, x: p.x | 0, y: p.y | 0, rot: normalizeRot(p.rot),
    ...(((p.sockets || []).length) ? { sockets: [...(p.sockets || [])] } : {}),
  }));
}

// Validate a received (or local) snapshot. Returns sanitized placed items
// (with battle uids) or null. Rejects anything sanitizeLayout rejects
// (unknown defs, bad sockets, out-of-bounds or overlapping footprints) and
// layouts with no weapon, since a build without a weapon cannot fight.
export function validateBuildSnapshot(raw: any): import("./items.ts").PlacedItem[] | null {
  const placed = sanitizeLayout(raw);
  if (!placed) return null;
  if (!placedWeapons(placed).length) return null;
  return placed;
}

// Match state + reducer --------------------------------------------------------
function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)); }
const clamp01 = (v: number): number => Math.max(0, Math.min(1, typeof v === "number" && Number.isFinite(v) ? v : 0));

function freshPlayer(id: string): PlayerRec {
  return { id, score: 0, lives: MATCH_LIVES, hpFrac15: 0 };
}

export function createMatchState({ code, role = "host", playerId, matchId, matchSeq = 1 }: { code?: unknown; role?: string; playerId?: string | null; matchId?: string; matchSeq?: number } = {}): MatchState {
  const players: Record<string, PlayerRec> = {};
  if (playerId) players[playerId] = freshPlayer(playerId);
  return {
    phase: "lobby",
    code: normalizeRoomCode(code),
    role,
    matchId: isUuid(matchId) ? matchId : generateMatchId(),
    matchSeq: Math.max(1, matchSeq | 0),
    localId: playerId || null,
    peerId: null,
    peerName: null,
    round: 1,
    players,
    builds: {}, // playerId -> sanitized placed snapshot (current round)
    locks: {}, // playerId -> round locked
    results: {}, // playerId -> {round, outcome, hpFrac}
    myLocked: false,
    peerLocked: false,
    bothResults: false,
    resultTimeoutUsed: false,
    winnerId: null,
    draw: false,
    endReason: null,
    rematchVotes: {},
    lastError: null,
    lastTransition: null,
  };
}

// Winner logic (shared by reducer and UI): lives first, then more round
// wins, then round-15 remaining HP fraction, then draw (winnerId null,
// draw true). Pure function of the two player records + round-15 fractions.
export function computeWinner(a?: PlayerRec | null, b?: PlayerRec | null): { winnerId: string | null; draw: boolean } {
  if (!a || !b) return { winnerId: null, draw: false };
  const aDead = (a.lives ?? MATCH_LIVES) <= 0;
  const bDead = (b.lives ?? MATCH_LIVES) <= 0;
  if (aDead && !bDead) return { winnerId: b.id, draw: false };
  if (bDead && !aDead) return { winnerId: a.id, draw: false };
  if (aDead && bDead) {
    // Both out of lives on the same round: fall through to score tie-breaks.
  } else if (a.score !== b.score) {
    return { winnerId: a.score > b.score ? a.id : b.id, draw: false };
  }
  const af = clamp01(a.hpFrac15 || 0), bf = clamp01(b.hpFrac15 || 0);
  if (af !== bf) return { winnerId: af > bf ? a.id : b.id, draw: false };
  return { winnerId: null, draw: true };
}

function bothIds(state: MatchState): string[] {
  return [state.localId, state.peerId].filter(Boolean) as string[];
}

function maybeBattle(state: MatchState): void {
  if (state.localId && state.peerId && state.locks[state.localId] === state.round && state.locks[state.peerId] === state.round) {
    state.phase = "battle";
    state.lastTransition = "locked-wait->battle";
  }
}

// Advance after both results (or a result timeout): ends the match when a
// player is out of lives or round 15 is complete, otherwise moves to the
// next round's prep (the "next-round" step: per-round fields cleared, round
// incremented). Returns through the happy path with phase prep.
function advanceRound(state: MatchState): MatchState {
  const me = state.localId ? state.players[state.localId] : undefined;
  const peer = state.peerId ? state.players[state.peerId] : null;
  const someoneDead = (me && me.lives <= 0) || (peer && peer.lives <= 0);
  if (someoneDead || state.round >= MATCH_ROUNDS) {
    const { winnerId, draw } = peer && me
      ? computeWinner(me, peer)
      : { winnerId: me ? me.id : null, draw: false };
    state.winnerId = winnerId;
    state.draw = draw;
    state.endReason = someoneDead ? "lives" : "complete";
    state.phase = "match-end";
    state.lastTransition = "round-result->match-end";
    return state;
  }
  state.round += 1;
  state.builds = {};
  state.locks = {};
  state.results = {};
  state.myLocked = false;
  state.peerLocked = false;
  state.bothResults = false;
  state.resultTimeoutUsed = false;
  state.phase = "prep";
  state.lastTransition = "round-result->next-round->prep";
  return state;
}

function applyResult(state: MatchState, from: any, outcome: string, hpFrac: number): MatchState {
  if (!from || !state.players[from]) state.players[from] = freshPlayer(from);
  if (state.results[from] && state.results[from].round === state.round) return state; // once per round
  const p = state.players[from];
  if (outcome === "win") p.score += 1;
  else p.lives = Math.max(0, (p.lives ?? MATCH_LIVES) - 1);
  const frac = clamp01(hpFrac);
  if (state.round === BOSS_ROUND) p.hpFrac15 = frac;
  state.results[from] = { round: state.round, outcome, hpFrac: frac };
  if (from === state.localId) state.phase = state.phase === "battle" ? "round-result" : state.phase;
  if (state.peerId && state.localId && state.results[state.peerId]?.round === state.round && state.results[state.localId]?.round === state.round) {
    state.bothResults = true;
    if (state.phase === "battle" || state.phase === "round-result") state.phase = "round-result";
    advanceRound(state);
  }
  return state;
}

// Pure reducer: reduceMatch(state, event) -> new state (input untouched).
// Events are wire messages plus local/UI events:
//   {type:"hello"|"peer-joined", from/peerId, name?}
//   {type:"peer-left", from?}
//   {type:"lock", from, round, build}
//   {type:"result", from, round, outcome:"win"|"loss", hpFrac}
//   {type:"forfeit", from}
//   {type:"rematch", from}
//   {type:"result-timeout", from}  (local only: peer result never arrived)
export function reduceMatch(input: MatchState, event?: MatchEvent | null): MatchState {
  const state = clone(input);
  if (!event || !event.type) return state;
  const from = event.from || event.peerId || null;

  switch (event.type) {
    case "hello":
    case "peer-joined": {
      const pid = event.peerId || event.from;
      if (!pid || pid === state.localId) return state;
      state.peerId = pid;
      if (event.name) state.peerName = event.name;
      if (state.role === "guest" && isUuid(event.matchId) && (state.phase === "lobby" || state.phase === "prep")) {
        state.matchId = event.matchId;
      }
      if (!state.players[pid]) state.players[pid] = freshPlayer(pid);
      if (state.phase === "lobby") state.phase = "prep";
      return state;
    }
    case "peer-left":
    case "leave": {
      // A leave mid-match is a forfeit win for the player who stayed. A
      // leave in the lobby just clears the peer.
      if (state.phase === "lobby" || state.phase === "match-end") {
        if (state.peerId && (!from || from === state.peerId)) state.peerId = null;
        return state;
      }
      state.winnerId = state.localId;
      state.draw = false;
      state.endReason = "forfeit";
      state.phase = "match-end";
      state.lastTransition = "peer-left->match-end(forfeit)";
      return state;
    }
    case "lock": {
      if (((event.round || 0) | 0) !== state.round) { state.lastError = "lock for wrong round"; return state; }
      if (state.phase !== "prep" && state.phase !== "locked-wait") { state.lastError = `lock in phase ${state.phase}`; return state; }
      const placed = validateBuildSnapshot(event.build);
      if (!placed) { state.lastError = "invalid build snapshot"; return state; }
      if (!from) { state.lastError = "lock without sender"; return state; }
      if (!state.players[from]) state.players[from] = freshPlayer(from);
      state.builds[from] = placed;
      state.locks[from] = state.round;
      if (from === state.localId) state.myLocked = true;
      if (from === state.peerId) state.peerLocked = true;
      if (state.myLocked && !state.peerLocked) state.phase = "locked-wait";
      else if (!state.myLocked) state.phase = "prep";
      maybeBattle(state);
      return state;
    }
    case "result": {
      if (((event.round || 0) | 0) !== state.round) { state.lastError = "result for wrong round"; return state; }
      if (event.outcome !== "win" && event.outcome !== "loss") { state.lastError = "bad outcome"; return state; }
      if (state.phase !== "battle" && state.phase !== "round-result" && state.phase !== "prep" && state.phase !== "locked-wait") {
        state.lastError = `result in phase ${state.phase}`;
        return state;
      }
      return applyResult(state, from, event.outcome, event.hpFrac || 0);
    }
    case "result-timeout": {
      // Local timeout fallback: advance counting only results already in.
      // The missing peer result is simply not scored this round (casual v1;
      // a late peer result for the finished round is ignored as stale).
      if (!state.localId || !state.results[state.localId] || state.results[state.localId].round !== state.round) return state;
      if (state.peerId && state.results[state.peerId]?.round === state.round) return state;
      state.resultTimeoutUsed = true;
      state.bothResults = true;
      return advanceRound(state);
    }
    case "forfeit": {
      if (state.phase === "match-end") return state;
      state.winnerId = from === state.localId ? state.peerId : state.localId;
      state.draw = false;
      state.endReason = "forfeit";
      state.phase = "match-end";
      state.lastTransition = "forfeit->match-end";
      return state;
    }
    case "rematch": {
      if (state.phase !== "match-end" || !from) return state;
      state.rematchVotes[from] = true;
      const ids = bothIds(state);
      if (ids.length === 2 && ids.every((id) => state.rematchVotes[id])) {
        const peerId = state.peerId;
        const nextSeq = (state.matchSeq || 1) + 1;
        const next = createMatchState({
          code: state.code,
          role: state.role,
          playerId: state.localId,
          matchId: deriveNextMatchId(state.matchId, nextSeq),
          matchSeq: nextSeq,
        });
        next.peerId = peerId;
        if (peerId) next.players[peerId] = freshPlayer(peerId);
        next.peerName = state.peerName;
        next.phase = "prep";
        next.lastTransition = "match-end->rematch->prep";
        return next;
      }
      return state;
    }
    default:
      return state;
  }
}

// Message builders (used by the UI layer; validated before sending) ----------
export function lockMessage(state: MatchState | null | undefined, buildSnapshot: any): any {
  if (!state || state.round == null) return null;
  if (!validateBuildSnapshot(buildSnapshot)) return null;
  return { type: MSG.LOCK, from: state.localId, round: state.round, build: buildSnapshotFromPlaced(buildSnapshot) };
}

export function resultMessage(state: MatchState | null | undefined, outcome: string, hpFrac: number): any {
  if (!state || (outcome !== "win" && outcome !== "loss")) return null;
  return { type: MSG.RESULT, from: state.localId, round: state.round, outcome, hpFrac: clamp01(hpFrac) };
}

export function forfeitMessage(state?: MatchState | null): any {
  return { type: MSG.FORFEIT, from: state?.localId ?? null };
}

export function rematchMessage(state?: MatchState | null): any {
  return { type: MSG.REMATCH, from: state?.localId ?? null };
}

// Thin session wrapper for callers that prefer a mutable handle over manual
// reduceMatch plumbing. dispatch() applies one event; transport glue in
// App.tsx forwards wire messages here.
export class LiveMatchSession {
  state: MatchState;
  constructor(opts?: { code?: unknown; role?: string; playerId?: string }) {
    this.state = createMatchState(opts);
  }
  dispatch(event: MatchEvent): MatchState {
    this.state = reduceMatch(this.state, event);
    return this.state;
  }
  get phase() { return this.state.phase; }
  get round() { return this.state.round; }
  get kind() { return roundKind(this.state.round); }
  myBuild() { return this.state.localId ? this.state.builds[this.state.localId] || null : null; }
  peerBuild() { return this.state.peerId ? this.state.builds[this.state.peerId] || null : null; }
  lock(buildSnapshot: any): any {
    const msg = lockMessage(this.state, buildSnapshot);
    if (msg) this.dispatch(msg);
    return msg;
  }
  submitResult(outcome: string, hpFrac: number): any {
    const msg = resultMessage(this.state, outcome, hpFrac);
    if (msg) this.dispatch(msg);
    return msg;
  }
  forfeit() {
    const msg = forfeitMessage(this.state);
    this.dispatch(msg);
    return msg;
  }
  requestRematch() {
    const msg = rematchMessage(this.state);
    this.dispatch(msg);
    return msg;
  }
}
