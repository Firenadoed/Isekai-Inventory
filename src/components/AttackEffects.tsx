import { Fragment, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { presetForEvent, BLOCKED_EFFECT, trailColorForElement, travelMsForSpeed } from "../game/effects.ts";
import type { Clip } from "../game/effects.ts";
import type { AttackEvent } from "../game/battle.ts";
import TrailRenderer from "./TrailRenderer.tsx";

// DOM/CSS sprite-strip attack overlay for the battle stage.
// Reuses the stage-relative source/target coordinates computed by App.tsx
// (attackSource/attackTarget) and the existing .attack-projectile flight
// keyframes. Sheets are single-row strips played with CSS steps()
// background-position animation (see .fx-sprite in index.css). The dashed
// SVG trail (.attack-trail) is now only the fallback: when TrailRenderer
// (Three.js particle trail) reports active it replaces the per-attack line;
// WebGL failure, pause, and reduced-motion keep the old paths untouched.

function stripStyle(clip: Clip, displayScale: number, { loop = false, flip = false, fade = false }: { loop?: boolean; flip?: boolean; fade?: boolean } = {}): CSSProperties {
  const scale = displayScale;
  const w = Math.max(16, Math.round(clip.frameW * scale));
  const h = Math.max(16, Math.round(clip.frameH * scale));
  return {
    width: w + "px", height: h + "px",
    backgroundImage: `url(${clip.sheet})`,
    backgroundSize: `${w * clip.frames}px ${h}px`,
    ["--fx-totalw"]: `${w * clip.frames}px`,
    animationDuration: `${clip.durationMs}ms`,
    animationIterationCount: loop ? "infinite" : "1",
    animationTimingFunction: `steps(${clip.frames})`,
    filter: clip.filter || undefined,
    transform: flip ? "scaleX(-1)" : undefined,
    opacity: fade ? 0.45 : undefined,
  } as CSSProperties;
}

export interface AttackEffectsProps {
  attacks: AttackEvent[];
  now: number;
  speed?: number;
  paused?: boolean;
  reducedMotion?: boolean;
  sourceFor: (ev: AttackEvent) => { x: number; y: number };
  targetFor: (ev: AttackEvent) => { x: number; y: number };
  weaponIcon?: (ev: AttackEvent) => ReactNode;
}

export default function AttackEffects({ attacks, now, speed = 1, paused = false, reducedMotion, sourceFor, targetFor, weaponIcon }: AttackEffectsProps) {
  const [trailActive, setTrailActive] = useState(false);
  if (paused) return null; // freeze/clear while paused
  const rm = reducedMotion ?? (typeof window !== "undefined" && typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const spd = Math.max(1, speed || 1);
  const travelMs = travelMsForSpeed(spd);
  const lifeMs = travelMs + Math.max(360, Math.round(920 / spd));

  return (
    <>
      {!rm && (
        <TrailRenderer
          attacks={attacks}
          now={now}
          speed={spd}
          paused={paused}
          sourceFor={sourceFor}
          targetFor={targetFor}
          onActiveChange={setTrailActive}
        />
      )}
      {(attacks || []).map((ev) => {
        const age = now - ev.createdAt;
        if (age > lifeMs) return null;
        const src = sourceFor(ev);
        const dst = targetFor(ev);
        const preset = presetForEvent(ev);
        const flip = ev.side === "enemy"; // enemy attacks travel right-to-left
        const trail = rm ? "#4DE8D8" : trailColorForElement(preset.element);

        // Reduced motion: fall back to the pre-effect text impacts only.
        if (rm) {
          return (
            <Fragment key={ev.id}>
              <span className="attack-projectile" title={ev.label}
                style={{ left: src.x + "%", top: src.y + "%", "--tx": dst.x + "%", "--ty": dst.y + "%", animationDuration: `${travelMs}ms` } as CSSProperties}>
                {weaponIcon ? weaponIcon(ev) : ev.label}
              </span>
              {age > travelMs && (
                <span className="impact-slash" style={{ left: dst.x + "%", top: dst.y + "%" }}>
                  <span className="block text-2xl sm:text-3xl font-black text-[#FFF1CF] drop-shadow">
                    {ev.miss ? "MISS" : ev.blocked ? "BLOCKED" : ev.crit ? "CRIT!" : "HIT"}
                  </span>
                </span>
              )}
            </Fragment>
          );
        }

        const isProjectile = preset.mode === "projectile" && !!preset.sheet;
        const impactClip = ev.crit ? preset.crit : ev.blocked ? BLOCKED_EFFECT
          : preset.mode === "impact" ? preset : preset.impact;
        const impactW = ev.crit && preset.crit ? 2.2 : 1.9;

        return (
          <Fragment key={ev.id}>
            {!trailActive && age <= travelMs + 120 && (
              <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 35 }} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <line x1={src.x} y1={src.y} x2={dst.x} y2={dst.y} stroke={trail} strokeWidth="2" vectorEffect="non-scaling-stroke" className="attack-trail" />
              </svg>
            )}
            {age <= travelMs + 40 && (
              <span className="attack-projectile" title={ev.label}
                style={{ left: src.x + "%", top: src.y + "%", "--tx": dst.x + "%", "--ty": dst.y + "%", animationDuration: `${travelMs}ms` } as CSSProperties}>
                {isProjectile
                  ? <span className="fx-sprite" style={stripStyle(preset, 1.5, { loop: true, flip })} aria-hidden="true" />
                  : (weaponIcon ? weaponIcon(ev) : ev.label)}
              </span>
            )}
            {age > travelMs && impactClip?.sheet && (
              <span className="attack-fx-impact" style={{ left: dst.x + "%", top: dst.y + "%" }}>
                <span className="fx-sprite fx-sprite-once"
                  style={{ ...stripStyle(impactClip, impactW, { flip: flip && preset.kind !== "lightning", fade: !!ev.miss }), animationDuration: `${Math.max(160, Math.round(impactClip.durationMs / spd))}ms` }}
                  aria-hidden="true" />
                <span className="block text-sm sm:text-base font-black drop-shadow-[0_2px_0_#241B35]"
                  style={{ color: ev.crit ? "#FFC94D" : ev.blocked ? "#6EC6FF" : ev.miss ? "#FFF1CF" : "#FFC94D" }}>
                  {ev.miss ? "MISS" : ev.blocked ? "BLOCKED" : ev.crit ? "CRIT!" : "HIT"}
                </span>
              </span>
            )}
          </Fragment>
        );
      })}
    </>
  );
}
