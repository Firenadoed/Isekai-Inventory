// Deterministic RNG for live 1v1 battles.
// mulberry32: tiny 32-bit seeded PRNG. Same seed -> same sequence of [0,1)
// floats on every client, so a seeded battle replays identically (same hp
// trace) on both machines when builds and engine match.

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function rng(): number {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Stable string -> uint32 seed (FNV-1a), for seeds derived from match codes,
// rounds, player ids, etc. Different labels must never collide by accident in
// practice; callers concatenate with separators.
export function seedFromString(str: string): number {
  let h = 0x811c9dc5;
  const s = String(str ?? "");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function seededRng(seed: number): () => number {
  return mulberry32(seed);
}
