// Ranked tiers mapped from Sekai Power (MMR rating).
// Pure data + helpers (no React, no DOM).

export type RankId = "bronze" | "silver" | "gold" | "platinum" | "diamond" | "master" | "grandmaster";

export interface RankTier {
  id: RankId;
  name: string;
  minRating: number;
  nextRating: number | null;
  color: string;
  accent: string;
  stroke: string;
}

export const RANK_TIERS: RankTier[] = [
  { id: "bronze",      name: "Bronze",      minRating: 0,    nextRating: 950,  color: "#D99252", accent: "#F2BC85", stroke: "#6E3F16" },
  { id: "silver",      name: "Silver",      minRating: 950,  nextRating: 1100, color: "#CBD5E1", accent: "#F1F5F9", stroke: "#475569" },
  { id: "gold",        name: "Gold",        minRating: 1100, nextRating: 1250, color: "#FFC94D", accent: "#FFF1B8", stroke: "#8C5E10" },
  { id: "platinum",    name: "Platinum",    minRating: 1250, nextRating: 1400, color: "#4DE8D8", accent: "#B8FFF6", stroke: "#0F6B66" },
  { id: "diamond",     name: "Diamond",     minRating: 1400, nextRating: 1600, color: "#57B8FF", accent: "#C4E8FF", stroke: "#175599" },
  { id: "master",      name: "Master",      minRating: 1600, nextRating: 1800, color: "#C4A0FF", accent: "#EFE0FF", stroke: "#5B2CA0" },
  { id: "grandmaster", name: "Grandmaster", minRating: 1800, nextRating: null, color: "#FF7EB6", accent: "#FFE39A", stroke: "#8C1F4E" },
];

export function rankForRating(rating: number): RankTier {
  const r = Number.isFinite(rating) ? Math.floor(rating) : 1000;
  let current = RANK_TIERS[0];
  for (const tier of RANK_TIERS) {
    if (r >= tier.minRating) current = tier;
  }
  return current;
}

/** Progress percentage (0-100) toward the next rank tier. */
export function rankProgressPct(rating: number): number {
  const tier = rankForRating(rating);
  if (tier.nextRating == null) return 100;
  const span = Math.max(1, tier.nextRating - tier.minRating);
  const clamped = Math.max(0, Math.min(span, rating - tier.minRating));
  return Math.round((clamped / span) * 100);
}
