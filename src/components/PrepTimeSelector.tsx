import { PREP_TIME_OPTIONS, prepTimeLabel } from "../game/liveMatch.ts";

// Host-only prep-duration picker (20s / 40s / 1m) shown in the live-room
// host menus. The chosen value is synced to guests via hello/start msgs.
export function PrepTimeSelector({ value, onChange }: { value: number; onChange: (seconds: number) => void }) {
  return (
    <div>
      <p className="text-xs font-black tracking-wide text-[#FFC94D] mb-1.5">PREP TIME (HOST)</p>
      <div className="flex gap-2" role="radiogroup" aria-label="Prep time">
        {PREP_TIME_OPTIONS.map((s) => (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={value === s}
            onClick={() => onChange(s)}
            className={`flex-1 px-3 py-2 rounded-lg font-black text-sm border ${value === s ? "btn-primary" : "bg-[#3D3170] border border-[#8B7BB8] hover:bg-[#9B6BFF] text-[#FFF1CF]"}`}
          >
            {prepTimeLabel(s)}
          </button>
        ))}
      </div>
      <p className="text-[11px] text-[#9A8FB5] mt-1">Applies to every prep round in this room. Solo prep is fixed at 50s.</p>
    </div>
  );
}
