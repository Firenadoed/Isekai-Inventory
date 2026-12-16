// Live 1v1 transports (see LIVE_1V1_PLAN.md Step B).
// - SupabaseTransport: Realtime broadcast+presence on channel live-room-<CODE>
//   (lazy dynamic import; only when VITE_SUPABASE_* env is configured).
// - BroadcastChannelTransport: same-browser tabs/windows, no server needed —
//   the fallback that makes live rooms work locally out of the box.
// Both deliver the same plain-object protocol messages as liveMatch.ts.
import { supabaseConfigured, SUPABASE_URL, SUPABASE_ANON_KEY } from "./ghosts.ts";

export interface LiveTransport {
  kind: "supabase" | "broadcast";
  send(msg: any): void;
  onMessage(cb: (msg: any) => void): void;
  onPeerLeave(cb: (playerId: string) => void): void;
  close(): void;
}

class BroadcastTransport implements LiveTransport {
  kind = "broadcast" as const;
  private bc: BroadcastChannel | null;
  private msgCb: ((msg: any) => void) | null = null;
  private leaveCb: ((playerId: string) => void) | null = null;
  private closed = false;
  private onPageHide: () => void;

  constructor(code: string, private playerId: string) {
    this.bc = "BroadcastChannel" in globalThis ? new BroadcastChannel(`isekai-live-${code}`) : null;
    if (this.bc) {
      this.bc.onmessage = (e: MessageEvent) => {
        const d = e.data;
        if (!d || d.from === this.playerId) return;
        if (d.msg?.type === "leave") this.leaveCb?.(d.from);
        else this.msgCb?.(d.msg);
      };
    }
    this.onPageHide = (): void => {
      try { this.bc?.postMessage({ from: this.playerId, msg: { type: "leave", from: this.playerId } }); } catch { /* ignore */ }
    };
    if (typeof window !== "undefined") window.addEventListener("pagehide", this.onPageHide);
  }
  send(msg: any): void {
    if (this.closed) return;
    try { this.bc?.postMessage({ from: this.playerId, msg }); } catch { /* channel closed */ }
  }
  onMessage(cb: (msg: any) => void): void { this.msgCb = cb; }
  onPeerLeave(cb: (playerId: string) => void): void { this.leaveCb = cb; }
  close(): void {
    this.closed = true;
    if (typeof window !== "undefined") window.removeEventListener("pagehide", this.onPageHide);
    try { this.bc?.close(); } catch { /* ignore */ }
    this.bc = null;
  }
}

async function createSupabaseTransport(code: string, playerId: string): Promise<LiveTransport> {
  const { createClient } = await import("@supabase/supabase-js");
  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const channel = client.channel(`live-room-${code}`, { config: { presence: { key: playerId } } });
  let msgCb: ((msg: any) => void) | null = null;
  let leaveCb: ((playerId: string) => void) | null = null;
  let closed = false;
  channel.on("broadcast", { event: "msg" }, ({ payload }: { payload: any }) => {
    if (closed || !payload || payload.from === playerId) return;
    if (payload.msg?.type === "leave") leaveCb?.(payload.from);
    else msgCb?.(payload.msg);
  });
  const knownPeerIds = new Set<string>();
  channel.on("presence", { event: "sync" }, () => {
    const keys = new Set(Object.keys(channel.presenceState()).filter((k) => k !== playerId));
    for (const id of [...knownPeerIds]) {
      if (!keys.has(id) && !closed) leaveCb?.(id);
    }
    knownPeerIds.clear();
    keys.forEach((k) => knownPeerIds.add(k));
  });
  channel.subscribe(async (status: string) => {
    if (status === "SUBSCRIBED") {
      try { await channel.track({ playerId }); } catch { /* presence is best-effort */ }
    }
  });
  return {
    kind: "supabase",
    send(msg: any): void {
      if (closed) return;
      void channel.send({ type: "broadcast", event: "msg", payload: { from: playerId, msg } });
    },
    onMessage(cb: (msg: any) => void): void { msgCb = cb; },
    onPeerLeave(cb: (playerId: string) => void): void { leaveCb = cb; },
    close(): void {
      closed = true;
      void channel.unsubscribe();
      void client.removeChannel(channel);
    },
  };
}

/** Prefer Supabase Realtime when configured; fall back to same-browser BroadcastChannel tabs. */
export async function createLiveTransport(code: string, playerId: string): Promise<LiveTransport> {
  if (supabaseConfigured) {
    try {
      return await createSupabaseTransport(code, playerId);
    } catch (err) {
      console.warn("Supabase live transport unavailable, falling back to BroadcastChannel:", err);
    }
  }
  return new BroadcastTransport(code, playerId);
}
