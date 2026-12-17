import { PREP_TIME_OPTIONS, prepTimeLabel } from "../game/liveMatch.ts";

// Host-only prep-duration segmented control (20s / 40s / 1m) shown in the
// live-room host menus. The chosen value is synced to guests via hello/start msgs.
export function PrepTimeSelector({ value, onChange }: { value: number; onChange: (seconds: number) => void }) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <p className="text-xs font-black tracking-wide uppercase text-[#FFC94D]">Prep time per round</p>
        <span className="text-[11px] font-semibold text-[#CFC6EC]">Host setting</span>
      </div>
      <div
        className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#120C29] border border-[#8B7BB8]/60"
        role="radiogroup"
        aria-label="Prep time per round"
      >
        {PREP_TIME_OPTIONS.map((s) => {
          const selected = value === s;
          return (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(s)}
              className={`px-3 py-2 rounded-lg font-black text-sm transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC94D] ${
                selected
                  ? "bg-[#FFC94D] text-[#1B1338] shadow-[0_2px_10px_rgba(255,201,77,0.35)]"
                  : "text-[#D8CFF2] hover:bg-[#2E2452] hover:text-[#FFF1CF]"
              }`}
            >
              {prepTimeLabel(s)}
            </button>
          );
        })}
      </div>
      <p className="text-[11px] text-[#CFC6EC]/85 mt-1.5 leading-snug">
        Applies to every prep round in this room (solo prep stays 50s).
      </p>
    </div>
  );
}
