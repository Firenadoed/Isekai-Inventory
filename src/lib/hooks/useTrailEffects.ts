// TrailRenderer engine hooks: the Three.js mount/teardown and the wake/stop
// sync are genuine external-system subscriptions, so useEffect lives here
// (approved primitive location — see eslint.config.js).
import { useEffect } from "react";
import type { RefObject } from "react";
import { presetForEvent, trailColorForElement, travelMsForSpeed } from "../../game/effects.ts";
import type { EffectPreset } from "../../game/effects.ts";
import type { AttackEvent } from "../../game/battle.ts";

export interface TrailRendererProps {
  attacks: AttackEvent[];
  now: number;
  speed?: number;
  paused?: boolean;
  sourceFor?: (ev: AttackEvent) => { x: number; y: number };
  targetFor?: (ev: AttackEvent) => { x: number; y: number };
  onActiveChange?: (active: boolean) => void;
}
export interface LiveHandle {
  ready: boolean;
  kick: () => void;
  stop: () => void;
  clearParticles: () => void;
}
type ThreeModule = typeof import("three");
type Pct = { x: number; y: number };

const CAP = 1500;
const BLOCKED_COLOR = "#9CC3E5"; // blue-grey for blocked hits
const MISS_COLOR = "#A8A29E"; // faint grey wisp for misses

function hexToRgb(hex: string): number[] {
  const n = parseInt(String(hex).slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function mixRgb(a: readonly number[], b: readonly number[], t: number): number[] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

// Soft round sprite generated procedurally on a canvas (no external texture).
function makeSoftSpriteTexture(THREE: ThreeModule): InstanceType<ThreeModule["CanvasTexture"]> {
  const size = 64;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.35, "rgba(255,255,255,0.65)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

const VERT = `
attribute float aSize;
attribute float aAlpha;
attribute vec3 aColor;
uniform float uPixelRatio;
varying float vAlpha;
varying vec3 vColor;
void main() {
  vAlpha = aAlpha;
  vColor = aColor;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * uPixelRatio;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = `
uniform sampler2D uMap;
varying float vAlpha;
varying vec3 vColor;
void main() {
  float a = texture2D(uMap, gl_PointCoord).a * vAlpha;
  if (a < 0.003) discard;
  gl_FragColor = vec4(vColor, a);
}`;

/** Wake the render loop whenever new attacks arrive; stop + clear when paused. */
export function useTrailWake(
  liveRef: RefObject<LiveHandle | null>,
  paused: boolean,
  attacks: AttackEvent[],
  now: number,
  speed: number,
): void {
  useEffect(() => {
    const live = liveRef.current;
    if (!live || !live.ready) return;
    if (paused) {
      live.clearParticles();
      live.stop();
      return;
    }
    live.kick();
  }, [attacks, now, speed, paused, liveRef]);
}

export function useTrailMount(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  liveRef: RefObject<LiveHandle | null>,
  propsRef: RefObject<TrailRendererProps>,
  paused: boolean,
): void {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || paused) return undefined;
    let cancelled = false;
    let THREE: ThreeModule | null = null;
    let renderer: InstanceType<ThreeModule["WebGLRenderer"]> | null = null;
    let geometry: InstanceType<ThreeModule["BufferGeometry"]> | null = null;
    let material: InstanceType<ThreeModule["ShaderMaterial"]> | null = null;
    let texture: InstanceType<ThreeModule["CanvasTexture"]> | null = null;
    let scene: InstanceType<ThreeModule["Scene"]> | null = null;
    let camera: InstanceType<ThreeModule["OrthographicCamera"]> | null = null;
    let points: InstanceType<ThreeModule["Points"]> | null = null;
    let rafId: number | null = null;
    let running = false;
    let lastTs = 0;
    let viewW = 0;
    let viewH = 0;

    const positions = new Float32Array(CAP * 3);
    const colors = new Float32Array(CAP * 3);
    const sizes = new Float32Array(CAP);
    const alphas = new Float32Array(CAP);
    const particles = Array.from({ length: CAP }, () => ({
      alive: false, x: 0, y: 0, vx: 0, vy: 0, age: 0, life: 1, size: 0, alpha: 0, r: 0, g: 0, b: 0,
    }));
    let cursor = 0;
    const spawnState = new Map<number, { src: Pct | null; dst: Pct | null; burst: boolean; acc: number }>(); // attack id -> { src, dst, burst, acc }

    function spawn(x: number, y: number, vx: number, vy: number, life: number, size: number, rgb: readonly number[], alpha: number): void {
      const p = particles[cursor];
      cursor = (cursor + 1) % CAP;
      p.alive = true;
      p.x = x; p.y = y; p.vx = vx; p.vy = vy;
      p.age = 0; p.life = Math.max(30, life); p.size = size; p.alpha = alpha;
      p.r = rgb[0]; p.g = rgb[1]; p.b = rgb[2];
    }

    function clearParticles() {
      for (const p of particles) { p.alive = false; p.alpha = 0; p.size = 0; }
      alphas.fill(0);
      sizes.fill(0);
      if (geometry) {
        geometry.attributes.aAlpha.needsUpdate = true;
        geometry.attributes.aSize.needsUpdate = true;
      }
    }

    function pctToPx(pct: Pct): Pct {
      return { x: (pct.x / 100) * viewW, y: (pct.y / 100) * viewH };
    }

    function eventRgb(ev: AttackEvent, preset: EffectPreset): number[] {
      if (ev.blocked) return hexToRgb(BLOCKED_COLOR);
      const base = hexToRgb(trailColorForElement(preset.trailColor ? preset.element : ev.effectElement));
      if (ev.miss) return mixRgb(base, hexToRgb(MISS_COLOR), 0.75);
      if (ev.crit) return mixRgb(base, [1, 1, 1], 0.35);
      return base;
    }

    function spawnTrail(ev: AttackEvent, preset: EffectPreset, srcPct: Pct, dstPct: Pct, headPct: Pct, count: number, spd: number): void {
      const src = pctToPx(srcPct);
      const dst = pctToPx(dstPct);
      const head = pctToPx(headPct);
      let dx = dst.x - src.x;
      let dy = dst.y - src.y;
      const len = Math.hypot(dx, dy) || 1;
      dx /= len; dy /= len;
      const perpX = -dy;
      const perpY = dx;
      const rgb = eventRgb(ev, preset);
      const critBoost = ev.crit ? 1.4 : 1;
      const alphaBoost = ev.miss ? 0.4 : ev.blocked ? 0.7 : 1;
      for (let i = 0; i < count; i++) {
        const jitter = (Math.random() + Math.random() - 1) * 10; // perpendicular spread
        const along = (Math.random() + Math.random() - 1) * 5;
        const back = 12 + Math.random() * 36;
        const side = (Math.random() - 0.5) * 34;
        spawn(
          head.x + perpX * jitter + dx * along,
          head.y + perpY * jitter + dy * along,
          -dx * back + perpX * side + (Math.random() - 0.5) * 14,
          -dy * back + perpY * side + (Math.random() - 0.5) * 14,
          (300 + Math.random() * 200) / spd,
          (5 + Math.random() * 6) * critBoost,
          rgb,
          (0.45 + Math.random() * 0.45) * alphaBoost,
        );
      }
    }

    function spawnBurst(ev: AttackEvent, preset: EffectPreset, dstPct: Pct, spd: number): void {
      const c = pctToPx(dstPct);
      const rgb = eventRgb(ev, preset);
      const count = ev.miss ? 12 : ev.blocked ? 20 : ev.crit ? 48 : 26;
      const speedBoost = ev.crit ? 1.5 : 1;
      const sizeBoost = ev.crit ? 1.7 : ev.miss ? 0.7 : 1;
      const alphaBoost = ev.miss ? 0.35 : 1;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const vel = (26 + Math.random() * 135) * speedBoost;
        spawn(
          c.x, c.y,
          Math.cos(ang) * vel,
          Math.sin(ang) * vel,
          (320 + Math.random() * 180) / spd,
          (7 + Math.random() * 9) * sizeBoost,
          rgb,
          (0.55 + Math.random() * 0.45) * alphaBoost,
        );
      }
    }

    function frame(): void {
      rafId = null;
      if (cancelled || !geometry || !renderer || !scene || !camera) return;
      const props = propsRef.current;
      if (props.paused) { running = false; return; }
      // Attack createdAt values are Date.now() epoch ms; rAF timestamps are
      // not, so age/dt here are computed from Date.now() to match.
      const ts = Date.now();
      const dtMs = Math.min(50, Math.max(0, ts - lastTs || 16));
      lastTs = ts;
      const dtSec = dtMs / 1000;
      const spd = Math.max(1, props.speed || 1);
      const travelMs = travelMsForSpeed(spd);
      const list = props.attacks || [];
      const liveIds = new Set<number>();
      let spawnWork = false;

      for (const ev of list) {
        liveIds.add(ev.id);
        const age = ts - ev.createdAt;
        if (age < 0) continue;
        let st = spawnState.get(ev.id);
        if (!st) {
          st = { src: null, dst: null, burst: false, acc: 0 };
          spawnState.set(ev.id, st);
        }
        if (!st.src && props.sourceFor && props.targetFor) {
          try { st.src = props.sourceFor(ev); st.dst = props.targetFor(ev); } catch { st.src = null; }
        }
        if (!st.src || !st.dst) continue;
        if (age <= travelMs) {
          spawnWork = true;
          const t = age / travelMs;
          const head = { x: st.src.x + (st.dst.x - st.src.x) * t, y: st.src.y + (st.dst.y - st.src.y) * t };
          st.acc += dtMs * 0.11 * spd;
          const n = Math.floor(st.acc);
          st.acc -= n;
          if (n > 0) spawnTrail(ev, presetForEvent(ev), st.src, st.dst, head, n, spd);
        } else if (!st.burst) {
          st.burst = true;
          spawnBurst(ev, presetForEvent(ev), st.dst, spd);
        }
      }
      for (const id of spawnState.keys()) {
        if (!liveIds.has(id)) spawnState.delete(id);
      }

      let aliveCount = 0;
      const drag = Math.max(0, 1 - 1.7 * dtSec);
      for (let i = 0; i < CAP; i++) {
        const p = particles[i];
        if (!p.alive) { alphas[i] = 0; sizes[i] = 0; continue; }
        p.age += dtMs;
        if (p.age >= p.life) { p.alive = false; alphas[i] = 0; sizes[i] = 0; continue; }
        aliveCount++;
        p.x += p.vx * dtSec;
        p.y += p.vy * dtSec;
        p.vx *= drag;
        p.vy = p.vy * drag + 16 * dtSec; // gentle downward drift
        const remain = 1 - p.age / p.life;
        positions[i * 3] = p.x - viewW / 2;
        positions[i * 3 + 1] = -(p.y - viewH / 2);
        positions[i * 3 + 2] = 0;
        colors[i * 3] = p.r; colors[i * 3 + 1] = p.g; colors[i * 3 + 2] = p.b;
        sizes[i] = p.size * (0.35 + 0.65 * remain);
        alphas[i] = p.alpha * remain;
      }
      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.aColor.needsUpdate = true;
      geometry.attributes.aSize.needsUpdate = true;
      geometry.attributes.aAlpha.needsUpdate = true;
      renderer.render(scene, camera);

      if (spawnWork || aliveCount > 0) {
        rafId = requestAnimationFrame(frame);
      } else {
        running = false;
      }
    }

    function kick(): void {
      if (cancelled || running || !renderer) return;
      const props = propsRef.current;
      if (props.paused) return;
      running = true;
      lastTs = 0;
      rafId = requestAnimationFrame(frame);
    }

    function stop(): void {
      running = false;
      if (rafId != null) cancelAnimationFrame(rafId);
      rafId = null;
    }

    function resize(): void {
      if (!canvas || !renderer || !material || !camera) return;
      const parent = canvas.parentElement;
      const w = Math.max(1, Math.round(parent?.clientWidth || canvas.clientWidth || 1));
      const h = Math.max(1, Math.round(parent?.clientHeight || canvas.clientHeight || 1));
      viewW = w;
      viewH = h;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      material.uniforms.uPixelRatio.value = dpr;
      camera.left = -w / 2;
      camera.right = w / 2;
      camera.top = h / 2;
      camera.bottom = -h / 2;
      camera.near = -1000;
      camera.far = 1000;
      camera.position.set(0, 0, 10);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
    }

    let resizeObserver: ResizeObserver | null = null;
    let windowResize: (() => void) | null = null;

    (async () => {
      try {
        THREE = await import("three");
        if (cancelled) return;
        renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "high-performance" });
      } catch {
        if (!cancelled) propsRef.current.onActiveChange?.(false);
        return;
      }
      if (cancelled) return;
      try {
        renderer.setClearColor(0x000000, 0);
        scene = new THREE.Scene();
        camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -1000, 1000);
        texture = makeSoftSpriteTexture(THREE);
        geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
        geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
        geometry.setAttribute("aAlpha", new THREE.BufferAttribute(alphas, 1));
        material = new THREE.ShaderMaterial({
          uniforms: { uMap: { value: texture }, uPixelRatio: { value: 1 } },
          vertexShader: VERT,
          fragmentShader: FRAG,
          transparent: true,
          depthWrite: false,
          depthTest: false,
          blending: THREE.AdditiveBlending,
        });
        points = new THREE.Points(geometry, material);
        points.frustumCulled = false;
        scene.add(points);
        resize();

        const parent = canvas.parentElement;
        if (parent && typeof ResizeObserver !== "undefined") {
          resizeObserver = new ResizeObserver(() => resize());
          resizeObserver.observe(parent);
        } else {
          windowResize = () => resize();
          window.addEventListener("resize", windowResize);
        }

        liveRef.current = { ready: true, kick, stop, clearParticles };
        propsRef.current.onActiveChange?.(true);
        kick();
      } catch {
        if (!cancelled) propsRef.current.onActiveChange?.(false);
        try { renderer?.dispose(); } catch { /* ignore */ }
        renderer = null;
      }
    })();

    return () => {
      cancelled = true;
      stop();
      if (resizeObserver) resizeObserver.disconnect();
      if (windowResize) window.removeEventListener("resize", windowResize);
      if (points && scene) scene.remove(points);
      geometry?.dispose();
      material?.dispose();
      texture?.dispose();
      renderer?.dispose();
      try { renderer?.forceContextLoss(); } catch { /* ignore */ }
      if (liveRef.current) liveRef.current = null;
      propsRef.current.onActiveChange?.(false);
    };
    // Mount once; later prop changes flow through propsRef + the wake effect.
  }, []);
}
