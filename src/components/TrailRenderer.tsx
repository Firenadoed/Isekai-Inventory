import { useRef } from "react";
import { useTrailMount, useTrailWake } from "../lib/hooks/useTrailEffects.ts";
import type { LiveHandle, TrailRendererProps } from "../lib/hooks/useTrailEffects.ts";

export type { TrailRendererProps } from "../lib/hooks/useTrailEffects.ts";

// Three.js particle trail layer for the battle stage. One pooled WebGL points
// cloud (additive blending, procedural soft-round sprite) spawns particles at
// each projectile head and bursts on impact. `three` is imported lazily on
// mount so it only loads with the battle screen; until it reports active (or
// if WebGL/import fails) AttackEffects keeps drawing the SVG dashed fallback.
// Idle cost is ~zero: the rAF loop runs only while an attack is in flight or
// particles are alive, and everything is disposed on unmount.
// Engine lifecycle lives in useTrailEffects (approved useEffect primitive).
export default function TrailRenderer({ attacks, now, speed = 1, paused = false, sourceFor, targetFor, onActiveChange }: TrailRendererProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const liveRef = useRef<LiveHandle | null>(null);
  const propsRef = useRef<TrailRendererProps>({ attacks: [], now: 0 });
  propsRef.current = { attacks, now, speed, paused, sourceFor, targetFor, onActiveChange };

  useTrailWake(liveRef, paused, attacks, now, speed);
  useTrailMount(canvasRef, liveRef, propsRef, paused);

  if (paused) return null;
  return <canvas ref={canvasRef} className="trail-canvas" aria-hidden="true" />;
}
