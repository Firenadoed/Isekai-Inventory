import { useRef } from "react";
import { CHARACTERS } from "../game/characters.ts";
import { CharSprite } from "./CharSprite.tsx";
import { useDialogFocus } from "../lib/hooks/useDialogFocus.ts";

// Pick your hero from the 10 main characters. The selected sprite is used
// for your prep portrait and your battle fighter (and tint-flipped for the
// enemy side when a matching opponent appears).
export interface CharacterSelectPanelProps {
  selectedId: string;
  onSelect: (id: string) => void;
  onClose: () => void;
}

export function CharacterSelectPanel({ selectedId, onSelect, onClose }: CharacterSelectPanelProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef, onClose);
  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/65" onClick={onClose} aria-hidden="true" />
      <div ref={dialogRef} tabIndex={-1} className="panel relative pointer-events-auto w-full max-w-2xl p-5 max-h-[88dvh] overflow-y-auto" role="dialog" aria-modal="true" aria-label="Choose your character">
        <div className="flex items-center justify-between gap-2 mb-1">
          <h3 className="font-black text-xl text-[#FFF1CF]">Choose your character</h3>
          <button type="button" onClick={onClose} className="px-3 py-1.5 rounded-lg bg-[#3D3170] border border-[#8B7BB8] hover:bg-[#9B6BFF] font-bold text-sm">Close</button>
        </div>
        <p className="text-xs text-[#CFC6EC] mb-4">Your hero fights beside your backpack in every battle. Cosmetic only — stats come from your build.</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {CHARACTERS.map((c) => {
            const selected = c.id === selectedId;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => { onSelect(c.id); onClose(); }}
                aria-pressed={selected}
                className={`rounded-xl border-2 p-3 flex flex-col items-center gap-1.5 transition-colors ${selected ? "border-[#FFC94D] bg-[#FFC94D]/15" : "border-[#8B7BB8]/60 bg-black/30 hover:border-[#FFC94D] hover:bg-black/50"}`}
              >
                <div className="h-[70px] w-full flex items-end justify-center">
                  <CharSprite char={c} height={64} maxWidth={108} />
                </div>
                <span className="font-black text-sm text-[#FFF1CF] leading-tight">{c.name}</span>
                <span className="text-[11px] text-[#CFC6EC] leading-tight">{c.title}</span>
                {selected && <span className="text-[10px] font-black text-[#FFC94D]">SELECTED</span>}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
