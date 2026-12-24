import type { CSSProperties } from "react";
import type { ItemDef } from "../game/items.ts";
import { useCountUp } from "../lib/hooks/useCountUp.ts";

export interface BattleResultCardProps {
  visible: boolean;
  isWin: boolean;
  isGameOver: boolean;
  isRunVictory?: boolean;
  isLiveMode: boolean;
  goldReward: number;
  bonusGold: number;
  runHeal: number;
  runDamage: number;
  lossTip?: string | null;
  lootDefs: ItemDef[];
  buttonLabel: string;
  onAction: () => void;
  secondaryLabel?: string;
  onSecondaryAction?: () => void;
}

const CONFETTI_PIECES = [
  { x: -135, y: -115, r: -48, c: "#FFC94D", w: 9, h: 5, d: 0 },
  { x: -95, y: -135, r: 35, c: "#4DE8D8", w: 7, h: 7, d: 40 },
  { x: -45, y: -145, r: -25, c: "#FF7EB6", w: 10, h: 5, d: 80 },
  { x: 10, y: -150, r: 52, c: "#9B6BFF", w: 8, h: 6, d: 20 },
  { x: 65, y: -140, r: -40, c: "#FFC94D", w: 10, h: 5, d: 60 },
  { x: 115, y: -120, r: 28, c: "#4DE8D8", w: 8, h: 8, d: 30 },
  { x: 145, y: -75, r: 65, c: "#FF7EB6", w: 9, h: 5, d: 90 },
  { x: -148, y: -65, r: -60, c: "#FFF1CF", w: 7, h: 7, d: 70 },
  { x: -125, y: 25, r: 42, c: "#9B6BFF", w: 8, h: 5, d: 110 },
  { x: 130, y: 30, r: -55, c: "#FFC94D", w: 9, h: 5, d: 100 },
  { x: -75, y: 95, r: -30, c: "#4DE8D8", w: 7, h: 5, d: 120 },
  { x: 85, y: 90, r: 48, c: "#FF7EB6", w: 8, h: 6, d: 130 },
  { x: -20, y: -125, r: 15, c: "#FFF1CF", w: 6, h: 6, d: 50 },
  { x: 42, y: -118, r: -18, c: "#58D68D", w: 8, h: 5, d: 85 },
];

export function BattleResultCard({
  visible,
  isWin,
  isGameOver,
  isRunVictory = false,
  isLiveMode,
  goldReward,
  bonusGold,
  runHeal,
  runDamage,
  lossTip,
  lootDefs,
  buttonLabel,
  onAction,
  secondaryLabel,
  onSecondaryAction,
}: BattleResultCardProps) {
  const totalGold = isWin && !isGameOver ? goldReward + bonusGold : 0;
  const shownGold = useCountUp(visible && totalGold > 0, totalGold, 650);

  if (!visible) return null;

  const title = isGameOver ? "Game Over" : isRunVictory ? "Run Victory!" : isWin ? "Victory!" : "Defeat";
  const accentBorder = isWin && !isGameOver ? "border-gold" : "border-danger";
  const titleColor = isWin && !isGameOver ? "text-gold" : "text-danger";

  return (
    <div className="result-overlay absolute inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      {/* Confetti / sparkle burst on victory */}
      {isWin && !isGameOver && (
        <div className="result-confetti pointer-events-none" aria-hidden="true">
          {CONFETTI_PIECES.map((p, idx) => (
            <span
              key={idx}
              className="confetti-piece"
              style={
                {
                  "--cx": `${p.x}px`,
                  "--cy": `${p.y}px`,
                  "--cr": `${p.r}deg`,
                  width: p.w,
                  height: p.h,
                  backgroundColor: p.c,
                  animationDelay: `${p.d}ms`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}

      <div
        className={`result-card relative w-full max-w-[360px] max-h-[calc(100%-16px)] overflow-y-auto rounded-2xl border-[3px] ${accentBorder} bg-ink/96 px-4 py-4 sm:px-6 sm:py-5 text-center shadow-[0_20px_50px_rgba(0,0,0,0.75)]`}
      >
        <h2
          className={`font-black text-3xl sm:text-4xl tracking-tight leading-none ${titleColor}`}
          style={{ textShadow: "0 3px 0 #17102E, 0 0 18px rgba(0,0,0,0.45)" }}
        >
          {title}
        </h2>

        {/* Body — never repeats Victory!/Defeat */}
        <div className="mt-3 space-y-2.5 text-sm text-cream">
          {isLiveMode ? (
            <p className="text-lavender font-semibold">Result sent — waiting for opponent…</p>
          ) : isGameOver ? (
            <div className="space-y-2">
              <p className="text-cream/90 font-semibold">Run health depleted. Start a fresh adventure!</p>
              {lossTip && (
                <p className="rounded-lg bg-void/75 border border-plum/50 px-3 py-2 text-xs text-lavender leading-snug">
                  <b className="text-gold">Tip: </b>{lossTip}
                </p>
              )}
            </div>
          ) : isWin ? (
            <>
              {isRunVictory && (
                <p className="text-xs font-bold text-portal">
                  Round 18 cleared — campaign complete! Push into scaling Endless Mode or start a fresh build.
                </p>
              )}
              <div className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-void/85 border border-gold/60">
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="12" cy="12" r="9.5" fill="#FFC94D" stroke="#8C6220" strokeWidth="1.8" />
                  <circle cx="12" cy="12" r="5.5" stroke="#FFF1CF" strokeWidth="1.5" opacity="0.85" />
                </svg>
                <span className="font-black text-xl tabular-nums text-gold">+{shownGold}</span>
                <span className="text-xs font-bold uppercase tracking-wider text-cream/85">Gold next round</span>
              </div>
              {bonusGold > 0 && (
                <p className="text-xs text-lavender">Includes +{bonusGold}g from your backpack items</p>
              )}
              {runHeal > 0 && (
                <p className="text-xs font-bold text-heal">+{runHeal} Run Health restored</p>
              )}
              {lootDefs.length > 0 && (
                <div className="pt-1">
                  <div className="text-[11px] uppercase tracking-wider font-black text-portal mb-1.5">Bonus Loot</div>
                  <div className="flex items-center justify-center gap-2 flex-wrap">
                    {lootDefs.map((def, i) => (
                      <div
                        key={`${def.id}-${i}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-panel border border-plum text-xs font-bold text-cream"
                      >
                        {def.asset && (
                          <img src={def.asset} alt={def.name} draggable={false} className="w-5 h-5 object-contain" />
                        )}
                        <span>{def.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-2">
              <div className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-void/85 border border-danger/60">
                <svg className="w-4 h-4 text-danger shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 21s-7.5-4.9-10-9.3C.4 8 2.4 4.5 6 4.5c2 0 3.4 1.1 4.2 2.3h3.6C14.6 5.6 16 4.5 18 4.5c3.6 0 5.6 3.5 4 7.2C19.5 16.1 12 21 12 21z" />
                </svg>
                <span className="font-black text-base text-danger">-{runDamage} Run Health</span>
              </div>
              {lossTip && (
                <p className="rounded-lg bg-void/75 border border-plum/50 px-3 py-2 text-xs text-lavender leading-snug">
                  <b className="text-gold">Tip: </b>{lossTip}
                </p>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={isLiveMode ? undefined : onAction}
          disabled={isLiveMode}
          className="mt-4 w-full py-3 rounded-xl btn-primary text-lg font-black shadow-lg disabled:opacity-70 cursor-pointer disabled:cursor-default"
        >
          {buttonLabel}
        </button>
        {!isLiveMode && secondaryLabel && onSecondaryAction && (
          <button
            type="button"
            onClick={onSecondaryAction}
            className="mt-2 w-full py-2.5 rounded-xl bg-panel-raised border border-plum hover:bg-panel text-sm font-bold text-cream cursor-pointer"
          >
            {secondaryLabel}
          </button>
        )}
      </div>
    </div>
  );
}
