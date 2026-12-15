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
----------------------------------------------------------------------
PACK 3 — "Pixel Farm Animals Sprites" by reodesuxz (added 2026-12-16)
Store page : https://reodesuxz.itch.io/free-pixel-farm-animals-sprites-32x32
Downloaded : inside fallback-assets-packs.zip (Pixel_Farm_Animals_Sprites_v1.0.zip,
             project root, gitignored, not committed).
Licence (LICENSE.txt inside the zip, read before use): use in unlimited
personal and commercial projects, modify allowed, no attribution required;
no reselling/redistribution of the asset files as a standalone pack.

Files from this pack (128x128_x4 file trimmed, resized to 256px max):
  PNG/128x128_x4/swine/boar.png -> wild-boar.png     (enemy: wild-boar)

Enemies with NO licence-verified sprite: NONE as of 2026-12-16 (section 8n
filled the last two, orc-brute and oni — see Pack 5/6 mappings below; the
roster monogram remains only as a text fallback if rendering ever fails).

How these files are used here: individual PNGs embedded as this game's
enemy avatars (inside the game build / served game files), which all
licences above expressly allow. They are game artwork, not a redistributable
asset pack; do not extract and re-share them as a standalone pack.

----------------------------------------------------------------------
PACK 4 — "Cute monster Set #2 free version" by TrulyMalicious (added 2026-12-16, section 8n)
Store page : https://trulymalicious.itch.io/cute-monster-set-2-free
Downloaded : inside monsters-packs.zip (Malicious_cutemonsterset2free.zip,
             7,722,174 bytes, project root, gitignored, not committed).
Source files are 800x800 transparent PNGs, same artist/style as Pack 1.
VERDICT: SHIP.

Licence (read from the pack's own read_me.txt):
  License CC-BY - Cute monster Set #2 free version
    - You can copy and redistribute the material in any medium or format
      for any purpose, even commercially.
    - You can remix, transform, and build upon the material for any
      purpose, even commercially.
    - You must give credit to TrulyMalicious
  https://creativecommons.org/licenses/by/4.0/
  ("I am not claiming full rights on the provided assets. I am claiming
   partial rights due to manual transformation of those assets.")
  Required attribution for this game (same line as Pack 1): "Enemy sprites
  by TrulyMalicious (trulymalicious.itch.io), CC-BY 4.0" — recorded here
  and in README.md.

Files from this pack (transparent borders trimmed, resized to max 256px,
Lanczos; no hue changes):
  basilisk.png             -> basilisk.png               (TM2 basilisk.png trimmed, resized max256 Lanczos, final (256, 236))
  rat.png                  -> cave-rat.png               (TM2 rat.png trimmed, resized max256 Lanczos, final (256, 194))
  cockatrice.png           -> cockatrice.png             (TM2 cockatrice.png trimmed, resized max256 Lanczos, final (256, 222))
  djinn.png                -> djinn.png                  (TM2 djinn.png trimmed, resized max256 Lanczos, final (230, 256))
  gargoyle.png             -> gargoyle.png               (TM2 gargoyle.png trimmed, resized max256 Lanczos, final (238, 256))
  wasp.png                 -> giant-wasp.png             (TM2 wasp.png trimmed, resized max256 Lanczos, final (256, 219))
  goblin                   -> goblin-swordfighter.png    (TM2 goblin swordfighter.png trimmed, resized max256 Lanczos, final (169, 256))
  gorgon.png               -> gorgon.png                 (TM2 gorgon.png trimmed, resized max256 Lanczos, final (242, 256))
  harpy.png                -> harpy.png                  (TM2 harpy.png trimmed, resized max256 Lanczos, final (256, 171))
  horned                   -> horned-rabbit.png          (TM2 horned rabbit.png trimmed, resized max256 Lanczos, final (237, 256))
  jellyfish.png            -> jellyfish.png              (TM2 jellyfish.png trimmed, resized max256 Lanczos, final (256, 254))
  mimic.png                -> mimic.png                  (TM2 mimic.png trimmed, resized max256 Lanczos, final (256, 236))
  minos.png                -> minos.png                  (TM2 minos.png trimmed, resized max256 Lanczos, final (256, 210))
  mummy.png                -> mummy.png                  (TM2 mummy.png trimmed, resized max256 Lanczos, final (215, 256))
  mushroom                 -> mushroom-monster.png       (TM2 mushroom monster.png trimmed, resized max256 Lanczos, final (251, 256))
  reaper.png               -> reaper.png                 (TM2 reaper.png trimmed, resized max256 Lanczos, final (256, 233))
  salamander.png           -> salamander.png             (TM2 salamander.png trimmed, resized max256 Lanczos, final (256, 256))
  scorpion.png             -> scorpion.png               (TM2 scorpion.png trimmed, resized max256 Lanczos, final (256, 248))
  fire                     -> slime-fire.png             (TM2 fire slime.png trimmed, resized max256 Lanczos, final (198, 256))
  nature                   -> slime-nature.png           (TM2 nature slime.png trimmed, resized max256 Lanczos, final (217, 256))
  thunder                  -> slime-thunder.png          (TM2 thunder slime.png trimmed, resized max256 Lanczos, final (249, 256))
  tengu.png                -> tengu.png                  (TM2 tengu.png trimmed, resized max256 Lanczos, final (256, 186))
  will-o-wisp.png          -> will-o-wisp.png            (TM2 will-o-wisp.png trimmed, resized max256 Lanczos, final (230, 256))

Art audited but NOT shipped from this pack: fairy.png (reads as a friendly
ally, not an enemy; roster left unchanged for that slot).

----------------------------------------------------------------------
PACK 5 — "Free Pixel Monster Pack" by Pixemith / ArslanEren-Dev (added 2026-12-16, section 8n)
Store page : https://arslaneren-dev.itch.io/free-pixel-monster-pack
Downloaded : inside monsters-packs.zip (pixemith-free-monster-pack-sprites.zip,
             7,893,282 bytes, project root, gitignored, not committed).
Sheets are 16x16 cells (96x80, 6 cols x 5 rows: idle/move/attack/hurt/death)
for 16 enemy types and 32x32 cells (192x160) for 4 boss types, every type in
10 palettes x 5 styles. PIXEL ART (IP: nearest-neighbour upscaling below;
EnemyAvatar renders these with image-rendering: pixelated via the roster
pixelArt flag).
VERDICT: SHIP.

Licence (LICENSE.txt + README.txt inside the zip, read before use):
  CC0 1.0 Universal (public domain dedication)
  https://creativecommons.org/publicdomain/zero/1.0/
  "Use it in anything, commercial or not. Credit is optional."
  (optional credit line if ever displayed: "Sprites by Pixemith
  (pixemith.com), CC0 1.0".)

Files from this pack (idle frame 0 sliced at cell (x=0,y=0) — sheet row 0 =
idle, col 0 = frame 0 per README — then trimmed and upscaled NEAREST x8 for
16px types / x4 for 32px boss types so pixel edges stay hard):
  bat-arcane.png             (Pixemith sheets/bat\bat_arcane_normal.png idle frame0 cell(0,0,16x16) trimmed, NEAREST x8, final (112, 112))
  bat-crimson.png            (Pixemith sheets/bat\bat_crimson_normal.png idle frame0 cell(0,0,16x16) trimmed, NEAREST x8, final (112, 112))
  beetle-crimson.png         (Pixemith sheets/beetle\beetle_crimson_normal.png idle frame0 cell(0,0,16x16) trimmed, NEAREST x8, final (120, 80))
  cave-beetle.png            (Pixemith sheets/beetle\beetle_original_normal.png idle frame0 cell(0,0,16x16) trimmed, NEAREST x8, final (120, 80))
  cave-snake.png             (Pixemith sheets/snake\snake_original_normal.png idle frame0 cell(0,0,16x16) trimmed, NEAREST x8, final (112, 104))
  cave-spider.png            (Pixemith sheets/spider\spider_original_normal.png idle frame0 cell(0,0,16x16) trimmed, NEAREST x8, final (120, 80))
  cultist.png                (Pixemith sheets/cultist\cultist_original_normal.png idle frame0 cell(0,0,16x16) trimmed, NEAREST x8, final (80, 128))
  eye-arcane.png             (Pixemith sheets/eye\eye_arcane_normal.png idle frame0 cell(0,0,16x16) trimmed, NEAREST x8, final (96, 112))
  fire-wisp.png              (Pixemith sheets/wisp\wisp_original_normal.png idle frame0 cell(0,0,16x16) trimmed, NEAREST x8, final (88, 112))
  floating-eye.png           (Pixemith sheets/eye\eye_original_normal.png idle frame0 cell(0,0,16x16) trimmed, NEAREST x8, final (96, 112))
  ghost-arcane.png           (Pixemith sheets/ghost\ghost_arcane_normal.png idle frame0 cell(0,0,16x16) trimmed, NEAREST x8, final (80, 112))
  ghost-frost.png            (Pixemith sheets/ghost\ghost_frost_normal.png idle frame0 cell(0,0,16x16) trimmed, NEAREST x8, final (80, 112))
  goblin-rogue.png           (Pixemith sheets/goblin\goblin_original_normal.png idle frame0 cell(0,0,16x16) trimmed, NEAREST x8, final (80, 120))
  imp.png                    (Pixemith sheets/imp\imp_original_normal.png idle frame0 cell(0,0,16x16) trimmed, NEAREST x8, final (96, 120))
  lich.png                   (Pixemith sheets/lich\lich_original_normal.png idle frame0 cell(0,0,32x32) trimmed, NEAREST x4, final (84, 120))
  mimic-pocket.png           (Pixemith sheets/mimic\mimic_original_normal.png idle frame0 cell(0,0,16x16) trimmed, NEAREST x8, final (104, 104))
  mushroom-toxic.png         (Pixemith sheets/mushroom\mushroom_toxic_normal.png idle frame0 cell(0,0,16x16) trimmed, NEAREST x8, final (112, 120))
  ogre-crimson.png           (Pixemith sheets/ogre\ogre_crimson_normal.png idle frame0 cell(0,0,32x32) trimmed, NEAREST x4, final (80, 108))
  orc-brute.png              (Pixemith sheets/ogre\ogre_original_normal.png idle frame0 cell(0,0,32x32) trimmed, NEAREST x4, final (80, 108))
  sewer-rat.png              (Pixemith sheets/rat\rat_original_normal.png idle frame0 cell(0,0,16x16) trimmed, NEAREST x8, final (120, 80))
  skeleton-frost.png         (Pixemith sheets/skeleton\skeleton_frost_normal.png idle frame0 cell(0,0,16x16) trimmed, NEAREST x8, final (64, 128))
  skeleton-toxic.png         (Pixemith sheets/skeleton\skeleton_toxic_normal.png idle frame0 cell(0,0,16x16) trimmed, NEAREST x8, final (64, 128))
  slime-frost.png            (Pixemith sheets/slime\slime_frost_normal.png idle frame0 cell(0,0,16x16) trimmed, NEAREST x8, final (112, 96))
  slime-king.png             (Pixemith sheets/slime_king\slime_king_original_normal.png idle frame0 cell(0,0,32x32) trimmed, NEAREST x4, final (104, 104))
  snake-toxic.png            (Pixemith sheets/snake\snake_toxic_normal.png idle frame0 cell(0,0,16x16) trimmed, NEAREST x8, final (112, 104))
  stone-golem.png            (Pixemith sheets/golem\golem_original_normal.png idle frame0 cell(0,0,32x32) trimmed, NEAREST x4, final (108, 124))
  zombie.png                 (Pixemith sheets/zombie\zombie_original_normal.png idle frame0 cell(0,0,16x16) trimmed, NEAREST x8, final (72, 128))

Also audited, not shipped: Pixemith gifs/projectiles (animation strips are
not used by EnemyAvatar) and the remaining ~973 palette/style variants
(only the variants listed above entered the roster).

----------------------------------------------------------------------
PACK 6 — "Pixel Monster RPG Asset Pack Lite" by Malvasol Works (added 2026-12-16, section 8n)
Store page : https://malvasol.itch.io/pixel-monster-rpg-asset-pack-lite
Downloaded : inside monsters-packs.zip (Pixel_Monster_RPG_Asset_Pack_Lite.zip,
             4,738,779 bytes, project root, gitignored, not committed).
5 monster types x 4 colours = 20 transparent pixel sprites at several
scales (x1=128px canvas used here). PIXEL ART (nearest-neighbour x2 below;
EnemyAvatar pixelated via the roster pixelArt flag).
VERDICT: SHIP.

Licence (README_EN.txt inside the zip, read before use):
  Copyright (c) Malvasol Works. After downloading, you may use these assets
  in your own projects, including commercial games and apps. Commercial use
  allowed. Credit is optional ("A mention of Malvasol Works is welcome, but
  never required"). Modification allowed: you may recolor, resize and edit.
  Teams/studios welcome. No redistribution/resale of the originals or
  modified versions as an asset pack; using them inside a finished game is
  fine. (Optional credit line: "Pixel monsters by Malvasol Works".)

Files from this pack (x1 files transparent-trimmed, then upscaled NEAREST
x2 integer-factor so dots stay square; the four colour files per type are
the pack's own recolours, unmodified here):
  goblin-dusk.png            (Malvasol x1 S001_068_x1.png trimmed, NEAREST x2, final (230, 234))
  goblin-mint.png            (Malvasol x1 S001_065_x1.png trimmed, NEAREST x2, final (230, 234))
  goblin-pale.png            (Malvasol x1 S001_066_x1.png trimmed, NEAREST x2, final (230, 234))
  goblin-rose.png            (Malvasol x1 S001_067_x1.png trimmed, NEAREST x2, final (230, 234))
  knight-azure.png           (Malvasol x1 S001_033_x1.png trimmed, NEAREST x2, final (178, 240))
  knight-gold.png            (Malvasol x1 S001_034_x1.png trimmed, NEAREST x2, final (178, 240))
  knight-jade.png            (Malvasol x1 S001_035_x1.png trimmed, NEAREST x2, final (178, 240))
  knight-void.png            (Malvasol x1 S001_036_x1.png trimmed, NEAREST x2, final (178, 240))
  oni-jade.png               (Malvasol x1 S001_078_x1.png trimmed, NEAREST x2, final (216, 224))
  oni-umber.png              (Malvasol x1 S001_080_x1.png trimmed, NEAREST x2, final (216, 224))
  oni-violet.png             (Malvasol x1 S001_079_x1.png trimmed, NEAREST x2, final (216, 224))
  oni.png                    (Malvasol x1 S001_077_x1.png trimmed, NEAREST x2, final (216, 224))
  serpent-azure.png          (Malvasol x1 S001_028_x1.png trimmed, NEAREST x2, final (202, 214))
  serpent-lime.png           (Malvasol x1 S001_027_x1.png trimmed, NEAREST x2, final (202, 214))
  serpent-rose.png           (Malvasol x1 S001_026_x1.png trimmed, NEAREST x2, final (202, 214))
  serpent-venom.png          (Malvasol x1 S001_025_x1.png trimmed, NEAREST x2, final (202, 214))
  wolf-azure.png             (Malvasol x1 S001_038_x1.png trimmed, NEAREST x2, final (226, 224))
  wolf-crimson.png           (Malvasol x1 S001_039_x1.png trimmed, NEAREST x2, final (226, 224))
  wolf-ember.png             (Malvasol x1 S001_037_x1.png trimmed, NEAREST x2, final (226, 224))
  wolf-venom.png             (Malvasol x1 S001_040_x1.png trimmed, NEAREST x2, final (226, 224))

Also audited, not shipped: the pack's 4 background scenes (not enemy art).

----------------------------------------------------------------------
Gap fills in this addition: orc-brute now uses Pixemith ogre_original_normal
idle frame 0 (orc-brute.png) and oni uses Malvasol S001_077 (oni.png); both
were previously monogram-only. All 16 longer-standing enemy PNGs (Packs 1-3)
are unchanged. Every PNG now in this folder is listed above or in Packs 1-3.
