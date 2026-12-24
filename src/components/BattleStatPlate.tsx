import type { ReactNode } from "react";
import type { BattleSide } from "../game/battle.ts";

interface StatusChip {
  key: string;
  label: string;
  value: string;
  kind: "buff" | "debuff";
  color: string;
  bg: string;
  icon: ReactNode;
}

function StatusSvg({ type }: { type: string }) {
  const cls = "w-3 h-3 shrink-0";
  switch (type) {
    case "empower":
      return (
        <svg className={cls} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d="M8 1.5L10.5 6H8.8V14H7.2V6H5.5L8 1.5Z" />
        </svg>
      );
    case "heat":
      return (
        <svg className={cls} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d="M8.5 1.5C9.5 4.2 6.8 5.4 6.8 7.6c0 1 .7 1.7 1.5 1.7.9 0 1.4-.7 1.5-1.5 1.5 1.1 2.4 2.7 2.4 4.3A4.2 4.2 0 0 1 8 15a4.2 4.2 0 0 1-4.2-4.2c0-2.6 2.1-4.6 4.7-9.3Z" />
        </svg>
      );
    case "luck":
      return (
        <svg className={cls} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d="M8 1.5l1.9 4.1 4.5.5-3.3 3.1.9 4.4L8 11.4 4 13.6l.9-4.4L1.6 6.1l4.5-.5L8 1.5Z" />
        </svg>
      );
    case "regen":
      return (
        <svg className={cls} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d="M6.5 2h3v4.5H14v3H9.5V14h-3V9.5H2v-3h4.5V2Z" />
        </svg>
      );
    case "spikes":
      return (
        <svg className={cls} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d="M8 1l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z" />
        </svg>
      );
    case "vampirism":
      return (
        <svg className={cls} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d="M8 1.8S3.5 6.8 3.5 10.2a4.5 4.5 0 0 0 9 0C12.5 6.8 8 1.8 8 1.8Z" />
        </svg>
      );
    case "mana":
      return (
        <svg className={cls} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d="M8 1.2L13 8l-5 6.8L3 8l5-6.8Z" />
        </svg>
      );
    case "fullness":
      return (
        <svg className={cls} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <circle cx="8" cy="8.5" r="5" />
          <path d="M8 2c1.2 0 2.2.8 2.5 1.8H5.5C5.8 2.8 6.8 2 8 2Z" />
        </svg>
      );
    case "shield":
      return (
        <svg className={cls} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d="M8 1.5L13.5 3.8v4c0 3.3-2.3 5.8-5.5 6.8-3.2-1-5.5-3.5-5.5-6.8v-4L8 1.5Z" />
        </svg>
      );
    case "blind":
      return (
        <svg className={cls} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <path d="M1.8 8s2.5-4 6.2-4 6.2 4 6.2 4-2.5 4-6.2 4-6.2-4-6.2-4Z" />
          <path d="M2.5 13.5l11-11" />
        </svg>
      );
    case "cold":
      return (
        <svg className={cls} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <path d="M8 1.5v13M2.4 4.8l11.2 6.4M13.6 4.8L2.4 11.2" />
        </svg>
      );
    case "poison":
      return (
        <svg className={cls} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d="M8 1.8C5.2 1.8 3.2 3.8 3.2 6.3c0 1.6.8 3 2 3.8v2.1c0 .7.6 1.3 1.3 1.3h3c.7 0 1.3-.6 1.3-1.3v-2.1c1.2-.8 2-2.2 2-3.8 0-2.5-2-4.5-4.8-4.5ZM6.2 7a1 1 0 1 1 0-2 1 1 0 0 1 0 2Zm3.6 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z" />
        </svg>
      );
    case "fatigue":
      return (
        <svg className={cls} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d="M10.8 2.2A5.6 5.6 0 1 0 13.8 10a4.6 4.6 0 0 1-3-7.8Z" />
        </svg>
      );
    case "reflect":
      return (
        <svg className={cls} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12.5 5.5H4.5L7 3M3.5 10.5h8L9 13" />
        </svg>
      );
    case "resist":
      return (
        <svg className={cls} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M8 1.8L13 4v4c0 2.9-2 5-5 6.2C5 13 3 10.9 3 8V4l5-2.2Z" />
          <path d="M6 8l1.5 1.5L10.5 6.5" />
        </svg>
      );
    case "dodge":
      return (
        <svg className={cls} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
          <path d="M2.5 5h6.5M4.5 8h8M2.5 11h6.5" />
        </svg>
      );
    case "invuln":
      return (
        <svg className={cls} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d="M8 1.5l2.2 4.5 5 .7-3.6 3.5.8 5L8 12.8 3.6 15.2l.8-5L.8 6.7l5-.7L8 1.5Z" />
        </svg>
      );
    case "stun":
      return (
        <svg className={cls} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d="M9.2 1.2L3.5 9h4.1l-1 5.8L12.5 7H8.4l.8-5.8Z" />
        </svg>
      );
    case "nullify":
      return (
        <svg className={cls} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <circle cx="8" cy="8" r="5.5" />
          <path d="M4.2 4.2l7.6 7.6" />
        </svg>
      );
    case "unhealing":
      return (
        <svg className={cls} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
          <path d="M8 13.2S3 9.8 3 6.2a2.8 2.8 0 0 1 5-1.7A2.8 2.8 0 0 1 13 6.2c0 3.6-5 7-5 7Z" />
          <path d="M3 13L13 3" />
        </svg>
      );
    default:
      return (
        <svg className={cls} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <circle cx="8" cy="8" r="4" />
        </svg>
      );
  }
}

export interface BattleStatPlateProps {
  side: Pick<BattleSide, "hp" | "maxHp" | "buffs" | "status" | "debuffs" | "fatigue" | "stamina" | "maxStamina" | "block" | "blockChance"> & {
    stunTimer?: number;
    invulnTimer?: number;
  };
  name: string;
  isEnemy?: boolean;
  speed?: number;
  paused?: boolean;
}

export function BattleStatPlate({ side, name, isEnemy = false, speed = 1, paused = false }: BattleStatPlateProps) {
  const spd = Math.max(1, speed || 1);
  const fillMs = paused ? 0 : Math.round(400 / spd);
  const ghostMs = paused ? 0 : Math.round(1100 / spd);

  // Guard against showing 0 HP while still alive (e.g. fractional HP > 0).
  const isAlive = side.hp > 0;
  const shownHp = isAlive ? Math.max(1, Math.ceil(side.hp)) : 0;
  const rawHpPct = (shownHp / (side.maxHp || 1)) * 100;
  const hpPct = isAlive ? Math.max(3, Math.min(100, rawHpPct)) : 0;

  const stam = side.stamina ?? 0;
  const maxStam = side.maxStamina ?? 5;
  const stamPct = Math.max(0, Math.min(100, (stam / (maxStam || 1)) * 100));
  const blockVal = Math.max(0, Math.floor(side.block || 0));

  const chips: StatusChip[] = [];

  const buffMeta: Array<[string, string, string, string]> = [
    ["empower", "Empower", "#FFC94D", "#2E2452"],
    ["heat", "Heat", "#FF7EB6", "#2E2452"],
    ["luck", "Luck", "#58D68D", "#2E2452"],
    ["regen", "Regen", "#58D68D", "#2E2452"],
    ["spikes", "Spikes", "#FF6B81", "#2E2452"],
    ["vampirism", "Vampirism", "#FF5277", "#2E2452"],
    ["mana", "Mana", "#4DE8D8", "#2E2452"],
    ["fullness", "Fullness", "#FFF1CF", "#2E2452"],
    ["reflect", "Reflect", "#C4A0FF", "#2E2452"],
    ["resist", "Resist", "#6EC6FF", "#2E2452"],
    ["dodge", "Dodge", "#7EE2A8", "#2E2452"],
  ];

  for (const [k, label, color, bg] of buffMeta) {
    const v = side.buffs?.[k] || 0;
    if (v > 0) {
      chips.push({ key: `b-${k}`, label: `${label} ${v}`, value: String(v), kind: "buff", color, bg, icon: <StatusSvg type={k} /> });
    }
  }
  if ((side.invulnTimer || 0) > 0) {
    const sec = (side.invulnTimer || 0).toFixed(1);
    chips.push({ key: "b-invuln", label: `Invulnerable ${sec}s`, value: `${sec}s`, kind: "buff", color: "#FFE39A", bg: "#3A2C63", icon: <StatusSvg type="invuln" /> });
  }
  const dr = side.status?.damageReduction || 0;
  if (dr > 0) {
    const pct = Math.round(dr * 100);
    chips.push({ key: "b-dr", label: `Damage Reduction ${pct}%`, value: `${pct}%`, kind: "buff", color: "#6EC6FF", bg: "#2E2452", icon: <StatusSvg type="shield" /> });
  }
  const cr = side.status?.critResist || 0;
  if (cr > 0) {
    const pct = Math.round(cr * 100);
    chips.push({ key: "b-cr", label: `Crit Resist ${pct}%`, value: `${pct}%`, kind: "buff", color: "#4DE8D8", bg: "#2E2452", icon: <StatusSvg type="shield" /> });
  }
  const bc = Math.max(side.status?.blockChance || 0, side.blockChance || 0);
  if (bc > 0) {
    const pct = Math.round(bc * 100);
    chips.push({ key: "b-bc", label: `Block Chance ${pct}%`, value: `${pct}%`, kind: "buff", color: "#6EC6FF", bg: "#2E2452", icon: <StatusSvg type="shield" /> });
  }
  const sr = side.status?.stunResist || 0;
  if (sr > 0) {
    const pct = Math.round(sr * 100);
    chips.push({ key: "b-sr", label: `Stun Resist ${pct}%`, value: `${pct}%`, kind: "buff", color: "#FFE39A", bg: "#2E2452", icon: <StatusSvg type="resist" /> });
  }
  const ha = (side.status?.healAmp || 0) - (side.status?.healReduce || 0);
  if (ha !== 0) {
    const pct = Math.round(ha * 100);
    chips.push({ key: "b-ha", label: `Healing ${pct > 0 ? "+" : ""}${pct}%`, value: `${pct > 0 ? "+" : ""}${pct}%`, kind: pct > 0 ? "buff" : "debuff", color: pct > 0 ? "#58D68D" : "#FF6B81", bg: "#2E2452", icon: <StatusSvg type="regen" /> });
  }

  if ((side.stunTimer || 0) > 0) {
    const sec = (side.stunTimer || 0).toFixed(1);
    chips.push({ key: "d-stun", label: `Stunned ${sec}s`, value: `${sec}s`, kind: "debuff", color: "#FFC94D", bg: "#5A2438", icon: <StatusSvg type="stun" /> });
  }
  const debuffMeta: Array<[string, string, number, string, string]> = [
    ["blind", "Blind", side.debuffs?.blind || 0, "#FFF1CF", "#5B4B8A"],
    ["cold", "Cold", side.debuffs?.cold || 0, "#6EC6FF", "#1E3A5F"],
    ["poison", "Poison", side.debuffs?.poison || 0, "#E3B8FF", "#4E2375"],
    ["nullify", "Nullify", side.debuffs?.nullify || 0, "#FF99C8", "#5A2448"],
    ["unhealing", "Unhealing", side.debuffs?.unhealing || 0, "#FF6B81", "#5A2438"],
    ["fatigue", "Fatigue", side.fatigue || 0, "#D8CFF2", "#3A2C63"],
  ];

  for (const [k, label, v, color, bg] of debuffMeta) {
    if (v > 0) {
      chips.push({ key: `d-${k}`, label: `${label} ${v}`, value: String(v), kind: "debuff", color, bg, icon: <StatusSvg type={k} /> });
    }
  }

  return (
    <div className={`plate stat-plate-compact overflow-hidden text-left ${isEnemy ? "stat-plate-enemy" : "stat-plate-player"}`}>
      <div className="ribbon flex items-center justify-between gap-1 font-black text-[11px] sm:text-[13px] py-1 px-2 sm:px-2.5">
        <span className="truncate">{name}</span>
        {blockVal > 0 && (
          <span
            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-void/90 border border-guard text-guard text-[10px] sm:text-[11px] font-black leading-none shrink-0"
            title={`Guard: ${blockVal}`}
          >
            <StatusSvg type="shield" />
            {blockVal}
          </span>
        )}
      </div>

      <div className="px-2 sm:px-2.5 py-1.5 space-y-1 text-[10px] sm:text-[11px] font-bold">
        {/* Health bar */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          <svg className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-hp shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 21s-7.5-4.9-10-9.3C.4 8 2.4 4.5 6 4.5c2 0 3.4 1.1 4.2 2.3h3.6C14.6 5.6 16 4.5 18 4.5c3.6 0 5.6 3.5 4 7.2C19.5 16.1 12 21 12 21z" />
          </svg>
          <div className="flex-1 h-2.5 sm:h-3 bg-ink/30 rounded-full overflow-hidden border border-ink relative">
            <div
              className="hp-ghost absolute inset-y-0 left-0 h-full"
              style={{ width: hpPct + "%", transitionDuration: ghostMs + "ms" }}
              aria-hidden="true"
            />
            <div
              className="hp-fill hp-bar absolute inset-y-0 left-0 h-full"
              style={{ width: hpPct + "%", transitionDuration: fillMs + "ms" }}
            />
          </div>
          <span className="w-9 sm:w-11 text-right tabular-nums font-black text-ink shrink-0">{shownHp}/{side.maxHp}</span>
        </div>

        {/* Stamina bar */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          <svg className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#148F84] shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M13 2L4.5 13.5h6L9.5 22 19.5 10.5h-6L13 2z" />
          </svg>
          <div className="flex-1 h-2 sm:h-2.5 bg-ink/30 rounded-full overflow-hidden border border-ink">
            <div
              className="hp-fill h-full stamina-bar"
              style={{ width: stamPct + "%", transitionDuration: fillMs + "ms" }}
            />
          </div>
          <span className="w-9 sm:w-11 text-right tabular-nums font-black text-ink shrink-0">{Math.floor(stam)}/{maxStam}</span>
        </div>

        {/* Active Buffs / Debuffs — rendered only when at least one is active */}
        {chips.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-0.5" aria-label="Active status effects">
            {chips.map((c) => (
              <span
                key={c.key}
                title={c.label}
                aria-label={c.label}
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[11px] font-black leading-none border border-ink/60"
                style={{ color: c.color, backgroundColor: c.bg }}
              >
                {c.icon}
                <span>{c.value}</span>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
