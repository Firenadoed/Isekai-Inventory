// The 10 main characters: animated idle sprite strips in
// public/assets/characters/ (sources + licences in that folder's
// README-license.txt). Strips are horizontal frame sequences, animated in
// CSS via .char-sprite (steps()). Presentation only — no engine use.
export interface GameCharacter {
  id: string;
  name: string;
  title: string;
  src: string;
  frames: number;
  frameW: number;
  frameH: number;
}

export const CHARACTERS: GameCharacter[] = [
  { id: "knight", name: "Knight", title: "Red Crusader", src: "/assets/characters/knight.png", frames: 12, frameW: 39, frameH: 43 },
  { id: "mahou-shoujo", name: "Mahou Shoujo", title: "Magic Girl", src: "/assets/characters/mahou-shoujo.png", frames: 8, frameW: 38, frameH: 45 },
  { id: "demon", name: "Demon", title: "Icy Demon", src: "/assets/characters/demon.png", frames: 4, frameW: 13, frameH: 18 },
  { id: "witch", name: "Witch", title: "Sorceress", src: "/assets/characters/witch.png", frames: 4, frameW: 21, frameH: 53 },
  { id: "skeleton", name: "Skeleton", title: "Mr. Skelliton", src: "/assets/characters/skeleton.png", frames: 4, frameW: 22, frameH: 48 },
  { id: "golem", name: "Golem", title: "Stone Golem", src: "/assets/characters/golem.png", frames: 5, frameW: 131, frameH: 82 },
  { id: "dragon", name: "Dragon", title: "Ancient Wyrm", src: "/assets/characters/dragon.png", frames: 4, frameW: 103, frameH: 65 },
  { id: "ninja", name: "Ninja", title: "Shadow Ninja", src: "/assets/characters/ninja.png", frames: 4, frameW: 94, frameH: 98 },
  { id: "samurai", name: "Samurai", title: "Wandering Swordsman", src: "/assets/characters/samurai.png", frames: 4, frameW: 28, frameH: 19 },
  { id: "robot", name: "Robot", title: "Daxbot", src: "/assets/characters/robot.png", frames: 4, frameW: 34, frameH: 60 },
];

const SELECTED_KEY = "isekai-selected-character";

export function characterById(id: string | null | undefined): GameCharacter {
  return CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
}

export function loadSelectedCharacterId(): string {
  try {
    return characterById(localStorage.getItem(SELECTED_KEY)).id;
  } catch {
    return CHARACTERS[0].id;
  }
}

export function saveSelectedCharacterId(id: string): void {
  try {
    localStorage.setItem(SELECTED_KEY, characterById(id).id);
  } catch { /* ignore */ }
}

const ENEMY_KEYWORDS: Array<[RegExp, string]> = [
  [/knight|crusader|paladin/i, "knight"],
  [/mahou|magical.?girl|magic.?girl/i, "mahou-shoujo"],
  [/demon|devil|infernal/i, "demon"],
  [/witch|sorceress|wizard/i, "witch"],
  [/skeleton|skelly|undead/i, "skeleton"],
  [/golem/i, "golem"],
  [/dragon|wyrm/i, "dragon"],
  [/ninja|shinobi/i, "ninja"],
  [/samurai|ronin/i, "samurai"],
  [/robot|golem-?dax|automaton/i, "robot"],
];

/** Roster character matching an opponent's name, or null (keep monster sprite). */
export function enemyCharacterForName(name: string | null | undefined): GameCharacter | null {
  if (!name) return null;
  for (const [re, id] of ENEMY_KEYWORDS) {
    if (re.test(name)) return characterById(id);
  }
  return null;
}
