import { useRef, useState } from "react";
import { generateRoomCode, normalizeRoomCode, isValidRoomCode } from "../game/liveMatch.ts";
import { aliveIdsOf, arenaRoundKind, arenaStandings, pairingsForRound, resultFor } from "../game/liveArena.ts";
import type { ArenaState } from "../game/liveArena.ts";
import { supabaseConfigured } from "../game/ghosts.ts";
import { PrepTimeSelector } from "./PrepTimeSelector.tsx";
import { useDialogFocus } from "../lib/hooks/useDialogFocus.ts";

// Live Arena lobby / status panel (props-driven, like LiveRoomPanel in
// App.tsx). App wiring (transport, prep lock, battle sim) is layered on
// top of these callbacks; this component owns only dialog-local input
// state (join code, display name, validation message).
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

export function LiveArenaPanel({ arenaUi, transportKind = "", playerName = "", prepSeconds = 60, onPrepSecondsChange, onCreate, onJoin, onStart, onLock, onRematch, onLeave, onClose }: LiveArenaPanelProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef, onClose);
  const [joinCode, setJoinCode] = useState("");
  const [prepChoice, setPrepChoice] = useState(prepSeconds);
  const [name, setName] = useState(playerName);
  const [err, setErr] = useState("");
  const displayName = (): string => name.trim() || "You";
  const tryJoin = (): void => {
    const code = normalizeRoomCode(joinCode);
    if (!isValidRoomCode(code)) { setErr("Enter a valid 4-6 character room code (letters A-Z and digits, no 0/O/1/I/L)."); return; }
    setErr("");
    onJoin(code, displayName());
  };

  const me = arenaUi?.localId ? arenaUi.players[arenaUi.localId] : undefined;
  const isHost = Boolean(arenaUi && me && arenaUi.localId === arenaUi.hostId);
  const playerCount = arenaUi ? Object.keys(arenaUi.players).length : 0;
  const canStart = Boolean(arenaUi && isHost && !arenaUi.started && arenaUi.phase === "lobby" && playerCount >= 2);
  const kind = arenaUi ? arenaRoundKind(arenaUi.round) : null;
  const myLocked = Boolean(arenaUi && me?.alive && me.lockedRound === arenaUi.round);
  const myResult = arenaUi && me ? resultFor(arenaUi, me.id, arenaUi.round) : null;
  const showPairings = Boolean(arenaUi && arenaUi.started && arenaUi.phase !== "match-end" && kind === "pvp");
  const pairings = arenaUi && showPairings ? pairingsForRound(aliveIdsOf(arenaUi), arenaUi.round) : [];
  const nameOf = (pid: string): string => arenaUi?.players[pid]?.name || pid;
  const phaseHint = (): string => {
    if (!arenaUi) return "";
    if (arenaUi.phase === "lobby") return isHost ? "Share this code, then start when everyone is in (2-4 players)." : "Waiting in the lobby — the host starts the match.";
    if (arenaUi.phase === "match-end") {
      if (arenaUi.draw) return "Draw — the remaining players tied on pool and HP.";
      const winner = arenaUi.winnerId ? nameOf(arenaUi.winnerId) : "";
      return me && arenaUi.winnerId === me.id ? "You are the last player standing. You win!" : `${winner} wins the arena.`;
    }
    if (me && !me.alive) return `Eliminated${me.place != null ? ` (place ${me.place})` : ""} — spectating until the match ends.`;
    if (arenaUi.phase === "prep") return myLocked ? "Locked in — waiting for everyone else." : "Build your backpack, then lock it in.";
    if (arenaUi.phase === "locked-wait") return "Locked in — waiting for everyone else.";
    if (arenaUi.phase === "battle") return myResult ? "Result in — waiting for the round to settle." : "Battle running on your board…";
    return "Settling the round…";
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/60 z-[85]" onClick={onClose} aria-hidden="true" />
      <div className="fixed inset-0 z-[86] flex items-center justify-center pointer-events-none px-3 py-6">
        <div ref={dialogRef} tabIndex={-1} className="panel pointer-events-auto w-full max-w-md p-4" role="dialog" aria-modal="true" aria-label="Live Arena lobby">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h3 className="font-black text-xl text-[#FFF1CF]">Live Arena</h3>
            <button type="button" onClick={onClose} className="px-3 py-1.5 rounded-lg bg-[#3D3170] border border-[#8B7BB8] hover:bg-[#9B6BFF] font-bold text-sm">Close</button>
          </div>
          <p className="text-sm text-[#CFC6EC] mb-3">Last player standing, 2-4 players. Everyone starts at 100 pool: monster rounds every round except every 5th, which is PvP against locked builds. Losing costs pool damage (worse the more HP the winner kept), winning heals 3. At 0 pool you are eliminated and spectate — last player alive wins.</p>
          {!arenaUi ? (
            <div className="space-y-3">
              <div>
                <label htmlFor="arena-name" className="text-sm font-bold text-[#FFF1CF]">Your name</label>
                <input id="arena-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="You" maxLength={24}
                  className="w-full mt-1 bg-black/40 border border-[#8B7BB8] rounded-lg px-3 py-2 font-bold" />
              </div>
              <PrepTimeSelector value={prepChoice} onChange={setPrepChoice} />
              <button type="button" onClick={() => onCreate(generateRoomCode(), displayName(), prepChoice)} className="w-full px-4 py-2.5 rounded-xl btn-primary font-black">Create arena</button>
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); tryJoin(); }}>
                <input value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())} placeholder="Room code" aria-label="Room code" aria-invalid={Boolean(err)}
                  className="flex-1 bg-black/40 border border-[#8B7BB8] rounded-lg px-3 py-2 font-black tracking-widest text-center uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD97D]" maxLength={6} />
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#3D3170] border border-[#8B7BB8] hover:bg-[#9B6BFF] font-bold text-sm text-[#FFF1CF]">Join</button>
              </form>
              {err && <p role="alert" className="text-sm text-[#FF8FA3]">{err}</p>}
              <p className="text-xs text-[#CFC6EC]">
                {supabaseConfigured
                  ? "Online: arenas sync in real time via Supabase Realtime — share the code anywhere."
                  : "Local transport: open the game in more tabs or windows and join there — arenas sync between tabs of this browser. Configure VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY (see .env.example) for online play across devices."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-center">Room code<br /><span className="font-black text-3xl tracking-[0.3em] text-[#FFC94D]">{arenaUi.code}</span></p>
              <p className="text-sm text-center text-[#CFC6EC]">
                {arenaUi.started
                  ? `Round ${arenaUi.round} · ${kind === "pvp" ? "PvP round" : "Monster round"} · ${transportKind === "supabase" ? "online (Supabase)" : "local tabs"}`
                  : `${playerCount}/4 players · ${transportKind === "supabase" ? "online (Supabase)" : "local tabs"}`}
              </p>
              {isHost && !arenaUi.started && onPrepSecondsChange && (
                <PrepTimeSelector value={prepSeconds} onChange={onPrepSecondsChange} />
              )}
              {!arenaUi.started && !isHost && (
                <p className="text-xs text-center text-[#CFC6EC]">Prep time is set by the host ({prepSeconds >= 60 ? "1m" : `${prepSeconds}s`} per round).</p>
              )}
              {!me && <p className="text-sm text-[#FF8FA3]">You are not in this arena — it may be full or already started.</p>}
              <p className="text-sm text-[#FFF1CF]">{phaseHint()}</p>
              {showPairings && pairings.length > 0 && (
                <div>
                  <p className="text-xs font-black tracking-wide text-[#FFC94D] mb-1">PAIRINGS</p>
                  <ul className="text-sm text-[#CFC6EC] space-y-0.5">
                    {pairings.map((pr) => (
                      <li key={`${pr.kind}-${pr.a}-${pr.b ?? ""}`}>
                        {pr.kind === "monster" ? `${nameOf(pr.a)} vs monster`
                          : pr.kind === "ghost" ? `${nameOf(pr.a)} vs ghost of ${nameOf(pr.ghostOf ?? pr.b ?? "")}`
                          : `${nameOf(pr.a)} vs ${pr.b ? nameOf(pr.b) : ""}`}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div>
                <p className="text-xs font-black tracking-wide text-[#FFC94D] mb-1">{arenaUi.phase === "match-end" ? "STANDINGS" : "PLAYERS"}</p>
                <ul className="space-y-1.5">
                  {arenaStandings(arenaUi).map((p) => (
                    <li key={p.id} className="rounded-lg bg-black/30 border border-[#8B7BB8]/50 px-3 py-2">
                      <div className="flex items-center gap-2 text-sm">
                        <span className="flex-1 font-bold text-[#FFF1CF] truncate">
                          {p.place != null ? `#${p.place} ` : ""}{p.name}{p.id === arenaUi.localId ? " (you)" : ""}
                        </span>
                        {p.id === arenaUi.hostId && <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-[#FFC94D] text-[#241B35]">HOST</span>}
                        {!p.alive && <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-[#8B7BB8] text-white">OUT</span>}
                        <span className="font-black text-[#FFC94D]">Pool {p.pool}</span>
                        <span className="text-xs text-[#CFC6EC]">
                          {!p.alive ? "eliminated"
                            : !arenaUi.started ? "in lobby"
                            : p.lockedRound === arenaUi.round ? "locked ✓"
                            : resultFor(arenaUi, p.id, arenaUi.round) ? "result in ✓"
                            : "building…"}
                        </span>
                        {arenaUi.phase === "match-end" && p.rematch && <span className="text-xs text-[#7BE3A8]">rematch ✓</span>}
                      </div>
                      {arenaUi.started && (
                        <div className="h-1.5 rounded bg-black/50 mt-1.5 overflow-hidden">
                          <div className="h-full bg-[#FFC94D]" style={{ width: `${Math.max(0, Math.min(100, p.pool))}%` }} />
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
              {arenaUi.lastError && <p role="alert" className="text-sm text-[#FF8FA3]">{arenaUi.lastError}</p>}
              <div className="flex gap-2 justify-center flex-wrap pt-1">
                {canStart && (
                  <button type="button" onClick={onStart} className="px-4 py-2 rounded-lg btn-primary font-black text-sm">Start arena</button>
                )}
                {onLock && arenaUi.started && arenaUi.phase !== "match-end" && me?.alive && !myLocked && (
                  <button type="button" onClick={onLock} className="px-4 py-2 rounded-lg btn-primary font-black text-sm">Lock build</button>
                )}
                {arenaUi.phase === "match-end" && (
                  <button type="button" onClick={onRematch} disabled={Boolean(me?.rematch)}
                    className="px-4 py-2 rounded-lg bg-[#3D3170] border border-[#8B7BB8] hover:bg-[#9B6BFF] font-bold text-sm text-[#FFF1CF] disabled:opacity-60">
                    {me?.rematch ? "Rematch voted ✓" : "Vote rematch"}
                  </button>
                )}
                <button type="button" onClick={onLeave} className="px-4 py-2 rounded-lg bg-[#3D3170] border border-[#8B7BB8] hover:bg-[#9B6BFF] font-bold text-sm text-[#FFF1CF]">Leave arena</button>
              </div>
              {arenaUi.phase === "lobby" && isHost && playerCount < 2 && (
                <p className="text-xs text-center text-[#CFC6EC]">Waiting for at least one more player…</p>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
