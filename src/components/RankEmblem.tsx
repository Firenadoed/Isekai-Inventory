import type { RankTier } from "../game/ranks.ts";

// Original free-use (in-repo CC0) vector rank emblems for each MMR tier.
export function RankEmblem({ tier, size = 20, className = "" }: { tier: RankTier; size?: number; className?: string }) {
  const { id, color, accent, stroke, name } = tier;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`shrink-0 inline-block ${className}`}
      aria-label={`${name} rank emblem`}
      role="img"
    >
      {id === "bronze" && (
        <>
          <path d="M12 2.5L19 5.5v5.5c0 4.5-3 8.2-7 10.2-4-2-7-5.7-7-10.2V5.5L12 2.5Z" fill={color} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M8.5 11.5L12 14.5l3.5-3" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {id === "silver" && (
        <>
          <path d="M12 2.5L19.5 5.5v5.8c0 4.6-3.2 8.2-7.5 10.2-4.3-2-7.5-5.6-7.5-10.2V5.5L12 2.5Z" fill={color} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M8 9.5L12 12.8l4-3.3M8.5 13.5L12 16.5l3.5-3" stroke={accent} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {id === "gold" && (
        <>
          <path d="M12 2L20 5.5v5.8c0 4.8-3.4 8.5-8 10.7-4.6-2.2-8-5.9-8-10.7V5.5L12 2Z" fill={color} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M12 6.5l1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5L12 6.5Z" fill={accent} stroke={stroke} strokeWidth="1.1" strokeLinejoin="round" />
        </>
      )}
      {id === "platinum" && (
        <>
          <path d="M2.5 9.5L7 7.5l2 4.5-4.5 1.5L2.5 9.5ZM21.5 9.5L17 7.5l-2 4.5 4.5 1.5 2-4Z" fill={accent} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M12 2.2L18 9l-6 12.8L6 9l6-6.8Z" fill={color} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M12 5.2L15 9l-3 7.5L9 9l3-3.8Z" fill={accent} opacity="0.85" />
        </>
      )}
      {id === "diamond" && (
        <>
          <path d="M5 7.5L8.5 3.5h7L19 7.5 12 21 5 7.5Z" fill={color} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M5 7.5h14M8.5 3.5L10 7.5 12 21l2-13.5 1.5-4" stroke={accent} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M10 7.5h4L12 13.5 10 7.5Z" fill={accent} opacity="0.7" />
        </>
      )}
      {id === "master" && (
        <>
          <path d="M2 10.5L6.5 7l2.5 4-4 2.5L2 10.5ZM22 10.5L17.5 7l-2.5 4 4 2.5 3-3Z" fill={accent} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M5.5 16.5L4.5 8.5l4.5 3.2L12 5l3 6.7 4.5-3.2-1 8H5.5Z" fill={color} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M6.5 19h11" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="12" cy="12.5" r="1.6" fill={accent} />
        </>
      )}
      {id === "grandmaster" && (
        <>
          <path d="M1.5 9.5L6.5 5.5l2 5-4.5 2.5-2.5-3.5ZM22.5 9.5L17.5 5.5l-2 5 4.5 2.5 2.5-3.5Z" fill={accent} stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M12 2L17.5 7.5 15.5 16 12 22 8.5 16 6.5 7.5 12 2Z" fill={color} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M12 5.2l1.8 3.6 3.7.6-2.7 2.6.6 3.7L12 14l-3.4 1.7.6-3.7-2.7-2.6 3.7-.6L12 5.2Z" fill={accent} stroke={stroke} strokeWidth="1" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}
