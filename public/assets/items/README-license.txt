BACKPACK WARS — ITEM ICON ASSETS (embedded game art only)
==========================================================

Source pack : "48 Chibi Weapons & Armor Icons" (FREE) by Antahonist
Store page  : https://antahonist.itch.io/48-chibi-weapons-armor-icons
Downloaded  : 2026-12-15 via the pack's itch.io download (48-chibi-weapons-armor-icons.zip, 12 MB)
              through itch's free-download flow (POST /download_url -> /file/{uploadId} -> signed CDN URL).

Licence (verified from the pack's own LICENSE.txt, included in the zip):
  YOU MAY
  - Use these icons in unlimited personal and commercial projects
  - Use them in games you sell, in free games, and in client work
  - Modify, recolour, crop and combine them however you need
  - Ship them inside a compiled game, app or Roblox experience
  YOU MAY NOT
  - Resell, redistribute or give away the asset files themselves,
    as-is or modified, whether free or paid
  - Include them in another asset pack, template or UI library
  - Claim authorship of the artwork
  No attribution required, though it is always welcome.

How these files are used here: individual 128px PNGs extracted from the pack
and embedded as this game's item icons (shipped inside the game build, which
the licence expressly allows). They are NOT a redistributable asset pack;
do not extract and re-share them as a standalone pack.

File -> def mapping (source filename -> game def id, file renamed to <defId>.png):
  sword.png        -> sword.png            (def: sword)
  dagger.png       -> dagger.png           (def: dagger)
  spear.png        -> spear.png            (def: spear)
  warhammer.png    -> club.png             (def: club)
  bow.png          -> bow.png              (def: bow)
  battle_axe.png   -> axe.png              (def: axe)
  longsword.png    -> greatsword.png       (def: greatsword)
  magic_wand.png   -> wand.png             (def: wand)
  magic_staff.png  -> staff.png            (def: staff)
  fire_staff.png   -> archstaff.png        (def: archstaff)
  crystal_orb.png  -> crystal.png          (def: crystal)
  spell_tome.png   -> spellbook.png        (def: spellbook)
  tower_shield.png -> shield.png           (def: shield)
  kite_shield.png  -> gemshield.png        (def: gemshield)
  katana.png       -> kusanagi.png         (def: kusanagi)
  axe.png          -> akuma-oni-cleaver.png(def: akuma-oni-cleaver)

Defs not listed here (pan, searing-pan, banana, carrot, whetstone, ruby,
topaz, sapphire, potion, fruitplatter) have no suitable icon in this pack
and keep their emoji fallback.

EXPANSION (2026-12-15, item parity slice; same pack re-downloaded, byte size
13,097,531 matches the original, licence text above re-verified in-pack;
unused 128px icons extracted for the expansion defs, since merged into
ITEM_DEFS in src/game/items.js - see CONTEXT.md section 8e):
  amulet.png             -> amulet-of-life.png        (def: amulet-of-life)
  armored_boots.png      -> dragonskin-boots.png      (def: dragonskin-boots)
  belt.png               -> potion-belt.png           (def: potion-belt)
  blowgun.png            -> blowgun.png               (def: blowgun)
  boomerang.png          -> boomerang.png             (def: boomerang)
  bracers.png            -> gloves-of-haste.png       (def: gloves-of-haste)
  cape.png               -> shiny-mantle.png          (def: shiny-mantle)
  chest_plate_armor.png  -> dragonscale-armor.png     (def: dragonscale-armor)
  cloak.png              -> shadow-cloak.png          (def: shadow-cloak)
  crossbow.png           -> crossbow.png              (def: crossbow)
  dual_daggers.png       -> crossblades.png           (def: crossblades)
  flail.png              -> flail.png                 (def: flail)
  gauntlets.png          -> vampiric-gloves.png       (def: vampiric-gloves)
  guard_helmet.png       -> stone-helm.png            (def: stone-helm)
  halberd.png            -> halberd.png               (def: halberd)
  ice_wand.png           -> frostbite.png             (def: frostbite)
  javelin.png            -> javelin.png               (def: javelin)
  lightning_rod.png      -> lightning-staff.png       (def: lightning-staff)
  longbow.png            -> longbow.png               (def: longbow)
  mace.png               -> mace.png                  (def: mace)
  magic_ring.png         -> magic-ring.png            (def: magic-ring)
  quiver_of_arrows.png   -> piercing-arrow.png        (def: piercing-arrow)
  rapier.png             -> fancy-fencing-rapier.png  (def: fancy-fencing-rapier)
  round_shield.png       -> wooden-buckler.png        (def: wooden-buckler)
  scimitar.png           -> scimitar.png              (def: scimitar)
  sling.png              -> sling.png                 (def: sling)
  throwing_knife.png     -> throwing-knife.png        (def: throwing-knife)
  war_pick.png           -> war-pick.png              (def: war-pick)
  war_scythe.png         -> war-scythe.png            (def: war-scythe)
  winged_helmet.png      -> winged-helm.png           (def: winged-helm)
Remaining new defs have no art in this pack and use a 1-3 letter text
monogram icon (no emoji); they render with the .icon-mono badge style.

========================================================================
ADDITIONAL ASSETS + GENERATED FALLBACKS (2026-12-15 asset-coverage slice)
========================================================================

Every one of the 434 defs in src/game/items.js now has an `asset` PNG in
this folder. Coverage: 46 defs keep the Antahonist pack above (existing
sections), 138 defs use the CC0 packs below, and the remaining 250 defs
use GENERATED fallback PNGs made in-repo (no third-party licence; see
the generated section at the end). File -> def mapping for the CC0 packs
is listed per pack; generated files are listed by def id + motif.

Licence-hunt notes (investigated, terms read, not used):
- game-icons.net: site licence is CC BY 3.0 ("provided under the terms
  of the Creative Commons 3.0 BY license"; suggested credit "Icons
  made by {author}. Available on https://game-icons.net"). Not used
  in this slice: the CC0 packs below already covered the gaps, and
  per-author CC-BY attribution for hundreds of icons was not needed.
  No game-icons.net art is shipped in this folder.
- Riclmbr "Pixel RPG Items - 300 Icons" (itch.io): page now requires
  purchase (minimum price USD 3.24 shown on the store page at
  download time), so it was NOT downloaded or used.
- Kenney Generic Items: files are numbered (genericItem_color_001...
  with no per-file names, so icons could not be matched to defs
  semantically and reliably. Not used.

------------------------------------------------------------------------
Kenney Food Kit (2.0) by Kenney (www.kenney.nl), via OpenGameArt  [27 files used]
Source: https://opengameart.org/content/food-kit (files: kenney_food-kit.zip)
Downloaded 2026-12-15. Licence read from License.txt inside the zip: "License: (Creative Commons Zero, CC0) http://creativecommons.org/publicdomain/zero/1.0/ You can use this content for personal, educational, and commercial purposes. Support by crediting 'Kenney' or 'www.kenney.nl' (this is not a requirement)". Used here: the pack's flat Previews/*.png renders (64px), trimmed and centred at max 128px. Recolours (tint) are noted per file below.
File -> def mapping (output file is <defId>.png in this folder):
  Previews/banana.png -> banana.png
  Previews/bowl.png -> big-bowl-of-treats.png
  Previews/pot.png -> boiling-pot.png
  Previews/broccoli.png -> broccoli.png
  Previews/cabbage.png -> broccotree.png  (cabbage preview stands in for the broccoli-tree food)
  Previews/carrot.png -> carrot.png
  Previews/pot-stew.png -> cauldron.png  (pot-stew preview (stew-pot stand-in for a cauldron))
  Previews/cheese.png -> cheese.png
  Previews/paprika.png -> chili-pepper.png  (paprika preview (pepper stand-in))
  Previews/cupcake.png -> cupcake.png
  Previews/cupcake.png -> cupcake-staff.png  (recoloured pink (cupcake staff weapon))
  Previews/mushroom-half.png -> doom-cap.png  (mushroom-half preview)
  Previews/egg-cooked.png -> eggscalibur.png  (egg-cooked preview for the egg-and-pan recipe weapon)
  Previews/mushroom.png -> fly-agaric.png
  Previews/plate-dinner.png -> fruitplatter.png
  Previews/onion.png -> garlic.png  (onion preview (bulb stand-in for garlic))
  Previews/ginger-bread.png -> gingerbread-jerry.png
  Previews/grapes.png -> lantern-berry.png  (grapes preview (berry-cluster stand-in))
  Previews/banana.png -> mananana.png  (recoloured blue (mana banana))
  Previews/bowl-soup.png -> offering-bowl.png
  Previews/frying-pan.png -> pan.png
  Previews/pineapple.png -> pineapple.png
  Previews/pumpkin.png -> pumpkin.png
  Previews/frying-pan.png -> searing-pan.png  (recoloured hot orange-red)
  Previews/bread.png -> slice-of-bread.png  (bread loaf preview)
  Previews/loaf-round.png -> slice-of-toast.png  (loaf-round preview)
  Previews/cake.png -> snowcake.png

------------------------------------------------------------------------
Kenney Board Game Icons (1.1) by Kenney (www.kenney.nl), via OpenGameArt  [23 files used]
Source: https://opengameart.org/content/board-game-icons (files: kenney_board-game-icons.zip)
Downloaded 2026-12-15. Licence read from License.txt inside the zip: "License: (Creative Commons Zero, CC0) http://creativecommons.org/publicdomain/zero/1.0/ This content is free to use in personal, educational and commercial projects. Support us by crediting Kenney or www.kenney.nl (this is not mandatory)". Used here: PNG/Default (64px) files, trimmed, max 128px. The default chess pieces are white-filled with a dark outline: white-piece defs use them as-is; black-piece defs are inverted (dark fill, light outline) and that recolour is noted per file below.
File -> def mapping (output file is <defId>.png in this folder):
  PNG/Default (64px)/suit_spades.png -> ace-of-spades.png  (playing-card art)
  PNG/Default (64px)/chess_bishop.png -> black-bishop.png  (inverted with light outline (black piece from the default white-filled piece art))
  PNG/Default (64px)/chess_king.png -> black-king.png  (inverted with light outline (black piece from the default white-filled piece art))
  PNG/Default (64px)/chess_knight.png -> black-knight.png  (inverted with light outline (black piece from the default white-filled piece art))
  PNG/Default (64px)/chess_pawn.png -> black-pawn.png  (inverted with light outline (black piece from the default white-filled piece art))
  PNG/Default (64px)/chess_queen.png -> black-queen.png  (inverted with light outline (black piece from the default white-filled piece art))
  PNG/Default (64px)/chess_rook.png -> black-rook.png  (inverted with light outline (black piece from the default white-filled piece art))
  PNG/Default (64px)/card_place.png -> customer-card.png  (playing-card art)
  PNG/Default (64px)/cards_skull.png -> darkest-lotus.png  (playing-card art)
  PNG/Default (64px)/cards_stack.png -> deck-of-cards.png  (playing-card art)
  PNG/Default (64px)/card_flip.png -> holo-fire-lizard.png  (playing-card art)
  PNG/Default (64px)/hand_card.png -> jimbo.png  (playing-card art)
  PNG/Default (64px)/card_target.png -> platinum-customer-card.png  (playing-card art)
  PNG/Default (64px)/card_flipdouble.png -> reverse.png  (playing-card art)
  PNG/Default (64px)/card.png -> the-fool.png  (playing-card art)
  PNG/Default (64px)/suit_hearts.png -> the-lovers.png  (playing-card art)
  PNG/Default (64px)/chess_bishop.png -> white-bishop.png  (default piece art is white-filled; used as-is)
  PNG/Default (64px)/cards_collection.png -> white-eyes-blue-dragon.png  (playing-card art)
  PNG/Default (64px)/chess_king.png -> white-king.png  (default piece art is white-filled; used as-is)
  PNG/Default (64px)/chess_knight.png -> white-knight.png  (default piece art is white-filled; used as-is)
  PNG/Default (64px)/chess_pawn.png -> white-pawn.png  (default piece art is white-filled; used as-is)
  PNG/Default (64px)/chess_queen.png -> white-queen.png  (default piece art is white-filled; used as-is)
  PNG/Default (64px)/chess_rook.png -> white-rook.png  (default piece art is white-filled; used as-is)

------------------------------------------------------------------------
Game icon pack by Kenney Vleugels (www.kenney.nl), via OpenGameArt  [1 files used]
Source: https://opengameart.org/content/game-icons (files: Kenney_gameIcons.zip)
Downloaded 2026-12-15. Licence read from licence.txt inside the zip: "License (CC0) http://creativecommons.org/publicdomain/zero/1.0/ You may use these graphics in personal and commercial projects. Credit (Kenney or www.kenney.nl) would be nice but is not mandatory." Used here: PNG/Black/2x/wrench.png recoloured steel grey (solid recolour).
File -> def mapping (output file is <defId>.png in this folder):
  PNG/Black/2x/wrench.png -> wrench.png  (recoloured steel grey)

------------------------------------------------------------------------
Game icon pack (expansion) by Kenney Vleugels (www.kenney.nl), via OpenGameArt  [1 files used]
Source: https://opengameart.org/content/game-icons-expansion (files: Game icons expansion.zip)
Downloaded 2026-12-15. Licence read from licence.txt inside the zip: "License (CC0) http://creativecommons.org/publicdomain/zero/1.0/ You may use these graphics in personal and commercial projects. Credit (Kenney or www.kenney.nl) would be nice but is not mandatory." Used here: Game icons (base)/PNG/Black/2x/gear.png recoloured steel grey.
File -> def mapping (output file is <defId>.png in this folder):
  Game icons (base)/PNG/Black/2x/gear.png -> cog.png  (recoloured steel grey)

------------------------------------------------------------------------
Pixemith Free Item Icon Pack by ArslanEren-Dev / Pixemith (itch.io)  [81 files used]
Source: https://arslaneren-dev.itch.io/free-pixel-item-icon-pack (file: pixemith-free-item-icon-pack.zip)
Downloaded 2026-12-15. Licence read from LICENSE.txt inside the zip: "CC0 1.0 Universal (public domain dedication) https://creativecommons.org/publicdomain/zero/1.0/" and README.txt: "LICENSE: CC0 1.0 (public domain). Use it in anything, commercial or not. Credit is optional." File naming in the pack is <type>_<colour>_<form>_<rarity> (16x16 PNGs); used here upscaled 8x with nearest-neighbour to max 128px (pixel style intentional). Types used: potion, vial, flask, gem, crystal, orb, rune, scroll, torch, candle, herb, flower, ingot, jar, bomb, crown, coin, coinbag, chest, hide, ore, stone. Where the pack has no exact type (e.g. coin-bag silhouette for bag-family defs, candle for lantern/lamp defs), the stand-in is noted.
File -> def mapping (output file is <defId>.png in this folder):
  icons/gem/gem_purple_plain_common.png -> amethyst.png
  icons/crystal/crystal_white_fancy_rare.png -> angel-crystal.png
  icons/rune/rune_orange_plain_rare.png -> badger-rune.png
  icons/coinbag/coinbag_red_plain_common.png -> bag-of-giving.png  (coin-bag silhouette stands in for this bag-family def)
  icons/chest/chest_black_plain_rare.png -> box-of-cogs.png
  icons/chest/chest_yellow_plain_rare.png -> box-of-riches.png
  icons/coin/coin_yellow_plain_common.png -> bunch-of-coins.png
  icons/ore/ore_orange_plain_common.png -> burning-coal.png
  icons/torch/torch_red_fancy_epic.png -> burning-torch.png
  icons/crystal/crystal_purple_plain_common.png -> corrupted-crystal.png
  icons/candle/candle_purple_fancy_epic.png -> dark-lantern.png  (candle art stands in for the lantern/lamp)
  icons/flower/flower_purple_plain_common.png -> death-lotus.png
  icons/flask/flask_red_fancy_rare.png -> demonic-flask.png
  icons/orb/orb_black_plain_common.png -> devouring-sphere.png
  icons/potion/potion_white_plain_common.png -> divine-potion.png
  icons/orb/orb_red_plain_common.png -> draconic-orb.png
  icons/coinbag/coinbag_blue_plain_common.png -> duffle-bag.png  (coin-bag silhouette stands in for this bag-family def)
  icons/torch/torch_yellow_plain_common.png -> electric-torch.png
  icons/rune/rune_white_fancy_epic.png -> elephant-rune.png
  icons/gem/gem_green_plain_common.png -> emerald.png
  icons/ingot/ingot_black_plain_common.png -> essence-of-steel.png
  icons/coinbag/coinbag_green_fancy_epic.png -> fanny-pack.png  (coin-bag silhouette stands in for this bag-family def)
  icons/crown/crown_yellow_fancy_common.png -> glowing-crown.png
  icons/rune/rune_teal_plain_common.png -> hawk-rune.png
  icons/herb/herb_green_plain_epic.png -> healing-herbs.png
  icons/potion/potion_orange_plain_common.png -> heroic-potion.png
  icons/coinbag/coinbag_orange_plain_common.png -> holdall.png  (coin-bag silhouette stands in for this bag-family def)
  icons/flower/flower_blue_plain_rare.png -> ice-flower.png
  icons/jar/jar_white_plain_common.png -> laboratory.png  (jar art stands in for laboratory glassware)
  icons/hide/hide_orange_plain_rare.png -> leather-armor.png  (hide art stands in for leather armour)
  icons/flask/flask_yellow_fancy_epic.png -> lightning-in-a-bottle.png
  icons/coin/coin_pink_plain_common.png -> lucky-piggy.png
  icons/ore/ore_black_plain_rare.png -> lump-of-coal.png
  icons/torch/torch_purple_fancy_rare.png -> magic-torch.png
  icons/orb/orb_blue_plain_common.png -> mana-orb.png
  icons/potion/potion_blue_plain_common.png -> mana-potion.png
  icons/candle/candle_orange_plain_common.png -> oil-lamp.png  (candle art stands in for the lantern/lamp)
  icons/flask/flask_green_plain_common.png -> pestilence-flask.png
  icons/coinbag/coinbag_yellow_fancy_common.png -> piggy-of-riches.png  (coin-bag art stands in for the piggy bank)
  icons/coinbag/coinbag_pink_plain_common.png -> piggybank.png  (coin-bag art stands in for the piggy bank)
  icons/bomb/bomb_green_plain_rare.png -> poison-grenade.png
  icons/coinbag/coinbag_yellow_fancy_epic.png -> port-o-charger.png  (coin-bag silhouette stands in for this bag-family def)
  icons/potion/potion_red_fancy_rare.png -> potion.png
  icons/chest/chest_pink_plain_common.png -> present.png
  icons/orb/orb_pink_fancy_epic.png -> prismatic-orb.png
  icons/coinbag/coinbag_purple_plain_common.png -> protective-purse.png  (coin-bag silhouette stands in for this bag-family def)
  icons/coinbag/coinbag_black_plain_common.png -> puzzlebag-of-endurance.png  (coin-bag silhouette stands in for this bag-family def)
  icons/coinbag/coinbag_purple_fancy_epic.png -> puzzlebag-of-energy.png  (coin-bag silhouette stands in for this bag-family def)
  icons/coinbag/coinbag_teal_fancy_common.png -> puzzlebag-of-improvement.png  (coin-bag silhouette stands in for this bag-family def)
  icons/coinbag/coinbag_pink_plain_common.png -> puzzlebag-of-love.png  (coin-bag silhouette stands in for this bag-family def)
  icons/coinbag/coinbag_red_fancy_rare.png -> puzzlebag-of-ruin.png  (coin-bag silhouette stands in for this bag-family def)
  icons/potion/potion_pink_fancy_rare.png -> rainbow-potion.png
  icons/coinbag/coinbag_green_plain_common.png -> ranger-bag.png  (coin-bag silhouette stands in for this bag-family def)
  icons/flower/flower_red_plain_common.png -> red-orchid-collar.png  (orchid flower art for the orchid collar)
  icons/chest/chest_purple_plain_rare.png -> relic-case.png
  icons/gem/gem_red_plain_rare.png -> ruby.png
  icons/coinbag/coinbag_pink_fancy_common.png -> sack-of-surprises.png  (coin-bag silhouette stands in for this bag-family def)
  icons/gem/gem_blue_plain_rare.png -> sapphire.png
  icons/coinbag/coinbag_white_plain_common.png -> scholar-bag.png  (coin-bag silhouette stands in for this bag-family def)
  icons/scroll/scroll_white_plain_common.png -> spell-scroll-blessing-of-purity.png
  icons/scroll/scroll_black_plain_common.png -> spell-scroll-dark-frenzy.png
  icons/scroll/scroll_blue_plain_epic.png -> spell-scroll-frostbolt.png
  icons/scroll/scroll_teal_plain_common.png -> spell-scroll-ice-block.png
  icons/scroll/scroll_green_plain_common.png -> spell-scroll-regrowth.png
  icons/coinbag/coinbag_yellow_plain_common.png -> stamina-sack.png  (coin-bag silhouette stands in for this bag-family def)
  icons/flask/flask_black_plain_common.png -> stone-skin-potion.png
  icons/flask/flask_red_plain_common.png -> strong-demonic-flask.png
  icons/potion/potion_white_fancy_rare.png -> strong-divine-potion.png
  icons/potion/potion_red_plain_common.png -> strong-health-potion.png
  icons/potion/potion_orange_fancy_common.png -> strong-heroic-potion.png
  icons/potion/potion_blue_fancy_epic.png -> strong-mana-potion.png
  icons/flask/flask_green_fancy_common.png -> strong-pestilence-flask.png
  icons/flask/flask_black_fancy_common.png -> strong-stone-skin-potion.png
  icons/potion/potion_purple_fancy_rare.png -> strong-vampiric-potion.png
  icons/rune/rune_yellow_plain_common.png -> tiger-rune.png
  icons/gem/gem_yellow_plain_rare.png -> topaz.png
  icons/torch/torch_orange_plain_common.png -> torch.png
  icons/coinbag/coinbag_teal_plain_rare.png -> utility-pouch.png  (coin-bag silhouette stands in for this bag-family def)
  icons/vial/vial_red_plain_common.png -> vampiric-potion.png
  icons/stone/stone_black_plain_rare.png -> whetstone.png
  icons/orb/orb_teal_plain_rare.png -> wisp.png

------------------------------------------------------------------------
Pixel Art Icons - RPG Essentials (16x16) by Kettoman (itch.io)  [5 files used]
Source: https://kettoman.itch.io/pixel-art-icons-rpg-essentials-16x16 (file: Pixel_RPG_Items_Pack.zip)
Downloaded 2026-12-15. Licence read from licence.txt.txt inside the zip: "License: CC0 (Public Domain) You can use these assets for any purpose, commercial or non-commercial. Credit is appreciated but not required. Created by Kettoman". Used here: cells sliced from icons_sheet.png (128x128 sheet, 8x8 grid of 16px cells), upscaled 8x nearest-neighbour. Slice coordinates (column, row; pixel offset x = col*16, y = row*16) are listed per file below.
File -> def mapping (output file is <defId>.png in this folder):
  icons_sheet.png cell col=4 row=5 (16px cell at x=64,y=80) -> heart-container.png  (heart cell)
  icons_sheet.png cell col=4 row=5 (16px cell at x=64,y=80) -> heart-of-darkness.png  (heart cell recoloured dark purple)
  icons_sheet.png cell col=3 row=7 (16px cell at x=48,y=112) -> king-crown.png  (crown cell)
  icons_sheet.png cell col=1 row=4 (16px cell at x=16,y=64) -> poison-ivy.png  (leaf cell)
  icons_sheet.png cell col=6 row=6 (16px cell at x=96,y=96) -> shiny-shell.png  (green spiral shell cell)

------------------------------------------------------------------------
GENERATED FALLBACK ICONS  [250 files]
Generated in-repo, no third-party licence.
Generator: tools/generate-fallback-icons.py (PIL only; rarity-coloured
rounded squircle tile, geometric motif from PIL primitives, def
monogram in PIL's default font). Regenerate with:
  python tools/generate-fallback-icons.py
File -> def mapping (motif used; accent colour chosen by def theme):
  GENERATED (collar, wood) -> acorn-collar.png
  GENERATED (egg, purple) -> amethyst-egg.png
  GENERATED (dragon, purple) -> amethyst-whelp.png
  GENERATED (amulet, purple) -> amulet-of-alchemy.png
  GENERATED (amulet, shadow) -> amulet-of-darkness.png
  GENERATED (amulet, electric) -> amulet-of-energy.png
  GENERATED (amulet, orange) -> amulet-of-feasting.png
  GENERATED (amulet, gold) -> amulet-of-fortune.png
  GENERATED (amulet, holy) -> amulet-of-light.png
  GENERATED (amulet, stone) -> amulet-of-steel.png
  GENERATED (amulet, nature) -> amulet-of-the-wild.png
  GENERATED (anvil, stone) -> anvil.png
  GENERATED (boot, purple) -> arcane-boots.png
  GENERATED (paw, brown) -> armored-courage-puppy.png
  GENERATED (paw, stone) -> armored-power-puppy.png
  GENERATED (paw, blue) -> armored-wisdom-puppy.png
  GENERATED (gem, ice) -> artifact-stone-cold.png
  GENERATED (gem, shadow) -> artifact-stone-death.png
  GENERATED (gem, fire) -> artifact-stone-heat.png
  GENERATED (gear, stone) -> automanaton.png
  GENERATED (ghost, pale) -> badger-spirit-companion.png
  GENERATED (box, stone) -> bag-of-stones.png
  GENERATED (battery, electric) -> battery.png
  GENERATED (blade, poison) -> belladonna-s-shade.png
  GENERATED (blade, purple) -> belladonna-s-whisper.png
  GENERATED (cube, purple) -> bismuth-cube.png
  GENERATED (spear, fire) -> blazing-spear.png
  GENERATED (amulet, blood) -> blood-amulet.png
  GENERATED (blob, blood) -> blood-goobert.png
  GENERATED (scythe, blood) -> blood-harvester.png
  GENERATED (bow, blood) -> bloodthorne.png
  GENERATED (dagger, blood) -> bloody-dagger.png
  GENERATED (collar, blue) -> blue-sage-collar.png
  GENERATED (berries, blue) -> blueberries.png
  GENERATED (book, ice) -> book-of-ice.png
  GENERATED (box) -> box-of-prosperity.png
  GENERATED (glove, gold) -> brass-knuckles.png
  GENERATED (blob, nature) -> broccoli-goobert.png
  GENERATED (broom, wood) -> broom.png
  GENERATED (banner, fire) -> burning-banner.png
  GENERATED (blade, fire) -> burning-blade.png
  GENERATED (blade, fire) -> burning-sword.png
  GENERATED (blade, stone) -> busted-blade.png
  GENERATED (hat, holy) -> cap-of-brilliance.png
  GENERATED (hat, red) -> cap-of-discomfort.png
  GENERATED (hat, stone) -> cap-of-resilience.png
  GENERATED (blob, orange) -> carrot-goobert.png
  GENERATED (catblob, orange) -> cat-spirit-companion.png
  GENERATED (whip, stone) -> chain-whip.png
  GENERATED (saw, red) -> chainsaw.png
  GENERATED (gear, electric) -> charge-splitter.png
  GENERATED (blob, yellow) -> cheese-goobert.png
  GENERATED (board, wood) -> chess-board.png
  GENERATED (blob, red) -> chili-goobert.png
  GENERATED (cube, stone) -> chromium-cube.png
  GENERATED (ghost, purple) -> chtulhu.png
  GENERATED (claw, pale) -> claws-of-attack.png
  GENERATED (badge, stone) -> cog-badge.png
  GENERATED (coil, electric) -> coil.png
  GENERATED (mirror, ice) -> cold-mirror.png
  GENERATED (gear, purple) -> con-trap-tron.png
  GENERATED (armor, shadow) -> corrupted-armor.png
  GENERATED (paw, brown) -> courage-puppy.png
  GENERATED (staff, nature) -> critwood-staff.png
  GENERATED (bird, black) -> crow.png
  GENERATED (cube, orange) -> cubert.png
  GENERATED (blob, pink) -> cupcake-goobert.png
  GENERATED (dragon, pink) -> cupdrake.png
  GENERATED (dagger, shadow) -> cursed-dagger.png
  GENERATED (dagger, stone) -> daggerang.png
  GENERATED (dragon, teal) -> dancing-dragon.png
  GENERATED (blade, shadow) -> darksaber.png
  GENERATED (scythe, shadow) -> death-scythe.png
  GENERATED (leaf, nature) -> deerwood-guardian.png
  GENERATED (lamp, purple) -> djinn-lamp.png
  GENERATED (axe, stone) -> double-axe.png
  GENERATED (claw, red) -> dragon-claws.png
  GENERATED (dragon, red) -> dragon-knight.png
  GENERATED (nest, red) -> dragon-nest.png
  GENERATED (gear, orange) -> eat-o-matic.png
  GENERATED (egg, green) -> emerald-egg.png
  GENERATED (dragon, green) -> emerald-whelp.png
  GENERATED (armor, blue) -> employee-uniform.png
  GENERATED (book, shadow) -> encyclopspedia-of-darkness.png
  GENERATED (bird, fire) -> enraged-phoenix.png
  GENERATED (blade, teal) -> falcon-blade.png
  GENERATED (horn, gold) -> fanfare.png
  GENERATED (hat, brown) -> fedora.png
  GENERATED (flame, fire) -> fire-pit.png
  GENERATED (flame, fire) -> flame.png
  GENERATED (badge, fire) -> flame-badge.png
  GENERATED (whip, fire) -> flame-whip.png
  GENERATED (flute, wood) -> flute.png
  GENERATED (dragon, nature) -> forest-dragon.png
  GENERATED (hammer, stone) -> forging-hammer.png
  GENERATED (bow, gold) -> fortuna-s-grace.png
  GENERATED (bow, purple) -> fortuna-s-hope.png
  GENERATED (flame, fire) -> friendly-fire.png
  GENERATED (book, ice) -> frieren-s-guide-to-ice.png
  GENERATED (frog, nature) -> frog-prince.png
  GENERATED (shield, ice) -> frozen-buckler.png
  GENERATED (flame, ice) -> frozen-flame.png
  GENERATED (card, purple) -> furcifer-prime-subscription.png
  GENERATED (gear, stone) -> generator.png
  GENERATED (glove, red) -> gloves-of-power.png
  GENERATED (cube, gold) -> gold-cube.png
  GENERATED (blob, teal) -> goobert.png
  GENERATED (blob, green) -> goobling.png
  GENERATED (hat, shadow) -> harold-the-hateful-hat.png
  GENERATED (shield, love) -> heart-shield.png
  GENERATED (blob, brown) -> hedgehog.png
  GENERATED (blade, holy) -> hero-longsword.png
  GENERATED (shield, holy) -> hero-shield.png
  GENERATED (blade, holy) -> hero-sword.png
  GENERATED (armor, holy) -> holy-armor.png
  GENERATED (spear, holy) -> holy-spear.png
  GENERATED (blade, blood) -> hungry-blade.png
  GENERATED (blob, orange) -> hyper-hedgehog.png
  GENERATED (cube, rainbow) -> hypercube.png
  GENERATED (armor, ice) -> ice-armor.png
  GENERATED (dragon, ice) -> ice-dragon.png
  GENERATED (blade, blood) -> impractically-large-bloodthorne.png
  GENERATED (blade, stone) -> impractically-large-greatsword.png
  GENERATED (star, stone) -> improved-whetstone.png
  GENERATED (staff, ice) -> jynx-staff.png
  GENERATED (bird, blue) -> jynx-torquilla.png
  GENERATED (blob, gold) -> king-goobert.png
  GENERATED (badge, nature) -> leaf-badge.png
  GENERATED (box) -> leather-bag.png
  GENERATED (boot, brown) -> leather-boots.png
  GENERATED (blob, holy) -> light-goobert.png
  GENERATED (blade, electric) -> lightsaber.png
  GENERATED (clover, nature) -> lucky-clover.png
  GENERATED (wizardhat, purple) -> mage-hat.png
  GENERATED (book, purple) -> magic-for-dummies.png
  GENERATED (armor, purple) -> magitecc-armor.png
  GENERATED (blade, blood) -> manathirst.png
  GENERATED (catblob, gold) -> maneki-neko.png
  GENERATED (armor, stone) -> mecha-armor.png
  GENERATED (bat, stone) -> mecha-bat.png
  GENERATED (clover, nature) -> mega-clover.png
  GENERATED (blob, stone) -> mercury-elemental.png
  GENERATED (star, purple) -> miss-fortune.png
  GENERATED (dagger, fire) -> molten-dagger.png
  GENERATED (blade, fire) -> molten-greatsword.png
  GENERATED (spear, fire) -> molten-spear.png
  GENERATED (armor, moon) -> moon-armor.png
  GENERATED (shield, moon) -> moon-shield.png
  GENERATED (star, red) -> mr-struggles.png
  GENERATED (star, pink) -> mrs-struggles.png
  GENERATED (book, nature) -> nature-chronicles-trees.png
  GENERATED (gear) -> nocturnal-lock-lifter.png
  GENERATED (blade, shadow) -> null-blade.png
  GENERATED (dragon, shadow) -> obsidian-dragon.png
  GENERATED (bird, brown) -> owl-spirit-companion.png
  GENERATED (panda, black) -> pandamonium.png
  GENERATED (dragon) -> panzer-dragon.png
  GENERATED (bird, pink) -> paradise-birb.png
  GENERATED (bird, fire) -> phoenix.png
  GENERATED (shield, nature) -> pine-protector.png
  GENERATED (cube, pink) -> plastic-cube.png
  GENERATED (mound, yellow) -> pocket-sand.png
  GENERATED (dagger, poison) -> poison-dagger.png
  GENERATED (blob, poison) -> poison-goobert.png
  GENERATED (spear, poison) -> poison-spear.png
  GENERATED (blob, pink) -> pop.png
  GENERATED (paw, red) -> power-puppy.png
  GENERATED (blade, rainbow) -> prismatic-sword.png
  GENERATED (star, rainbow) -> prismatic-wand.png
  GENERATED (badge, teal) -> puzzle-badge.png
  GENERATED (box, teal) -> puzzlebox.png
  GENERATED (badge, rainbow) -> rainbow-badge.png
  GENERATED (blob, rainbow) -> rainbow-goobert-deathslushy-mansquisher.png
  GENERATED (blob, rainbow) -> rainbow-goobert-epicglob-uberviscous.png
  GENERATED (blob, rainbow) -> rainbow-goobert-fluffyloaf-prismacrust.png
  GENERATED (blob, rainbow) -> rainbow-goobert-gigabrocolomega.png
  GENERATED (blob, rainbow) -> rainbow-goobert-megasludge-alphapuddle.png
  GENERATED (blob, rainbow) -> rainbow-goobert-omegaooze-primeslime.png
  GENERATED (blob, rainbow) -> rainbow-goobert-omnicolor-sugargoo.png
  GENERATED (paw, stone) -> rat.png
  GENERATED (blob, white) -> rat-chef.png
  GENERATED (gear, blue) -> repeater.png
  GENERATED (resistor, red) -> resistor.png
  GENERATED (blade, stone) -> ripsaw-blade.png
  GENERATED (ring, wood) -> rope.png
  GENERATED (blob, red) -> ruby-chonk.png
  GENERATED (egg, red) -> ruby-egg.png
  GENERATED (dragon, fire) -> ruby-whelp.png
  GENERATED (egg, blue) -> sapphire-egg.png
  GENERATED (dragon, ice) -> sapphire-whelp.png
  GENERATED (scale, gold) -> scale.png
  GENERATED (scissors, red) -> scissorswords.png
  GENERATED (book, holy) -> scripture-of-light.png
  GENERATED (staff, poison) -> serpent-staff.png
  GENERATED (box, pink) -> sewing-case.png
  GENERATED (mask, wood) -> shaman-mask.png
  GENERATED (shell, teal) -> shell-totem.png
  GENERATED (turtle, nature) -> shelly.png
  GENERATED (crook, wood) -> shepherd-s-crook.png
  GENERATED (bow, wood) -> shortbow.png
  GENERATED (shovel, wood) -> shovel.png
  GENERATED (gear, stone) -> shovel-b01-3000.png
  GENERATED (mound, yellow) -> sir-sand.png
  GENERATED (badge, pale) -> skull-badge.png
  GENERATED (paw, brown) -> sloth.png
  GENERATED (snake, poison) -> snake.png
  GENERATED (staff, ice) -> snow-stick.png
  GENERATED (snowball, pale) -> snowball.png
  GENERATED (snowball, ice) -> snowmaster.png
  GENERATED (dagger, pale) -> spectral-dagger.png
  GENERATED (collar, stone) -> spiked-collar.png
  GENERATED (shield, stone) -> spiked-shield.png
  GENERATED (staff, stone) -> spiked-staff.png
  GENERATED (shield, stone) -> spiked-wall.png
  GENERATED (bell, gold) -> spirit-bells.png
  GENERATED (gear, stone) -> spring-loader.png
  GENERATED (paw, orange) -> squirrel.png
  GENERATED (bow, brown) -> squirrel-archer.png
  GENERATED (gear, teal) -> stable-recombobulator.png
  GENERATED (staff, fire) -> staff-of-fire.png
  GENERATED (staff, shadow) -> staff-of-unhealing.png
  GENERATED (blob, stone) -> steel-goobert.png
  GENERATED (stone, stone) -> stone.png
  GENERATED (armor, stone) -> stone-armor.png
  GENERATED (blob, stone) -> stone-golem.png
  GENERATED (boot, stone) -> stone-shoes.png
  GENERATED (box, shadow) -> storage-coffin.png
  GENERATED (star, orange) -> stuff-throwinator.png
  GENERATED (armor, sun) -> sun-armor.png
  GENERATED (shield, sun) -> sun-shield.png
  GENERATED (hammer) -> thor-s-hammer.png
  GENERATED (whip, nature) -> thorn-whip.png
  GENERATED (flower, pink) -> thornbloom.png
  GENERATED (dragon, electric) -> thunder-drake.png
  GENERATED (stone, stone) -> tim.png
  GENERATED (frog, nature) -> toad.png
  GENERATED (blob, brown) -> toast-goobert.png
  GENERATED (turtle, teal) -> turbo-shelly.png
  GENERATED (turtle, nature) -> turtle.png
  GENERATED (spear, pale) -> tusk-piercer.png
  GENERATED (spear, pale) -> tusk-poker.png
  GENERATED (ghost, pale) -> unsettling-presence.png
  GENERATED (armor, blood) -> vampiric-armor.png
  GENERATED (spear, blue) -> very-long-spear.png
  GENERATED (blade, shadow) -> villain-sword.png
  GENERATED (basket, nature) -> vineweave-basket.png
  GENERATED (blob, water) -> water-elemental.png
  GENERATED (boot, pale) -> winged-boots.png
  GENERATED (paw, teal) -> wisdom-puppy.png
  GENERATED (bird, brown) -> wolpertinger.png

End of additions. The Antahonist sections above are unchanged and
remain the licence record for the 46 pre-existing mapped files.
