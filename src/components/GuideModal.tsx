import { useRef, useState } from "react";
import { defById } from "../game/items.ts";
import { GameIcon } from "./GameIcons.tsx";
import { useDialogFocus } from "../lib/hooks/useDialogFocus.ts";

export interface GuideModalProps {
  onClose: () => void;
}

type GuideTabId = "basics" | "bag" | "crafting" | "combat" | "modes";

const TABS: Array<{ id: GuideTabId; label: string }> = [
  { id: "basics", label: "Basics" },
  { id: "bag", label: "Bag & Synergies" },
  { id: "crafting", label: "Crafting & Gems" },
  { id: "combat", label: "Combat & Stats" },
  { id: "modes", label: "Game Modes" },
];

function GuideSprite({ id, size = 36, label }: { id: string; size?: number; label?: string }) {
  const def = defById(id);
  const src = def?.asset;
  return (
    <span
      title={label ?? def?.name ?? id}
      className="inline-flex items-center justify-center rounded-lg bg-[#120C29] border border-[#8B7BB8]/55 p-1 shrink-0 overflow-hidden"
      style={{ width: size, height: size }}
    >
      {src ? (
        <img src={src} alt={label ?? def?.name ?? id} draggable={false} className="w-full h-full object-contain" />
      ) : (
        <span className="text-[10px] font-black text-[#FFF1CF]">{def?.icon ?? "?"}</span>
      )}
    </span>
  );
}

export function GuideModal({ onClose }: GuideModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef, onClose);
  const [tab, setTab] = useState<GuideTabId>("basics");

  const tabIndex = TABS.findIndex((t) => t.id === tab);
  const prevTab = tabIndex > 0 ? TABS[tabIndex - 1] : null;
  const nextTab = tabIndex < TABS.length - 1 ? TABS[tabIndex + 1] : null;

  return (
    <>
      <div
        className="arena-modal-backdrop fixed inset-0 bg-[#0B071A]/82 backdrop-blur-sm z-[94]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="fixed inset-0 z-[95] flex items-center justify-center pointer-events-none p-3 sm:p-4">
        <div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="guide-modal-title"
          className="arena-modal-panel pointer-events-auto w-full max-w-[820px] h-[min(780px,92dvh)] flex flex-col overflow-hidden rounded-2xl bg-[#1B1338]/96 backdrop-blur-md border-2 border-[#FFC94D]/65 shadow-[0_24px_64px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(255,241,207,0.12)] text-[#FFF1CF] focus:outline-none"
        >
          {/* Fixed Header */}
          <header className="shrink-0 px-5 pt-4 pb-3 border-b border-[#8B7BB8]/35 bg-[#150E2E]/90">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#2E2452] border border-[#FFC94D]/55 text-[#FFC94D] shrink-0" aria-hidden="true">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                  </svg>
                </span>
                <div className="min-w-0">
                  <h3 id="guide-modal-title" className="font-black text-lg sm:text-xl leading-tight text-[#FFF1CF] truncate">
                    How to Play — Codex &amp; Guide
                  </h3>
                  <p className="text-xs text-[#CFC6EC] truncate">
                    Learn the loop in under a minute: buy gear, pack synergies, craft upgrades, and battle.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Guide"
                title="Close (Esc)"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#2E2452] border border-[#8B7BB8]/65 text-[#FFF1CF] hover:bg-[#3D3170] hover:border-[#FFC94D] hover:text-[#FFC94D] transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC94D]"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Section Tabs */}
            <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-0.5 deck-chips-scroll" role="tablist" aria-label="Guide sections">
              {TABS.map((t, idx) => {
                const active = t.id === tab;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab(t.id)}
                    className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl text-xs font-black border transition-colors cursor-pointer ${
                      active
                        ? "bg-[#FFC94D] text-[#1B1338] border-[#FFC94D] shadow-[0_2px_10px_rgba(255,201,77,0.28)]"
                        : "bg-[#2E2452]/75 text-[#E8E1FA] border-[#8B7BB8]/55 hover:bg-[#3D3170] hover:text-[#FFF1CF]"
                    }`}
                  >
                    {idx + 1}. {t.label}
                  </button>
                );
              })}
            </div>
          </header>

          {/* Scrollable Body */}
          <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4">
            {tab === "basics" && (
              <>
                {/* Visual 3-step loop */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-xl bg-[#2E2452]/65 border border-[#8B7BB8]/50 p-3.5 flex flex-col gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="w-11 h-11 rounded-xl bg-[#120C29] border border-[#FFC94D]/55 flex items-center justify-center p-1 shrink-0">
                        <img src="/assets/truck-kun.png" alt="Truck-kun" draggable={false} className="w-full h-full object-contain [image-rendering:pixelated]" />
                      </span>
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-wider text-[#FFC94D]">Step 1</span>
                        <h4 className="font-black text-sm text-[#FFF1CF] leading-tight">Draft Gear</h4>
                      </div>
                    </div>
                    <p className="text-xs text-[#D8CFF2] leading-relaxed">
                      Spend round gold at <b>Truck-kun&apos;s Shop</b> (5 slots). Click <b>Reserve</b> to lock an item through rerolls and into the next round.
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#2E2452]/65 border border-[#8B7BB8]/50 p-3.5 flex flex-col gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="w-11 h-11 rounded-xl bg-[#120C29] border border-[#4DE8D8]/55 flex items-center justify-center gap-0.5 p-1 shrink-0">
                        <img src={defById("sword")?.asset || ""} alt="Sword" draggable={false} className="w-4 h-8 object-contain" />
                        <img src={defById("whetstone")?.asset || ""} alt="Sharpening Stone" draggable={false} className="w-4 h-4 object-contain" />
                      </span>
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-wider text-[#4DE8D8]">Step 2</span>
                        <h4 className="font-black text-sm text-[#FFF1CF] leading-tight">Pack &amp; Synergize</h4>
                      </div>
                    </div>
                    <p className="text-xs text-[#D8CFF2] leading-relaxed">
                      Fit shapes into your unlocked bag slots. Position support items so their <b>star patterns</b> touch your weapons to buff them.
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#2E2452]/65 border border-[#8B7BB8]/50 p-3.5 flex flex-col gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="w-11 h-11 rounded-xl bg-[#120C29] border border-[#FF7EB6]/55 flex items-center justify-center p-1 shrink-0">
                        <img src="/assets/enemies/slime.png" alt="Green Slime" draggable={false} className="w-full h-full object-contain" />
                      </span>
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-wider text-[#FF7EB6]">Step 3</span>
                        <h4 className="font-black text-sm text-[#FFF1CF] leading-tight">Auto-Battle</h4>
                      </div>
                    </div>
                    <p className="text-xs text-[#D8CFF2] leading-relaxed">
                      Hit <b>Start Battle</b> and watch your pack fight automatically! Win rounds to heal run HP and earn gold; lose and your run HP drops.
                    </p>
                  </div>
                </div>

                {/* Shop badges visual key */}
                <div className="rounded-xl bg-[#120C29]/85 border border-[#8B7BB8]/45 p-4">
                  <h4 className="font-black text-xs uppercase tracking-wider text-[#FFC94D] mb-2.5">Shop Badges at a Glance</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className="px-1.5 py-0.5 rounded bg-[#58D68D]/20 border border-[#58D68D]/60 text-[#7EE2A8] text-[10px] font-black shrink-0">SALE</span>
                      <span className="text-[#D8CFF2]">Half price (rounded up). Sells back for the same gold!</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#4DE8D8]/25 border border-[#4DE8D8] text-[#4DE8D8] text-[10px] font-black shrink-0">
                        <GameIcon name="anvil" className="w-2.5 h-2.5" />2× MERGE!
                      </span>
                      <span className="text-[#D8CFF2]">You own 1 copy — buy this 2nd copy to upgrade it!</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#4DE8D8]/25 border border-[#4DE8D8] text-[#4DE8D8] text-[10px] font-black shrink-0">
                        <GameIcon name="anvil" className="w-2.5 h-2.5" />CRAFT!
                      </span>
                      <span className="text-[#D8CFF2]">Buying this completes a recipe with items you own.</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="px-1.5 py-0.5 rounded bg-[#FFC94D] text-[#241B35] text-[10px] font-black shrink-0">★ REC</span>
                      <span className="text-[#D8CFF2]">Part of your equipped Deck Builder blueprint.</span>
                    </div>
                  </div>
                </div>

                {/* Controls cheat sheet */}
                <div className="rounded-xl bg-[#120C29]/85 border border-[#8B7BB8]/45 p-4">
                  <h4 className="font-black text-xs uppercase tracking-wider text-[#4DE8D8] mb-2.5">Fast Inventory Controls</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#E8E1FA]">
                    <div className="flex items-center gap-2">
                      <kbd className="px-1.5 py-0.5 rounded bg-[#2E2452] border border-[#8B7BB8] font-mono text-[11px] font-bold text-[#FFC94D] shrink-0">R / Right-Click</kbd>
                      <span>Rotate held item (Shift+R / Q reverses)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <kbd className="px-1.5 py-0.5 rounded bg-[#2E2452] border border-[#8B7BB8] font-mono text-[11px] font-bold text-[#FFC94D] shrink-0">Drop on 1 item</kbd>
                      <span>Auto-swap items in one fluid motion</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <kbd className="px-1.5 py-0.5 rounded bg-[#2E2452] border border-[#8B7BB8] font-mono text-[11px] font-bold text-[#FFC94D] shrink-0">Right-Click item</kbd>
                      <span>Quick-stash placed item (or Shift+Click)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <kbd className="px-1.5 py-0.5 rounded bg-[#2E2452] border border-[#8B7BB8] font-mono text-[11px] font-bold text-[#FFC94D] shrink-0">Unpack All</kbd>
                      <span>Send all items to Stash in 1 click</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <kbd className="px-1.5 py-0.5 rounded bg-[#2E2452] border border-[#8B7BB8] font-mono text-[11px] font-bold text-[#FFC94D] shrink-0">Esc</kbd>
                      <span>Put held item back (or stash after swap)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <kbd className="px-1.5 py-0.5 rounded bg-[#2E2452] border border-[#8B7BB8] font-mono text-[11px] font-bold text-[#FFC94D] shrink-0">Ctrl+1–3 / 1–3</kbd>
                      <span>Save / reload practice loadouts</span>
                    </div>
                  </div>
                </div>
              </>
            )}

            {tab === "bag" && (
              <>
                {/* Visual Star Adjacency Diagram */}
                <div className="rounded-xl bg-[#120C29]/90 border border-[#8B7BB8]/45 p-4 flex flex-col sm:flex-row items-center gap-5">
                  <div className="shrink-0">
                    <p className="text-[10px] font-black uppercase tracking-wider text-[#4DE8D8] text-center mb-1.5">Star Synergy Example</p>
                    <div className="grid grid-cols-3 gap-1 p-1.5 rounded-xl bg-[#1B1338] border border-[#8B7BB8]/60">
                      {/* Row 1 */}
                      <div className="w-12 h-12 rounded-md bg-[#2E2452]/40 border border-[#8B7BB8]/30" />
                      <div className="w-12 h-12 rounded-md bg-[#9B6BFF]/30 border-2 border-[#A06BFF] flex items-center justify-center text-[10px] font-bold text-[#E0CCFF]">Star</div>
                      <div className="w-12 h-12 rounded-md bg-[#2E2452]/40 border border-[#8B7BB8]/30" />
                      {/* Row 2: Sword (hit) - Whetstone (center) - Dagger (hit) */}
                      <div className="w-12 h-12 rounded-md bg-[#4DE8D8]/35 border-2 border-[#4DE8D8] flex items-center justify-center p-1 shadow-[0_0_10px_rgba(77,232,216,0.5)]">
                        <img src={defById("sword")?.asset || ""} alt="Sword buffed" draggable={false} className="w-full h-full object-contain" />
                      </div>
                      <div className="w-12 h-12 rounded-md bg-[#FFC94D]/25 border-2 border-[#FFC94D] flex items-center justify-center p-1">
                        <img src={defById("whetstone")?.asset || ""} alt="Sharpening Stone" draggable={false} className="w-full h-full object-contain" />
                      </div>
                      <div className="w-12 h-12 rounded-md bg-[#4DE8D8]/35 border-2 border-[#4DE8D8] flex items-center justify-center p-1 shadow-[0_0_10px_rgba(77,232,216,0.5)]">
                        <img src={defById("dagger")?.asset || ""} alt="Dagger buffed" draggable={false} className="w-full h-full object-contain" />
                      </div>
                      {/* Row 3 */}
                      <div className="w-12 h-12 rounded-md bg-[#2E2452]/40 border border-[#8B7BB8]/30" />
                      <div className="w-12 h-12 rounded-md bg-[#9B6BFF]/30 border-2 border-[#A06BFF] flex items-center justify-center text-[10px] font-bold text-[#E0CCFF]">Star</div>
                      <div className="w-12 h-12 rounded-md bg-[#2E2452]/40 border border-[#8B7BB8]/30" />
                    </div>
                  </div>
                  <div className="flex-1 space-y-2 text-xs text-[#D8CFF2] leading-relaxed">
                    <h4 className="font-black text-base text-[#FFF1CF]">How Star Patterns Work</h4>
                    <p>
                      Support items (like <b>Kami Sharpening Stone</b>, <b>Golden Banana</b>, and loose gems) project a star pattern around them. Hover or drag any item to preview its connections:
                    </p>
                    <ul className="space-y-1.5">
                      <li className="flex items-center gap-2">
                        <span className="w-3.5 h-3.5 rounded bg-[#4DE8D8]/45 border-2 border-[#4DE8D8] shrink-0" />
                        <span><b className="text-[#4DE8D8]">Teal cell</b> — Buff is active! A matching weapon/item sits in range.</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="w-3.5 h-3.5 rounded bg-[#9B6BFF]/40 border-2 border-[#A06BFF] shrink-0" />
                        <span><b className="text-[#C4A0FF]">Purple cell</b> — In range, but empty or wrong item type.</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="w-3.5 h-3.5 rounded bg-[#57B8FF]/50 border-2 border-[#57B8FF] shrink-0" />
                        <span><b className="text-[#57B8FF]">Blue cell</b> — Valid gem socket or <b className="text-[#4DE8D8]">2× twin merge</b> target!</span>
                      </li>
                    </ul>
                  </div>
                </div>

                {/* Expanding with Bags + Battle Links */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl bg-[#2E2452]/65 border border-[#8B7BB8]/50 p-3.5 space-y-2">
                    <div className="flex items-center gap-2">
                      <GameIcon name="knapsack" className="w-5 h-5 text-[#FFC94D]" />
                      <h4 className="font-black text-sm text-[#FFF1CF]">Expanding Your Grid</h4>
                    </div>
                    <p className="text-xs text-[#D8CFF2] leading-relaxed">
                      You start with a 4×3 <b>Starter Backpack</b>. Buy extra bags in the shop (like Fanny Pack, Duffle Bag, or Potion Belt) and place them into dark locked space to unlock more slots—many bags also grant bonus effects to items placed inside them!
                    </p>
                    <p className="text-xs text-[#4DE8D8] font-semibold">
                      Tip: Toggle <b>Move Bags</b> to reposition full bags together with everything inside.
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#2E2452]/65 border border-[#8B7BB8]/50 p-3.5 space-y-2">
                    <div className="flex items-center gap-2">
                      <GameIcon name="swords" className="w-5 h-5 text-[#4DE8D8]" />
                      <h4 className="font-black text-sm text-[#FFF1CF]">In-Battle Support Links</h4>
                    </div>
                    <p className="text-xs text-[#D8CFF2] leading-relaxed">
                      During combat, glowing dashed lines connect your support items to the weapons they buff—color-coded by effect (gold for damage/crit, purple for poison, cyan for speed/mana/cold, blue for armor).
                    </p>
                    <p className="text-xs text-[#FFC94D] font-semibold">
                      When a linked weapon attacks, its line and supporting item pulse!
                    </p>
                  </div>
                </div>
              </>
            )}

            {tab === "crafting" && (
              <>
                {/* Visual 2x Self-Upgrade Card */}
                <div className="rounded-xl bg-[#120C29]/90 border border-[#4DE8D8]/50 p-4">
                  <div className="flex items-center justify-between gap-2 flex-wrap mb-2.5">
                    <h4 className="font-black text-sm text-[#FFF1CF] flex items-center gap-1.5">
                      <GameIcon name="anvil" className="w-4 h-4 text-[#4DE8D8]" />
                      <span>2× Self-Upgrades (Drag-to-Merge!)</span>
                    </h4>
                    <span className="px-2 py-0.5 rounded-full bg-[#4DE8D8]/20 border border-[#4DE8D8] text-[#4DE8D8] text-[10px] font-black">
                      DRAG ONTO TWIN
                    </span>
                  </div>
                  <div className="flex items-center justify-center gap-3 flex-wrap py-2 rounded-lg bg-[#1B1338]/80 border border-[#8B7BB8]/35">
                    <div className="flex flex-col items-center gap-1">
                      <GuideSprite id="sword" size={44} />
                      <span className="text-[11px] font-bold text-[#D8CFF2]">{defById("sword")?.name}</span>
                    </div>
                    <span className="font-black text-lg text-[#4DE8D8]">+</span>
                    <div className="flex flex-col items-center gap-1">
                      <GuideSprite id="sword" size={44} />
                      <span className="text-[11px] font-bold text-[#D8CFF2]">{defById("sword")?.name}</span>
                    </div>
                    <span className="font-black text-xl text-[#FFC94D] px-1">→</span>
                    <div className="flex flex-col items-center gap-1">
                      <GuideSprite id="greatsword" size={48} />
                      <span className="text-[11px] font-black text-[#FFC94D]">{defById("greatsword")?.name}</span>
                    </div>
                  </div>
                  <p className="text-xs text-[#D8CFF2] mt-2.5 leading-relaxed">
                    Foundational weapons, shields, rings, pets, and all gemstones can merge <b>2× identical copies</b> into a stronger tier. While holding an item, its twin on your board glows cyan—drop directly on top of it to merge immediately!
                  </p>
                </div>

                {/* Visual Cross-Item Recipes */}
                <div className="rounded-xl bg-[#2E2452]/65 border border-[#8B7BB8]/50 p-4 space-y-2.5">
                  <h4 className="font-black text-sm text-[#FFF1CF]">Cross-Item Recipes &amp; Recipe Book</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="rounded-lg bg-[#120C29]/85 border border-[#8B7BB8]/40 p-2.5 flex items-center justify-center gap-2">
                      <GuideSprite id="sword" size={36} />
                      <span className="font-black text-[#CFC6EC]">+</span>
                      <GuideSprite id="whetstone" size={36} />
                      <span className="font-black text-[#FFC94D]">→</span>
                      <GuideSprite id="kusanagi" size={40} />
                      <span className="text-xs font-bold text-[#FFF1CF] truncate">{defById("kusanagi")?.name}</span>
                    </div>
                    <div className="rounded-lg bg-[#120C29]/85 border border-[#8B7BB8]/40 p-2.5 flex items-center justify-center gap-2">
                      <GuideSprite id="shield" size={36} />
                      <span className="font-black text-[#CFC6EC]">+</span>
                      <GuideSprite id="ruby" size={36} />
                      <span className="font-black text-[#FFC94D]">→</span>
                      <GuideSprite id="gemshield" size={40} />
                      <span className="text-xs font-bold text-[#FFF1CF] truncate">{defById("gemshield")?.name}</span>
                    </div>
                  </div>
                  <p className="text-xs text-[#D8CFF2] leading-relaxed">
                    Hover any item to see its <b>Combinable</b> recipes right in the tooltip (green <b className="text-[#58D68D]">✓</b> shows ingredients you already own). When all pieces are ready, a prompt pops up—or open the <b>Recipe Book</b> in the top bar anytime.
                  </p>
                </div>

                {/* Gem Socketing & 5-Tier Chain */}
                <div className="rounded-xl bg-[#120C29]/90 border border-[#8B7BB8]/45 p-4 space-y-2.5">
                  <h4 className="font-black text-sm text-[#FFF1CF] flex items-center gap-1.5">
                    <GameIcon name="crystal" className="w-4 h-4 text-[#57B8FF]" />
                    <span>Gem Socketing &amp; 5-Tier Gem Upgrades</span>
                  </h4>
                  <div className="flex items-center justify-center gap-2 flex-wrap py-1.5">
                    {(["chipped-ruby", "flawed-ruby", "ruby", "flawless-ruby", "perfect-ruby"] as const).map((gid, i) => (
                      <div key={gid} className="flex items-center gap-2">
                        <div className="flex flex-col items-center gap-0.5">
                          <GuideSprite id={gid} size={34} />
                          <span className="text-[10px] text-[#CFC6EC] font-semibold">
                            {["Chipped", "Flawed", "Regular", "Flawless", "Perfect"][i]}
                          </span>
                        </div>
                        {i < 4 && <span className="text-[#FFC94D] font-black text-xs">→</span>}
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-[#D8CFF2] leading-relaxed">
                    Drag a gem onto any weapon or armor with a free socket to slot it in (grants direct host bonuses without taking bag space; click <b className="text-[#FFF1CF]">✕</b> on its chip to unsocket). Two identical gems—even while socketed—can fuse up all 5 tiers!
                  </p>
                </div>
              </>
            )}

            {tab === "combat" && (
              <>
                {/* Core Bars Visual */}
                <div className="rounded-xl bg-[#120C29]/90 border border-[#8B7BB8]/45 p-4 space-y-3">
                  <h4 className="font-black text-sm text-[#FFF1CF]">How Combat Resolves</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    <div className="rounded-lg bg-[#2E2452]/70 border border-[#FF5277]/45 p-2.5">
                      <div className="flex items-center justify-between font-black text-[#FF7EB6] mb-1">
                        <span>Health</span>
                        <span>0 = Defeat</span>
                      </div>
                      <div className="h-2 rounded-full bg-black/45 overflow-hidden mb-1.5">
                        <div className="h-full w-3/4 hp-bar" />
                      </div>
                      <p className="text-[11px] text-[#D8CFF2]">Block absorbs hits before HP; Poison and Fatigue bypass Block.</p>
                    </div>
                    <div className="rounded-lg bg-[#2E2452]/70 border border-[#4DE8D8]/45 p-2.5">
                      <div className="flex items-center justify-between font-black text-[#4DE8D8] mb-1">
                        <span>Stamina</span>
                        <span>Max 5 · +1/s</span>
                      </div>
                      <div className="h-2 rounded-full bg-black/45 overflow-hidden mb-1.5">
                        <div className="h-full w-4/5 stamina-bar" />
                      </div>
                      <p className="text-[11px] text-[#D8CFF2]">Weapons spend stamina to swing. Too many heavy weapons will fizzle!</p>
                    </div>
                    <div className="rounded-lg bg-[#2E2452]/70 border border-[#9B6BFF]/50 p-2.5">
                      <div className="flex items-center justify-between font-black text-[#C4A0FF] mb-1">
                        <span>Nightfall Fatigue</span>
                        <span>Starts at 17s</span>
                      </div>
                      <div className="h-2 rounded-full bg-black/45 overflow-hidden mb-1.5">
                        <div className="h-full w-2/3 progress-bar" />
                      </div>
                      <p className="text-[11px] text-[#D8CFF2]">The arena darkens at 17s and deals escalating direct damage every second.</p>
                    </div>
                  </div>
                </div>

                {/* Buffs & Debuffs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl bg-[#2E2452]/65 border border-[#58D68D]/45 p-3.5 space-y-1.5 text-xs">
                    <h4 className="font-black text-xs uppercase tracking-wider text-[#58D68D] mb-1">Key Buffs</h4>
                    <p><b className="text-[#FFC94D]">Empower:</b> Adds flat damage to every weapon hit.</p>
                    <p><b className="text-[#FF9A3C]">Heat:</b> Speeds up weapon cooldowns (+2% per stack).</p>
                    <p><b className="text-[#58D68D]">Regen:</b> Heals HP equal to stacks every 2s.</p>
                    <p><b className="text-[#6EC6FF]">Guard / Block:</b> Flat shield absorbing incoming hits.</p>
                    <p><b className="text-[#4DE8D8]">Mana:</b> Fuels arcane staves for burst damage.</p>
                    <p><b className="text-[#FF7EB6]">Vampirism &amp; Spikes:</b> Lifesteal on hit / reflect melee damage.</p>
                  </div>
                  <div className="rounded-xl bg-[#2E2452]/65 border border-[#C77DFF]/45 p-3.5 space-y-1.5 text-xs">
                    <h4 className="font-black text-xs uppercase tracking-wider text-[#C77DFF] mb-1">Key Debuffs</h4>
                    <p><b className="text-[#C77DFF]">Poison:</b> Deals stack damage every 2s, never decays, bypasses Block.</p>
                    <p><b className="text-[#7FD8FF]">Cold:</b> Slows enemy weapon cooldowns (-2% per stack).</p>
                    <p><b className="text-[#CFC6EC]">Blind:</b> Reduces enemy accuracy (-5% per stack; Luck counters it).</p>
                    <div className="pt-2 mt-2 border-t border-[#8B7BB8]/30">
                      <p className="font-black text-[11px] uppercase tracking-wider text-[#FFC94D] mb-1.5">Weapon Rarity Scaling</p>
                      <div className="flex flex-wrap gap-1 text-[10px] font-black">
                        <span className="px-1.5 py-0.5 rounded bg-[#120C29] border border-[#D9D2C3] text-[#D9D2C3]">Common</span>
                        <span className="px-1.5 py-0.5 rounded bg-[#120C29] border border-[#57B8FF] text-[#57B8FF]">Rare</span>
                        <span className="px-1.5 py-0.5 rounded bg-[#120C29] border border-[#A06BFF] text-[#C4A0FF]">Epic</span>
                        <span className="px-1.5 py-0.5 rounded bg-[#120C29] border border-[#FFC94D] text-[#FFC94D]">Legendary</span>
                        <span className="px-1.5 py-0.5 rounded bg-[#120C29] border border-[#FF7EB6] text-[#FF7EB6]">Godly</span>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {tab === "modes" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-[#2E2452]/70 border border-[#FFC94D]/55 p-3.5 space-y-1">
                  <h4 className="font-black text-sm text-[#FFC94D]">Start Adventure (Solo)</h4>
                  <p className="text-[#D8CFF2] leading-relaxed">
                    Climb through 85+ round-tiered monsters from Slimes to Dragons, with a <b>Demon Lord boss</b> every 10th round. Your stage builds also seed the Ghost Arena pool.
                  </p>
                </div>
                <div className="rounded-xl bg-[#2E2452]/70 border border-[#FF7EB6]/55 p-3.5 space-y-1">
                  <h4 className="font-black text-sm text-[#FF7EB6]">Ghost Arena (Async PvP)</h4>
                  <p className="text-[#D8CFF2] leading-relaxed">
                    Battle saved player backpacks matched to your exact round—no waiting for live matchmaking. Click <b>Save ghost</b> anytime to share your own build.
                  </p>
                </div>
                <div className="rounded-xl bg-[#2E2452]/70 border border-[#4DE8D8]/55 p-3.5 space-y-1">
                  <h4 className="font-black text-sm text-[#4DE8D8]">Arena Brawl (2–4 Players)</h4>
                  <p className="text-[#D8CFF2] leading-relaxed">
                    Last player standing! Start with 100 pool, fight monsters and PvP every 5th round, win Magic Chests on monster victories, and climb the ranked Elo leaderboard.
                  </p>
                </div>
                <div className="rounded-xl bg-[#2E2452]/70 border border-[#9B6BFF]/55 p-3.5 space-y-1">
                  <h4 className="font-black text-sm text-[#C4A0FF]">Live 1v1 (Real-Time Duel)</h4>
                  <p className="text-[#D8CFF2] leading-relaxed">
                    15 synchronized rounds against a friend by room code (PvP on rounds 4, 8, 12; Demon Lord boss race on round 15) with host-selected prep timers (20s / 40s / 1m).
                  </p>
                </div>
                <div className="sm:col-span-2 rounded-xl bg-[#120C29]/85 border border-[#8B7BB8]/45 p-3.5 flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <h4 className="font-black text-sm text-[#FFF1CF]">Deck Builder &amp; Ranked Leaderboard</h4>
                    <p className="text-[#CFC6EC] leading-relaxed">
                      Save up to 3 target blueprints in <b>Deck Builder</b> to highlight pieces in the shop. Log in to sync decks across devices and track your Elo rating on the global <b>Leaderboard</b>.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Sticky Footer with Step Navigation */}
          <footer className="shrink-0 px-5 py-3 border-t border-[#8B7BB8]/35 bg-[#150E2E]/95 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => prevTab && setTab(prevTab.id)}
              disabled={!prevTab}
              className="px-3.5 py-1.5 rounded-xl bg-[#2E2452] border border-[#8B7BB8]/70 hover:bg-[#3D3170] text-xs font-bold text-[#FFF1CF] transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            >
              ← {prevTab ? prevTab.label : "Start"}
            </button>
            <span className="text-[11px] font-bold text-[#9A8FB5] tabular-nums">
              Page {tabIndex + 1} of {TABS.length}
            </span>
            {nextTab ? (
              <button
                type="button"
                onClick={() => setTab(nextTab.id)}
                className="px-3.5 py-1.5 rounded-xl btn-primary text-xs font-black cursor-pointer"
              >
                Next: {nextTab.label} →
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 rounded-xl btn-primary text-xs font-black cursor-pointer"
              >
                Got it, let&apos;s play!
              </button>
            )}
          </footer>
        </div>
      </div>
    </>
  );
}
