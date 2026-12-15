BACKPACK WARS — ENEMY SPRITE ASSETS (embedded game art only)
==============================================================

Downloaded 2026-12-15. Two packs were used. Licences below were READ from
the licence/readme text files INSIDE the downloaded zips (not just store
pages). Nothing was hotlinked; every file below is shipped locally.

----------------------------------------------------------------------
PACK 1 — "Cute monster Set #1 free version" by TrulyMalicious
Store page : https://trulymalicious.itch.io/cute-monster-set-1-free
Downloaded : Malicious_cutemonsterset1free.zip (6,894,090 bytes) via itch's
             free-download flow (POST /download_url -> download page ->
             POST /file/{uploadId} -> signed CDN URL).
Source files are 800x800 transparent PNGs.

Licence (VERBATIM summary of the pack's own read_me.txt):
  License CC-BY - Cute monster Set #1 free version
    - You can copy and redistribute the material in any medium or format
      for any purpose, even commercially.
    - You can remix, transform, and build upon the material for any
      purpose, even commercially.
    - You must give credit to TrulyMalicious
  https://creativecommons.org/licenses/by/4.0/
  ("I am not claiming full rights on the provided assets. I am claiming
   partial rights due to manual transformation of those assets.")
  Attribution for this game: "Enemy sprites by TrulyMalicious
  (trulymalicious.itch.io), CC-BY 4.0" — recorded here and in CONTEXT.md.

Files from this pack (trimmed of transparent margin, resized to <=512px,
saved transparent PNG; recolours are hue shifts allowed by "remix"):
  bat.png                    -> cave-bat.png        (enemy: cave-bat)
  goblin.png                 -> goblin.png          (enemy: goblin)
  skeleton swordfighter.png  -> skeleton.png        (enemy: skeleton)
  spider.png                 -> giant-spider.png    (enemy: giant-spider)
  wolf.png                   -> dire-wolf.png       (enemy: dire-wolf)
  troll.png                  -> troll.png           (enemy: troll)
  armor.png                  -> dark-knight.png     (enemy: dark-knight)
  dragon.png                 -> young-dragon.png    (enemy: young-dragon, unmodified art)
  dragon.png (hue +38deg)    -> dragon-whelp.png    (enemy: dragon-whelp, recoloured variant)
  dragon.png (hue -52deg, darker) -> ancient-dragon.png (enemy: ancient-dragon, recoloured variant)
  red imp.png                -> demon-lord.png      (enemy: demon-lord)
  spirit.png                 -> ghost.png           (ghost opponents, not a monster roster entry)

----------------------------------------------------------------------
PACK 2 — "Free CC0 Fantasy Monster Sprites" by SpriteCanvas
Store page : https://spritecanvas.itch.io/free-cc0-monster-sprites
Downloaded : spritecanvas-monsters-cc0.zip (14,479,109 bytes) via itch's
             free-download flow (same as above).
Sprites ship as PNG sprite sheets (8 frames/row) with JSON Hash atlases.

Licence (VERBATIM summary of LICENSE.txt found in EACH monster folder
and the pack README.txt):
  CC0 1.0 Universal (Public Domain Dedication)
  "To the extent possible under law, SpriteCanvas has waived all copyright
   and related or neighboring rights to the sprite sheets in this pack.
   You can copy, modify, distribute and use them, including for commercial
   purposes, without asking permission or giving credit."
  Full legal text: https://creativecommons.org/publicdomain/zero/1.0/legalcode
  Credit is welcome but not required: "Sprites by SpriteCanvas
  (spritecanvas.com)". The art was generated with AI in SpriteCanvas.

Files from this pack (first idle frame sliced out — coordinates below —
then trimmed/resized; pink is a hue-shift recolour, allowed under CC0):
  monster-slime/monster-slime-idle.png, cell (x=0..178, y=0..164), frame 0
                             -> slime.png           (enemy: slime, green, unmodified art)
  same frame, hue -115deg    -> pink-slime.png      (enemy: pink-slime, recoloured variant)
  monster-mushroom/monster-mushroom-idle.png, cell (x=0..221, y=0..156), frame 0
                             -> mushroom.png        (enemy: mushroom)

----------------------------------------------------------------------
Enemies with NO licence-verified sprite (keep monogram/SVG fallback in
the roster; no asset file exists for these ids):
  wild-boar, orc-brute, oni

How these files are used here: individual PNGs embedded as this game's
enemy avatars (inside the game build / served game files), which both
licences expressly allow. They are game artwork, not a redistributable
asset pack; do not extract and re-share them as a standalone pack.
