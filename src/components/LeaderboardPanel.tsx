import { useRef } from "react";
import type { Profile } from "../game/auth.ts";
import { rankForRating } from "../game/ranks.ts";
import { RankEmblem } from "./RankEmblem.tsx";
import { useDialogFocus } from "../lib/hooks/useDialogFocus.ts";

// Leaderboard modal (presentational): App fetches rows when the panel
// opens / on Refresh, since bare useEffect fetching is banned outside hooks.
export interface LeaderboardPanelProps {
  rows: Profile[];
  loading: boolean;
  myId: string | null;
  myPlace: number | null;
  error: string | null;
  onLogin?: () => void;
  onRefresh: () => void;
  onClose: () => void;
}

export function LeaderboardPanel({ rows, loading, myId, myPlace, error, onLogin, onRefresh, onClose }: LeaderboardPanelProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef, onClose);
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/65" onClick={onClose} aria-hidden="true" />
      <div ref={dialogRef} tabIndex={-1} className="panel relative pointer-events-auto w-full max-w-md p-5 max-h-[85dvh] flex flex-col" role="dialog" aria-modal="true" aria-label="Leaderboard">
        <div className="flex items-center justify-between gap-2 mb-2">
          <h3 className="font-black text-xl text-[#FFF1CF] inline-flex items-center gap-2">
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="#FFC94D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4a2 2 0 0 0 0 4h3M17 6h3a2 2 0 0 1 0 4h-3" />
            </svg>
            Leaderboard
          </h3>
          <div className="flex gap-2">
            <button type="button" onClick={onRefresh} disabled={loading} className="px-3 py-1.5 rounded-lg bg-[#3D3170] border border-[#8B7BB8] hover:bg-[#9B6BFF] font-bold text-sm disabled:opacity-60">Refresh</button>
            <button type="button" onClick={onClose} className="px-3 py-1.5 rounded-lg bg-[#3D3170] border border-[#8B7BB8] hover:bg-[#9B6BFF] font-bold text-sm">Close</button>
          </div>
        </div>
        <p className="text-xs text-[#CFC6EC] mb-3">Ranked by Elo rating from Live 1v1 and Arena matches (login required).{myPlace != null ? ` You are #${myPlace}.` : ""}</p>
        {!myId && onLogin && (
          <div className="mb-3 flex items-center justify-between gap-2 rounded-lg bg-[#FFC94D]/12 border border-[#FFC94D]/55 px-3 py-2">
            <span className="text-xs text-[#FFF1CF] font-semibold">Log in to track your rank &amp; Elo progression.</span>
            <button type="button" onClick={onLogin} className="shrink-0 px-2.5 py-1 rounded-md bg-[#FFC94D] text-[#17102E] hover:brightness-110 text-xs font-black">Log in</button>
          </div>
        )}
        {error && <p role="alert" className="text-sm text-[#FF8FA3] mb-2">{error}</p>}
        <div className="overflow-y-auto min-h-0">
          {loading && rows.length === 0 ? (
            <p className="text-sm text-[#CFC6EC] py-6 text-center">Loading rankings…</p>
          ) : rows.length === 0 ? (
            <p className="text-sm text-[#CFC6EC] py-6 text-center">No ranked players yet — log in and win a live match to claim the first spot.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-wider text-[#9A8FB5]">
                  <th className="py-1 pr-2 font-black">#</th>
                  <th className="py-1 pr-2 font-black">Player</th>
                  <th className="py-1 pr-2 font-black text-right">Rating</th>
                  <th className="py-1 font-black text-right">W / L</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p, i) => {
                  const isMe = p.id === myId;
                  const rank = rankForRating(p.rating);
                  return (
                    <tr key={p.id} className={isMe ? "bg-[#FFC94D]/15 text-[#FFF1CF] font-bold" : "text-[#CFC6EC]"}>
                      <td className="py-1.5 pr-2 font-black text-[#FFC94D]">{i + 1}</td>
                      <td className="py-1.5 pr-2">{p.display_name}{isMe ? " (you)" : ""}</td>
                      <td className="py-1.5 pr-2 text-right font-black">
                        <span className="inline-flex items-center justify-end gap-1" title={`${rank.name} (${p.rating})`}>
                          <RankEmblem tier={rank} size={15} />
                          <span style={{ color: rank.color }}>{p.rating}</span>
                        </span>
                      </td>
                      <td className="py-1.5 text-right">{p.wins} / {p.losses}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
