import { useId, useRef } from "react";
import type { Profile } from "../game/auth.ts";
import type { SoundVolumes } from "../game/sounds.ts";
import { playSfx } from "../game/sounds.ts";
import { useDialogFocus } from "../lib/hooks/useDialogFocus.ts";

// Settings menu (ESC on the main menu, or the top-right gear button).
// Presentational: App owns volume/mute/account state and persistence.
export interface SettingsPanelProps {
  volumes: SoundVolumes;
  muted: boolean;
  profile: Profile | null;
  email: string | null;
  onVolume: (key: "master" | "ui" | "battle" | "music", value: number) => void;
  onToggleMute: () => void;
  onLogin: () => void;
  onLogout: () => void;
  onClose: () => void;
}

function SliderRow({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const inputId = useId();
  const pct = Math.round(value * 100);
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <label htmlFor={inputId} className="text-sm font-bold text-[#FFF1CF]">{label}</label>
        <span className="text-xs font-black text-[#FFC94D] w-10 text-right tabular-nums">{pct}%</span>
      </div>
      <input
        id={inputId}
        type="range"
        min={0}
        max={100}
        step={1}
        value={pct}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        className="w-full accent-[#FFC94D] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD97D]"
      />
    </div>
  );
}

export function SettingsPanel({ volumes, muted, profile, email, onVolume, onToggleMute, onLogin, onLogout, onClose }: SettingsPanelProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const muteLabelId = useId();
  useDialogFocus(dialogRef, onClose);
  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/65" onClick={onClose} aria-hidden="true" />
      <div ref={dialogRef} tabIndex={-1} className="panel relative pointer-events-auto w-full max-w-sm p-5" role="dialog" aria-modal="true" aria-label="Settings">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h3 className="font-black text-xl text-[#FFF1CF]">Settings</h3>
          <button type="button" onClick={onClose} className="px-3 py-1.5 rounded-lg bg-[#3D3170] border border-[#8B7BB8] hover:bg-[#9B6BFF] font-bold text-sm">Close</button>
        </div>

        <div className="space-y-4">
          <SliderRow label="Master volume" value={volumes.master} onChange={(v) => { onVolume("master", v); }} />
          <SliderRow label="UI sounds" value={volumes.ui} onChange={(v) => onVolume("ui", v)} />
          <SliderRow label="Battle sounds" value={volumes.battle} onChange={(v) => onVolume("battle", v)} />
          <SliderRow label="Background music" value={volumes.music} onChange={(v) => onVolume("music", v)} />
          <div className="flex items-center justify-between">
            <span id={muteLabelId} className="text-sm font-bold text-[#FFF1CF]">Mute all sound</span>
            <button
              type="button"
              role="switch"
              aria-checked={muted}
              aria-labelledby={muteLabelId}
              onClick={() => { onToggleMute(); }}
              className={`w-12 h-7 rounded-full border-2 transition-colors relative focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD97D] ${muted ? "bg-[#FF5277] border-[#FF8FA3]" : "bg-black/40 border-[#8B7BB8]"}`}
            >
              <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-[#FFF1CF] transition-all ${muted ? "left-[22px]" : "left-0.5"}`} aria-hidden="true" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => playSfx("confirm")}
            className="w-full px-3 py-2 rounded-lg bg-[#3D3170] border border-[#8B7BB8] hover:bg-[#9B6BFF] text-sm font-bold"
          >
            Test sound
          </button>

          <div className="border-t-2 border-[#8B7BB8]/40 pt-4">
            <p className="text-xs font-black tracking-wide text-[#FFC94D] mb-2">ACCOUNT</p>
            {profile ? (
              <div className="space-y-2.5">
                <p className="text-sm text-[#CFC6EC]">
                  Signed in as <b className="text-[#FFF1CF]">{profile.display_name}</b>
                  {email ? <span className="block text-xs mt-0.5">({email})</span> : null}
                </p>
                <p className="text-sm text-[#CFC6EC]">Rating <b className="text-[#FFC94D]">{profile.rating}</b> · {profile.wins}W / {profile.losses}L</p>
                <button
                  type="button"
                  onClick={() => { onLogout(); onClose(); }}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#3D3170] border border-[#FF8FA3] text-[#FF8FA3] hover:bg-[#FF5277] hover:text-white font-black"
                >
                  Log out
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <p className="text-xs text-[#CFC6EC]">Not signed in. Login is required for ranked Live 1v1 / Arena rooms and the leaderboard.</p>
                <button type="button" onClick={() => { onClose(); onLogin(); }} className="w-full px-4 py-2.5 rounded-xl btn-primary font-black">
                  Log in / Sign up
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
