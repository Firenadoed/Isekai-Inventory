import { useRef, useState } from "react";
import { generateRoomCode, normalizeRoomCode, isValidRoomCode } from "../game/liveMatch.ts";
import { aliveIdsOf, arenaRoundKind, arenaStandings, pairingsForRound, resultFor } from "../game/liveArena.ts";
import type { ArenaState } from "../game/liveArena.ts";
import { supabaseConfigured } from "../game/ghosts.ts";
import { PrepTimeSelector } from "./PrepTimeSelector.tsx";
import { useDialogFocus } from "../lib/hooks/useDialogFocus.ts";
import { useTimeout } from "../lib/hooks/useTimeout.ts";

// Arena Brawl lobby / status panel (props-driven). App wiring (transport,
// prep lock, battle sim) is layered on top of these callbacks; this component
// owns only dialog-local UI state (active tab, join code, display name,
// validation message, rules toggle, and clipboard copy feedback).
export interface LiveArenaPanelProps {
  arenaUi: ArenaState | null;
  transportKind?: string;
  playerName?: string;
  prepSeconds?: number;
  onPrepSecondsChange?: (seconds: number) => void;
  onCreate: (code: string, name: string, prepSeconds: number) => void;
  onJoin: (code: string, name: string) => void;
  onStart: () => void;
  onLock?: () => void;
  onRematch: () => void;
  onLeave: () => void;
  onClose: () => void;
}

const RULE_ROWS = [
  {
    id: "players",
    accent: "#4DE8D8",
    text: "2–4 players · everyone starts with 100 pool",
    icon: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    id: "rounds",
    accent: "#FFC94D",
    text: "Monster rounds · PvP vs locked builds every 5th round",
    icon: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M14.5 17.5L3 6V3h3l11.5 11.5" />
        <path d="M13 19l6-6" />
        <path d="M16 16l4 4" />
        <path d="M19 21l2-2" />
      </svg>
    ),
  },
  {
    id: "pool",
    accent: "#58D68D",
    text: "Lose pool on defeat · heal +3 pool on a win",
    icon: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
      </svg>
    ),
  },
  {
    id: "elim",
    accent: "#FF7EB6",
    text: "0 pool means elimination · last player alive wins",
    icon: (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M8 21h8" />
        <path d="M12 17v4" />
        <path d="M7 4h10v5a5 5 0 0 1-10 0V4z" />
        <path d="M7 6H4a2 2 0 0 0 0 4h3" />
        <path d="M17 6h3a2 2 0 0 1 0 4h-3" />
      </svg>
    ),
  },
] as const;

export function LiveArenaPanel({
  arenaUi,
  transportKind = "",
  playerName = "",
  prepSeconds = 60,
  onPrepSecondsChange,
  onCreate,
  onJoin,
  onStart,
  onLock,
  onRematch,
  onLeave,
  onClose,
}: LiveArenaPanelProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef, onClose);
  const [tab, setTab] = useState<"create" | "join">("create");
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [prepChoice, setPrepChoice] = useState(prepSeconds);
  const [name, setName] = useState(playerName);
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);

  useTimeout(copied, () => setCopied(false), 1800);

  const displayName = (): string => name.trim() || "You";
  const tryJoin = (): void => {
    const code = normalizeRoomCode(joinCode);
    if (!isValidRoomCode(code)) {
      setErr("Enter a valid 4–6 character room code (A–Z and digits, no 0/O/1/I/L).");
      return;
    }
    setErr("");
    onJoin(code, displayName());
  };
  const copyRoomCode = (code: string): void => {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(code).then(() => setCopied(true)).catch(() => setCopied(true));
    } else {
      setCopied(true);
    }
  };

  const me = arenaUi?.localId ? arenaUi.players[arenaUi.localId] : undefined;
  const isHost = Boolean(arenaUi && me && arenaUi.localId === arenaUi.hostId);
  const standings = arenaUi ? arenaStandings(arenaUi) : [];
  const playerCount = standings.length;
  const canStart = Boolean(arenaUi && isHost && !arenaUi.started && arenaUi.phase === "lobby" && playerCount >= 2);
  const kind = arenaUi ? arenaRoundKind(arenaUi.round) : null;
  const myLocked = Boolean(arenaUi && me?.alive && me.lockedRound === arenaUi.round);
  const myResult = arenaUi && me ? resultFor(arenaUi, me.id, arenaUi.round) : null;
  const showPairings = Boolean(arenaUi && arenaUi.started && arenaUi.phase !== "match-end" && kind === "pvp");
  const pairings = arenaUi && showPairings ? pairingsForRound(aliveIdsOf(arenaUi), arenaUi.round) : [];
  const nameOf = (pid: string): string => arenaUi?.players[pid]?.name || pid;
  const emptySlotCount = arenaUi && !arenaUi.started ? Math.max(0, 4 - playerCount) : 0;

  const phaseHint = (): string => {
    if (!arenaUi) return "";
    if (arenaUi.phase === "lobby") return isHost ? "Share the room code, then start when 2–4 players are in." : "Waiting in the lobby — the host starts the match.";
    if (arenaUi.phase === "match-end") {
      if (arenaUi.draw) return "Draw — the remaining players tied on pool and HP.";
      const winner = arenaUi.winnerId ? nameOf(arenaUi.winnerId) : "";
      return me && arenaUi.winnerId === me.id ? "You are the last player standing. You win!" : `${winner} wins the arena.`;
    }
    if (me && !me.alive) return `Eliminated${me.place != null ? ` (#${me.place})` : ""} — spectating until the match ends.`;
    if (arenaUi.phase === "prep") return myLocked ? "Locked in — waiting for everyone else." : "Build your backpack, then lock it in.";
    if (arenaUi.phase === "locked-wait") return "Locked in — waiting for everyone else.";
    if (arenaUi.phase === "battle") return myResult ? "Result in — waiting for the round to settle." : "Battle running on your board…";
    return "Settling the round…";
  };

  return (
    <>
      {/* Heavily dimmed backdrop so title logo & banners never bleed through */}
      <div
        className="arena-modal-backdrop fixed inset-0 bg-[#0B071A]/82 backdrop-blur-sm z-[94]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="fixed inset-0 z-[95] flex items-center justify-center pointer-events-none px-4 py-4">
        <div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="arena-brawl-title"
          className="arena-modal-panel pointer-events-auto w-full max-w-[470px] max-h-[92dvh] overflow-y-auto rounded-2xl bg-[#1B1338]/96 backdrop-blur-md border-2 border-[#FFC94D]/65 shadow-[0_24px_64px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(255,241,207,0.12)] p-5 text-[#FFF1CF] focus:outline-none"
        >
          {/* Header: title matching banner on left, clean close icon button on top-right */}
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#8B7BB8]/35">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#2E2452] border border-[#FFC94D]/55 text-[#FFC94D] shrink-0" aria-hidden="true">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4a2 2 0 0 0 0 4h3M17 6h3a2 2 0 0 1 0 4h-3" />
                </svg>
              </span>
              <div className="min-w-0">
                <h3 id="arena-brawl-title" className="font-black text-xl leading-tight text-[#FFF1CF] truncate">
                  Arena Brawl
                </h3>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#FFC94D]/90">
                  Last standing
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Arena Brawl dialog"
              title="Close (Esc)"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#2E2452] border border-[#8B7BB8]/65 text-[#FFF1CF] hover:bg-[#3D3170] hover:border-[#FFC94D] hover:text-[#FFC94D] transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC94D]"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          {!arenaUi ? (
            <div className="mt-3.5 space-y-3.5">
              {/* 4 scannable rule rows + expandable "How it works" */}
              <div className="rounded-xl bg-[#120C29]/90 border border-[#8B7BB8]/40 p-3">
                <ul className="space-y-1.5">
                  {RULE_ROWS.map((row) => (
                    <li key={row.id} className="flex items-center gap-2.5 text-xs text-[#E8E1FA] leading-snug">
                      <span style={{ color: row.accent }}>{row.icon}</span>
                      <span>{row.text}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-2 pt-2 border-t border-[#8B7BB8]/25">
                  <button
                    type="button"
                    onClick={() => setHowItWorksOpen((v) => !v)}
                    aria-expanded={howItWorksOpen}
                    className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#4DE8D8] hover:text-[#FFF1CF] transition-colors cursor-pointer"
                  >
                    <svg
                      className={`w-3.5 h-3.5 transition-transform ${howItWorksOpen ? "rotate-90" : ""}`}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                    <span>How it works</span>
                  </button>
                  {howItWorksOpen && (
                    <p className="mt-1.5 text-xs text-[#CFC6EC] leading-relaxed">
                      Every round is a monster fight except every 5th round, which pairs alive players in seeded PvP battles against their locked backpacks. Defeats deal pool damage scaled by the winner&apos;s remaining HP, while victories restore 3 pool. At 0 pool you are eliminated and spectate until one player remains.
                    </p>
                  )}
                </div>
              </div>

              {/* Player name field above both Create & Join tabs */}
              <div>
                <label htmlFor="arena-name" className="block text-xs font-black uppercase tracking-wide text-[#FFF1CF]/90 mb-1">
                  Your name
                </label>
                <input
                  id="arena-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Wanderer"
                  maxLength={24}
                  className="w-full bg-[#120C29] border border-[#8B7BB8]/75 focus:border-[#FFC94D] rounded-xl px-3.5 py-2 text-sm font-bold text-[#FFF1CF] placeholder:text-[#9A8FB5] focus:outline-none"
                />
              </div>

              {/* Create arena vs Join with code segmented tabs */}
              <div
                className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#120C29] border border-[#8B7BB8]/55"
                role="tablist"
                aria-label="Create or join Arena Brawl room"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "create"}
                  onClick={() => { setTab("create"); setErr(""); }}
                  className={`px-3 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-colors cursor-pointer ${
                    tab === "create"
                      ? "bg-[#3D3170] text-[#FFC94D] border border-[#FFC94D]/60 shadow-sm"
                      : "text-[#CFC6EC] hover:text-[#FFF1CF]"
                  }`}
                >
                  Create arena
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "join"}
                  onClick={() => { setTab("join"); setErr(""); }}
                  className={`px-3 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-colors cursor-pointer ${
                    tab === "join"
                      ? "bg-[#3D3170] text-[#FFC94D] border border-[#FFC94D]/60 shadow-sm"
                      : "text-[#CFC6EC] hover:text-[#FFF1CF]"
                  }`}
                >
                  Join with code
                </button>
              </div>

              {tab === "create" ? (
                <div className="space-y-3.5 rounded-xl bg-[#2E2452]/55 border border-[#8B7BB8]/40 p-3.5" role="tabpanel">
                  <PrepTimeSelector value={prepChoice} onChange={setPrepChoice} />
                  <button
                    type="button"
                    onClick={() => onCreate(generateRoomCode(), displayName(), prepChoice)}
                    className="w-full px-4 py-2.5 rounded-xl btn-primary font-black text-base cursor-pointer"
                  >
                    Create arena
                  </button>
                </div>
              ) : (
                <form
                  className="space-y-3 rounded-xl bg-[#2E2452]/55 border border-[#8B7BB8]/40 p-3.5"
                  role="tabpanel"
                  onSubmit={(e) => { e.preventDefault(); tryJoin(); }}
                >
                  <div>
                    <label htmlFor="arena-room-code" className="block text-xs font-black uppercase tracking-wide text-[#FFC94D] mb-1.5">
                      Room code
                    </label>
                    <input
                      id="arena-room-code"
                      value={joinCode}
                      onChange={(e) => { setJoinCode(e.target.value.toUpperCase()); if (err) setErr(""); }}
                      placeholder="ABCD"
                      aria-invalid={Boolean(err)}
                      maxLength={6}
                      autoComplete="off"
                      spellCheck={false}
                      className="w-full bg-[#120C29] border-2 border-[#8B7BB8]/85 focus:border-[#FFC94D] rounded-xl px-4 py-3 font-mono font-black text-2xl tracking-[0.35em] text-center uppercase text-[#FFF1CF] placeholder:text-[#8B7BB8]/55 focus:outline-none"
                    />
                  </div>
                  {err && <p role="alert" className="text-xs font-semibold text-[#FF8FA3]">{err}</p>}
                  <button
                    type="submit"
                    disabled={!joinCode.trim()}
                    className="w-full px-4 py-2.5 rounded-xl btn-primary font-black text-base cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    Join arena
                  </button>
                </form>
              )}

              {/* Subtle, readable transport footer note */}
              <p className="text-[11px] text-[#CFC6EC]/90 text-center leading-snug">
                {supabaseConfigured
                  ? "Synced in real time via Supabase Realtime — share your code with friends on any device."
                  : "Local mode: open extra browser tabs to join. Add Supabase keys in .env.local for online play."}
              </p>
            </div>
          ) : (
            /* Lobby & active room view */
            <div className="mt-3.5 space-y-3.5">
              {/* Room code showcase + Copy button with Copied feedback */}
              <div className="rounded-xl bg-[#120C29] border border-[#FFC94D]/50 p-3 text-center">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#CFC6EC]">Room code</p>
                <div className="mt-1 flex items-center justify-center gap-2.5">
                  <span className="font-mono font-black text-3xl tracking-[0.28em] text-[#FFC94D] select-all">
                    {arenaUi.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyRoomCode(arenaUi.code)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-black border transition-colors cursor-pointer ${
                      copied
                        ? "bg-[#58D68D]/20 border-[#58D68D] text-[#7EE2A8]"
                        : "bg-[#2E2452] border-[#8B7BB8]/70 text-[#FFF1CF] hover:bg-[#3D3170] hover:border-[#FFC94D]"
                    }`}
                  >
                    {copied ? (
                      <>
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M20 6L9 17l-5-5" />
                        </svg>
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                        </svg>
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-1.5 text-xs text-[#CFC6EC]">
                  {arenaUi.started
                    ? `Round ${arenaUi.round} · ${kind === "pvp" ? "PvP round" : "Monster round"} · ${transportKind === "supabase" ? "Online" : "Local tabs"}`
                    : `${playerCount}/4 players · ${transportKind === "supabase" ? "Online" : "Local tabs"}`}
                </p>
              </div>

              {isHost && !arenaUi.started && onPrepSecondsChange && (
                <div className="rounded-xl bg-[#2E2452]/55 border border-[#8B7BB8]/40 p-3">
                  <PrepTimeSelector value={prepSeconds} onChange={onPrepSecondsChange} />
                </div>
              )}
              {!arenaUi.started && !isHost && (
                <p className="text-xs text-center text-[#CFC6EC]">
                  Prep time per round: <b className="text-[#FFC94D]">{prepSeconds >= 60 ? "1m" : `${prepSeconds}s`}</b> (set by host).
                </p>
              )}

              {!me && (
                <p className="text-xs font-semibold text-[#FF8FA3] bg-[#FF6B81]/15 border border-[#FF6B81]/50 rounded-lg px-3 py-2">
                  You are not in this arena — it may be full or already started.
                </p>
              )}

              <p className="text-xs font-semibold text-[#E8E1FA] text-center">{phaseHint()}</p>

              {showPairings && pairings.length > 0 && (
                <div className="rounded-xl bg-[#120C29]/85 border border-[#8B7BB8]/40 p-3">
                  <p className="text-[11px] font-black uppercase tracking-wider text-[#FFC94D] mb-1.5">Round pairings</p>
                  <ul className="text-xs text-[#E8E1FA] space-y-1">
                    {pairings.map((pr) => (
                      <li key={`${pr.kind}-${pr.a}-${pr.b ?? ""}`}>
                        {pr.kind === "monster"
                          ? `${nameOf(pr.a)} vs Monster`
                          : pr.kind === "ghost"
                            ? `${nameOf(pr.a)} vs Ghost of ${nameOf(pr.ghostOf ?? pr.b ?? "")}`
                            : `${nameOf(pr.a)} vs ${pr.b ? nameOf(pr.b) : ""}`}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* 2–4 Player Slots (occupied + waiting slots in lobby) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <p className="text-[11px] font-black uppercase tracking-wider text-[#FFC94D]">
                    {arenaUi.phase === "match-end" ? "Final standings" : "Players (2–4)"}
                  </p>
                  <span className="text-[11px] font-semibold text-[#CFC6EC]">{playerCount} / 4 joined</span>
                </div>
                <ul className="space-y-1.5">
                  {standings.map((p) => {
                    const statusText = !p.alive
                      ? "Eliminated"
                      : !arenaUi.started
                        ? "Ready"
                        : p.lockedRound === arenaUi.round
                          ? "Locked ✓"
                          : resultFor(arenaUi, p.id, arenaUi.round)
                            ? "Result in ✓"
                            : "Building…";
                    const statusColor = !p.alive
                      ? "text-[#FF8FA3]"
                      : !arenaUi.started || p.lockedRound === arenaUi.round
                        ? "text-[#58D68D]"
                        : "text-[#4DE8D8]";
                    return (
                      <li key={p.id} className="rounded-xl bg-[#2E2452]/75 border border-[#8B7BB8]/55 px-3 py-2">
                        <div className="flex items-center gap-2 text-sm">
                          <span className="flex-1 font-bold text-[#FFF1CF] truncate">
                            {p.place != null ? `#${p.place} ` : ""}
                            {p.name}
                            {p.id === arenaUi.localId ? " (you)" : ""}
                          </span>
                          {p.id === arenaUi.hostId && (
                            <span className="text-[11px] font-black px-1.5 py-0.5 rounded bg-[#FFC94D] text-[#1B1338]">
                              HOST
                            </span>
                          )}
                          {!p.alive && (
                            <span className="text-[11px] font-black px-1.5 py-0.5 rounded bg-[#FF6B81]/25 border border-[#FF6B81]/60 text-[#FF8FA3]">
                              OUT
                            </span>
                          )}
                          <span className="font-black text-xs text-[#FFC94D] tabular-nums">Pool {p.pool}</span>
                          <span className={`text-xs font-bold ${statusColor}`}>{statusText}</span>
                          {arenaUi.phase === "match-end" && p.rematch && (
                            <span className="text-xs font-bold text-[#58D68D]">Rematch ✓</span>
                          )}
                        </div>
                        {arenaUi.started && (
                          <div className="h-1.5 rounded-full bg-[#120C29] mt-1.5 overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-[#FF7EB6] to-[#FFC94D]"
                              style={{ width: `${Math.max(0, Math.min(100, p.pool))}%` }}
                            />
                          </div>
                        )}
                      </li>
                    );
                  })}
                  {Array.from({ length: emptySlotCount }, (_, idx) => {
                    const slotNum = playerCount + idx + 1;
                    return (
                      <li
                        key={`open-slot-${slotNum}`}
                        className="rounded-xl bg-[#120C29]/65 border border-dashed border-[#8B7BB8]/35 px-3 py-2 flex items-center justify-between text-xs text-[#9A8FB5]"
                      >
                        <span>Player {slotNum}</span>
                        <span>{slotNum === 2 ? "Waiting for opponent…" : "Open slot"}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {arenaUi.lastError && <p role="alert" className="text-xs font-semibold text-[#FF8FA3]">{arenaUi.lastError}</p>}

              {/* Action buttons */}
              <div className="flex gap-2 justify-center flex-wrap pt-1">
                {arenaUi.phase === "lobby" && isHost && (
                  <button
                    type="button"
                    onClick={onStart}
                    disabled={!canStart}
                    className="flex-1 min-w-[140px] px-4 py-2.5 rounded-xl btn-primary font-black text-sm cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    {canStart ? "Start arena" : "Waiting for 2+ players…"}
                  </button>
                )}
                {onLock && arenaUi.started && arenaUi.phase !== "match-end" && me?.alive && !myLocked && (
                  <button type="button" onClick={onLock} className="flex-1 min-w-[130px] px-4 py-2.5 rounded-xl btn-primary font-black text-sm cursor-pointer">
                    Lock build
                  </button>
                )}
                {arenaUi.phase === "match-end" && (
                  <button
                    type="button"
                    onClick={onRematch}
                    disabled={Boolean(me?.rematch)}
                    className="flex-1 min-w-[130px] px-4 py-2.5 rounded-xl btn-primary font-black text-sm cursor-pointer disabled:opacity-55"
                  >
                    {me?.rematch ? "Rematch voted ✓" : "Vote rematch"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onLeave}
                  className="px-4 py-2.5 rounded-xl bg-[#2E2452] border border-[#8B7BB8]/75 hover:bg-[#3D3170] hover:border-[#FF7EB6] font-bold text-sm text-[#FFF1CF] transition-colors cursor-pointer"
                >
                  Leave arena
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
