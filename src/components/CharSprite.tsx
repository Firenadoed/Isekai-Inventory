import type { CSSProperties } from "react";
import type { GameCharacter } from "../game/characters.ts";

// Animated idle sprite: a horizontal strip played with CSS steps()
// (see .char-sprite in index.css). Duration scales with battle speed and
// freezes when paused; prefers-reduced-motion disables the animation.
export function CharSprite({ char, height = 120, maxWidth, speed = 1, paused = false, flip = false, className = "", title }: {
  char: GameCharacter;
  height?: number;
  maxWidth?: number;
  speed?: number;
  paused?: boolean;
  flip?: boolean;
  className?: string;
  title?: string;
}) {
  const aspect = char.frameW / char.frameH;
  const effHeight = maxWidth ? Math.min(height, Math.floor(maxWidth / aspect)) : height;
  const style = {
    backgroundImage: `url(${char.src})`,
    animationDuration: `${(char.frames * 0.18) / Math.max(1, speed)}s`,
    animationPlayState: paused ? "paused" : "running",
    "--char-frames": char.frames,
    "--char-aspect": aspect,
    "--char-h": `${effHeight}px`,
    transform: flip ? "scaleX(-1)" : undefined,
  } as CSSProperties;
  return <div className={`char-sprite ${className}`} style={style} role="img" aria-label={title || char.name} title={title || char.name} />;
}
