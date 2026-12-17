import { useEffect } from "react";
import { setMusicBattleDuck } from "../../game/sounds.ts";

/** Ducks background music softly while a battle is actively running. */
export function useMusicBattleDuck(active: boolean): void {
  useEffect(() => {
    setMusicBattleDuck(active);
    return () => setMusicBattleDuck(false);
  }, [active]);
}
