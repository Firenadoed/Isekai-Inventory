#!/usr/bin/env python3
"""Replace GENERATED fallback item icons with licence-verified pack art.

Sources are the user's downloaded archives (project root, gitignored *.zip),
extracted OUTSIDE the repo to the asset-hunt scratch folder (env ASSET_HUNT,
default: %LOCALAPPDATA%\\Temp\\opencode\\asset-hunt on this machine). Extract with
Windows tar (bsdtar), e.g.:
  tar -xf ancient-arms-sampler.zip -C <asset-hunt>/ancient-arms-sampler
  tar -xf anime-assets-packs.zip  -C <asset-hunt>/anime-assets-packs  (then
    extract each nested sub-zip the same way)
  tar -xf free-assets-packs.zip   -C <asset-hunt>/free-assets-packs
  (single-pack zips likewise)

Each MAPPING row is (defId, pack, source, arg, transform):
  pack/source resolves to a PNG under ASSET_HUNT (see src_path).
  arg: None, or a crop box "(x,y,w,h)" in source pixels (sheet slices and
       indexed strips are expressed this way, so coordinates are documented).
  transform: None, or ("mono", "#rrggbb") = luminance-preserving monochrome
       recolour to the given hue (documented per row in README-license.txt),
       or ("hue", degrees) = HSV hue shift.
Processing: crop -> alpha-trim transparent borders -> transform -> pad 3% ->
normalise longest side to 256px for large art (downscale, Lanczos) or 128px
otherwise (nearest-neighbour). Output overwrites public/assets/items/<defId>.png.

Licences for every pack are recorded in public/assets/items/README-license.txt
(read in-zip before use; packs rejected there are never referenced here).
"""
import colorsys
import os
import pathlib
import sys

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
HUNT = pathlib.Path(os.environ.get(
    "ASSET_HUNT",
    r"C:\Users\rohancalape\AppData\Local\Temp\opencode\asset-hunt"))
OUT = ROOT / "public" / "assets" / "items"

ANIME = HUNT / "anime-assets-packs"
FREE = HUNT / "free-assets-packs"
WUXIA = ANIME / "wuxia-weapon-icons-complete/wuxia_weapon_icons_extracted/icons/3_128x128"
PX = ANIME / "free-pixel-art-rpg-icons-pixartsstore-SAMPLE/9-free-pixel-art-rpg-icons-pixarts-store_extracted/free-pixel-art-rpg-icons/32px"
MG = ANIME / "100-magical-girl-pixel-art-icons/magical_girl_icons_extracted/icons"
MM = ANIME / "free-weapon-icons-medievalmore/32 Free Weapon Icons_extracted/32 Free Weapon Icons/Icons"
SF = FREE / "free-pixel-magic-spell-effects-icons-32x32/Pixel_Magic_Spell_Effects_Icons_v1.0_extracted/PNG/128x128_x4"
SB = FREE / "100-pixel-art-spellbooks-scrolls-and-magic-items/100-pixel art spellbooks, scrolls, and magic items (32x32)_extracted/Nueva carpeta/pergaminos_y_libros.png"
HW = FREE / "free-halloween-pixel-effects/free-halloween-pixel-effects_extracted/free-halloween-pixel-effects"
CATS64 = FREE / "cats-pack/Cats_Pack_extracted/Cats_Pack/Cats_64x64.png"
PORTAL = FREE / "free-pixel-portals-and-runes/free-pixel-portals-and-runes-v1.1.0_extracted/Free_Pixel_Portals_and_Runes/effects/01_arcane_portal/64x64/frames/idle/idle_00.png"
VOID = ANIME / "free-rpg-icons-in-the-void/30 Free Icons + bonus_extracted/30 Free Icons + bonus"
VP = HUNT / "Weapon_Asset_Pack/Weapon_Asset_Pack/Sprites/4x"
VL = HUNT / "Voidlune_Gothic_Weapons_FREE_Sample/Voidlune_Gothic_Weapons_FREE_Sample/sprites_4x"
AN = HUNT / "ancient-arms-sampler/ancient-arms-sampler/sheets"
MED = HUNT / "medieval-props/pack_006_medieval_props_large"


def wuxia(wtype, mat):
    return WUXIA / wtype / f"wuxia_{wtype}_{mat}_128x128.png"


def px(vol, name):
    return PX / vol / f"{name}.png"


def sf(elem, form):
    return SF / elem / f"{form}.png"


def cell(col, row):  # 32px cells on the 320x320 spellbook sheet
    return (col * 32, row * 32, 32, 32)


def frame(idx, size):  # horizontal strip frames
    return (idx * size, 0, size, size)


WP_FILES = {
    "bearded_axe": VP / "Axes/bearded_axe.png",
    "war_axe": VP / "Axes/war_axe.png",
    "heavy_dagger": VP / "Daggers/heavy_dagger.png",
    "long_knife": VP / "Daggers/long_knife.png",
    "scythe": VP / "Polearms/scythe.png",
    "spear": VP / "Polearms/spear.png",
    "crescent_glaive": VP / "Polearms/crescent_glaive.png",
    "torch_staff": VP / "Staves_and_Maces/torch_staff.png",
    "gem_mace": VP / "Staves_and_Maces/gem_mace.png",
    "forked_staff": VP / "Staves_and_Maces/forked_staff.png",
    "broadsword": VP / "Swords/broadsword.png",
    "greatsword": VP / "Swords/greatsword.png",
    "rapier": VP / "Swords/rapier.png",
    "runed_longsword": VP / "Swords/runed_longsword.png",
    "shortsword": VP / "Swords/shortsword.png",
}

# (defId, pack, source_path, crop_box_or_None, transform_or_None, target_px)
M = []
def add(defid, pack, path, crop=None, tr=None, target=128):
    M.append((defid, pack, path, crop, tr, target))

def mono(hexcol):
    return ("mono", hexcol)

# ---- Wuxia Weapon Icons (CC0) ----
for defid, wtype, mat, tr in [
    ("belladonna-s-shade", "dagger", "green_jade", None),
    ("blazing-spear", None, None, None),  # handled by Weapon Pack below
    ("bloodthorne", "bow", "meteoric_lava_iron", None),
    ("burning-blade", "dadao_war_blade", "meteoric_lava_iron", None),
    ("burning-sword", "jian_sword", "meteoric_lava_iron", None),
    ("busted-blade", "dao_saber", "rusty_stone", None),
    ("chain-whip", "whip", "rusty_stone", None),
    ("cursed-dagger", "dagger", "ebony_steel", None),
    ("daggerang", "dagger", "rusty_stone", None),
    ("emerald-whelp", "dao_saber", "green_jade", None),
    ("flame-whip", "whip", "meteoric_lava_iron", None),
    ("fortuna-s-grace", "bow", "divine_gold_inlaid_wood", None),
    ("fortuna-s-hope", "bow", "ebony_steel", mono("#6d3bbf")),
    ("forging-hammer", "war_hammer", "rusty_stone", None),
    ("hero-sword", "dadao_war_blade", "divine_gold_inlaid_wood", None),
    ("ice-dragon", "ji_halberd", "icy_frost_steel", None),
    ("manathirst", "hook_blade", "meteoric_lava_iron", None),
    ("molten-dagger", "dagger", "meteoric_lava_iron", None),
    ("molten-spear", "spear", "meteoric_lava_iron", None),
    ("null-blade", "jian_sword", "ebony_steel", mono("#3a2a55")),
    ("obsidian-dragon", "ji_halberd", "ebony_steel", None),
    ("poison-spear", "spear", "green_jade", None),
    ("ripsaw-blade", "hook_blade", "forged_iron", None),
    ("ruby-whelp", "war_hammer", "meteoric_lava_iron", None),
    ("sapphire-whelp", "bow", "icy_frost_steel", None),
    ("shortbow", "bow", "natural_wood", None),
    ("snow-stick", "dao_saber", "icy_frost_steel", None),
    ("spiked-staff", "monk_spade", "rusty_stone", None),
    ("staff-of-unhealing", "staff", "ebony_steel", mono("#5b3a8a")),
    ("stuff-throwinator", "throwing_dart", "meteoric_lava_iron", None),
    ("thorn-whip", "whip", "green_jade", None),
    ("thor-s-hammer", "war_hammer", "lightning_steel", None),
    ("thunder-drake", "dao_saber", "lightning_steel", None),
    ("amethyst-whelp", "jian_sword", "ebony_steel", mono("#7b4bc4")),
    ("dancing-dragon", "iron_fan", "green_jade", mono("#2fa89a")),
    ("shovel", "monk_spade", "natural_wood", None),
    ("holy-spear", "spear", "divine_gold_inlaid_wood", None),
    ("water-elemental", "trident_fork", "shining_silver", mono("#3f7fd0")),
]:
    if wtype:
        add(defid, "wuxia", wuxia(wtype, mat), tr=tr)

# ---- Weapon Asset Pack ----
for defid, name, tr in [
    ("blazing-spear", "spear", mono("#d95f1e")),
    ("bloody-dagger", "heavy_dagger", mono("#9e1b24")),
    ("belladonna-s-whisper", "long_knife", mono("#7a4fd0")),
    ("blood-harvester", "scythe", mono("#7e1a22")),
    ("death-scythe", "scythe", mono("#3b3348")),
    ("critwood-staff", "forked_staff", mono("#4d8f3a")),
    ("double-axe", "bearded_axe", mono("#8a8378")),
    ("hero-longsword", "runed_longsword", None),
    ("impractically-large-greatsword", "greatsword", mono("#333038")),
    ("molten-greatsword", "greatsword", mono("#d96a1e")),
    ("panzer-dragon", "shortsword", mono("#9aa3ad")),
    ("staff-of-fire", "torch_staff", None),
    ("very-long-spear", "crescent_glaive", mono("#7f9fc4")),
    ("villain-sword", "broadsword", mono("#242228")),
    ("stone-golem", "gem_mace", mono("#8d8577")),
]:
    add(defid, "weaponpack", WP_FILES[name], tr=tr)

# ---- Voidlune Gothic Weapons (sample) ----
add("impractically-large-bloodthorne", "voidlune", VL / "weapon_bow_01_x4.png", tr=mono("#b03a34"))

# ---- Ancient Arms sampler (single frames; rect y is from bottom) ----
# sword_plain.png 26x60, rect [2,2,22,56] -> top = 60-2-56 = 2
add("darksaber", "ancient", AN / "sword_plain.png", crop=(2, 2, 22, 56), tr=mono("#5a5468"))

# ---- MedievalMore 32 Free Weapon Icons (store-page commercial terms) ----
add("lightsaber", "medievalmore", MM / "Iicon_32_12.png")
add("prismatic-sword", "medievalmore", MM / "Iicon_32_13.png")
add("enraged-phoenix", "medievalmore", MM / "Iicon_32_16.png")
add("spectral-dagger", "medievalmore", MM / "Iicon_32_30.png", tr=mono("#bfe8ff"))
add("dragon-claws", "medievalmore", MM / "Iicon_32_29.png", tr=mono("#a83232"))

# ---- Pixarts sample (32px set) ----
for defid, vol, name, tr in [
    ("corrupted-armor", "vol-01", "bone-chainmail-shirt-torn", None),
    ("hero-shield", "vol-01", "gold-trimmed-dragon-shield-glowing", None),
    ("vampiric-armor", "vol-01", "rusted-bone-armor-with-fur-collar", mono("#7e1f26")),
    ("mecha-armor", "vol-01", "rusted-bone-armor-with-fur-collar", mono("#8b939c")),
    ("magitecc-armor", "vol-01", "silver-chainmail-leggings-with-runes", mono("#7a5fd0")),
    ("gloves-of-power", "vol-01", "silver-mage-gloves", mono("#c96a1e")),
    ("brass-knuckles", "vol-01", "silver-mage-gloves", mono("#c9972f")),
    ("cap-of-resilience", "vol-01", "steel-bucket-helm-with-runes", None),
    ("cap-of-discomfort", "vol-01", "visored-sallet", None),
    ("stone-shoes", "vol-01", "wooden-sabots", mono("#8a8378")),
    ("poison-dagger", "vol-02", "poison-green-throwing-dagger-set-glowing", None),
    ("scissorswords", "vol-04", "mithril-scissors-worn", None),
    ("hungry-blade", "vol-02", "silver-cleaver-knife-with-runes", None),
    ("falcon-blade", "vol-07", "whirlwind-slash", mono("#3fa8a0")),
    ("phoenix", "vol-07", "flaming-sword", None),
    ("cold-mirror", "vol-07", "ice-mirror", None),
    ("frozen-buckler", "vol-07", "magic-barrier", mono("#7fc4e8")),
    ("stone-armor", "vol-07", "fortify", mono("#8a8378")),
    ("forest-dragon", "vol-02", "golden-falchion-with-jeweled-pommel", None),
    ("shepherd-s-crook", "vol-02", "bone-crescent-staff", None),
    ("chtulhu", "vol-03", "glowing-purple-brain", None),
    ("amulet-of-alchemy", "vol-03", "golden-alchemy-recipe-old", None),
    ("shell-totem", "vol-03", "white-shell-torn", mono("#3fa8a0")),
    ("shaman-mask", "vol-03", "white-void-fragment", mono("#b8a888")),
    ("tusk-piercer", "vol-03", "yellowed-wolf-fang-bloody", None),
    ("tusk-poker", "vol-03", "bleached-white-jaw-bone", None),
    ("pine-protector", "vol-04", "birch-pine-cone", None),
    ("tim", "vol-04", "citrine-teardrop-gem-glowing", None),
    ("cog-badge", "vol-04", "copper-button-set-single", mono("#9aa3ad")),
    ("coil", "vol-04", "white-yarn-torn", mono("#b56a32")),
    ("repeater", "vol-04", "copper-metal-pipe-pile", mono("#8b939c")),
    ("bismuth-cube", "vol-04", "silver-stack-of-ingots", mono("#8a5fd0")),
    ("chromium-cube", "vol-04", "silver-stack-of-ingots", mono("#b8bec4")),
    ("gold-cube", "vol-04", "silver-stack-of-ingots", mono("#c9972f")),
    ("plastic-cube", "vol-04", "silver-stack-of-ingots", mono("#d06aa8")),
    ("improved-whetstone", "vol-04", "steel-chisel-with-runes", None),
    ("pocket-sand", "vol-04", "white-sand-pile", None),
    ("sir-sand", "vol-04", "white-sand-pile", mono("#c9a35a")),
    ("stone", "vol-04", "silver-raw-ore-lump", mono("#8d8577")),
    ("blood-amulet", "vol-05", "platinum-thorn-ring-with-sapphire", mono("#8f1d26")),
    ("moon-armor", "vol-05", "moonstone-rune-plate-with-lightning-rune", mono("#7a6fd0")),
    ("sun-armor", "vol-05", "crystal-sun-disc", mono("#d09a2f")),
    ("amulet-of-steel", "vol-05", "bone-pendant-plain", mono("#9aa3ad")),
    ("burning-banner", "vol-05", "golden-banner-glowing", mono("#d96a1e")),
    ("storage-coffin", "vol-05", "golden-jar-with-skull", None),
    ("goobert", "vol-03", "glowing-slime-core-in-jar", mono("#3fa8a0")),
    ("steel-goobert", "vol-03", "glowing-slime-core-in-jar", mono("#8b939c")),
    ("blood-goobert", "vol-03", "glowing-slime-core-in-jar", mono("#9e1b24")),
    ("pop", "vol-03", "glowing-slime-core-in-jar", mono("#d06aa8")),
]:
    add(defid, "pixarts", px(vol, name), tr=tr)

# ---- Magical Girl icons (CC BY 4.0 - attribution in README-license.txt) ----
for defid, name, tr in [
    ("arcane-boots", "shoes_4.png", None),
    ("winged-boots", "shoes_2.png", mono("#6ab0e8")),
    ("amulet-of-light", "diamond_brooch.png", None),
    ("amulet-of-darkness", "galaxy_brooch.png", mono("#5b3a8a")),
    ("amulet-of-fortune", "star_brooch.png", None),
    ("amulet-of-feasting", "rose_brooch.png", mono("#c96a4a")),
    ("amulet-of-the-wild", "moon_brooch.png", mono("#5da24a")),
    ("thornbloom", "heart_wand_3.png", None),
    ("djinn-lamp", "tea_kettle.png", mono("#c9972f")),
    ("cupcake-goobert", "cake.png", None),
    ("cupdrake", "teacup_1.png", None),
    ("fanfare", "moon_lyre.png", None),
    ("flute", "pan_pipe.png", None),
    ("jynx-staff", "moon_wand_3.png", None),
    ("serpent-staff", "star_wand_3.png", None),
    ("squirrel-archer", "bow_and_arrow_1.png", None),
]:
    add(defid, "magicalgirl", MG / name, tr=tr)

# ---- Pixel Magic Spell Effects Icons ----
for defid, elem, form, tr in [
    ("flame", "fire", "swirl", None),
    ("frozen-flame", "ice", "swirl", None),
    ("prismatic-wand", "arcane", "swirl", None),
    ("battery", "lightning", "orb", None),
    ("charge-splitter", "lightning", "bolt", None),
    ("amulet-of-energy", "lightning", "rune", None),
    ("flame-badge", "fire", "rune", None),
    ("leaf-badge", "nature", "rune", None),
    ("skull-badge", "shadow", "rune", None),
    ("rainbow-badge", "arcane", "rune", None),
    ("puzzle-badge", "holy", "rune", mono("#3fa8a0")),
    ("miss-fortune", "arcane", "bolt", None),
    ("lucky-clover", "nature", "swirl", None),
    ("mega-clover", "nature", "burst", mono("#57b84a")),
    ("deerwood-guardian", "nature", "ward", None),
    ("unsettling-presence", "shadow", "swirl", None),
    ("snowmaster", "ice", "burst", None),
    ("snowball", "ice", "orb", None),
    ("light-goobert", "holy", "orb", mono("#e8e0b8")),
    ("mercury-elemental", "shadow", "orb", mono("#a8b0b8")),
    ("stable-recombobulator", "arcane", "ward", None),
    ("rainbow-goobert-deathslushy-mansquisher", "fire", "orb", mono("#c94f6a")),
    ("rainbow-goobert-epicglob-uberviscous", "arcane", "orb", mono("#8a5fd0")),
    ("rainbow-goobert-fluffyloaf-prismacrust", "nature", "orb", mono("#6ab84f")),
    ("rainbow-goobert-gigabrocolomega", "poison", "orb", mono("#57a83f")),
    ("rainbow-goobert-megasludge-alphapuddle", "shadow", "orb", mono("#6a5a8a")),
    ("rainbow-goobert-omegaooze-primeslime", "ice", "orb", mono("#6ab8e8")),
    ("rainbow-goobert-omnicolor-sugargoo", "lightning", "orb", mono("#d0b84f")),
]:
    add(defid, "spellfx", sf(elem, form), tr=tr)

# ---- Spellbooks/scrolls sheet slices (32px cells, col,row) ----
for defid, col, row in [
    ("book-of-ice", 4, 2),
    ("frieren-s-guide-to-ice", 5, 4),
    ("magic-for-dummies", 0, 4),
    ("nature-chronicles-trees", 2, 4),
    ("scripture-of-light", 2, 9),
    ("encyclopspedia-of-darkness", 1, 9),
]:
    add(defid, "spellbooks", SB, crop=cell(col, row))

# ---- Free Dark Magic Pixel Effects (CC0) single frames ----
add("badger-spirit-companion", "halloween", HW / "bursts/ghost-poof-48.png", crop=frame(5, 48))
add("friendly-fire", "halloween", HW / "fires/witch-fire-48.png", crop=frame(5, 48))

# ---- Cats Pack (CC0 per store page) single frames ----
add("cat-spirit-companion", "cats", CATS64, crop=frame(16, 64))
add("maneki-neko", "cats", CATS64, crop=frame(48, 64))

# ---- Free Pixel Portals & Runes: one idle frame ----
add("furcifer-prime-subscription", "portals", PORTAL)

# ---- In The Void strips (store-page commercial terms): indexed slices ----
# Gemstones.png 128x32: five gems in ~25px slots (runs verified by alpha profile).
add("artifact-stone-heat", "inthevoid", VOID / "Gemstones.png", crop=(0, 0, 25, 32))
add("artifact-stone-cold", "inthevoid", VOID / "Gemstones.png", crop=(25, 0, 25, 32))
add("artifact-stone-death", "inthevoid", VOID / "Gemstones.png", crop=(100, 0, 28, 32))
# Armor.png 128x32: helmet, chestplate, leggings, boots(pair), shield slots.
add("holy-armor", "inthevoid", VOID / "Armor.png", crop=(25, 0, 27, 32), tr=mono("#c9972f"))
add("ice-armor", "inthevoid", VOID / "Armor.png", crop=(25, 0, 27, 32), tr=mono("#8fc8e8"))
add("leather-boots", "inthevoid", VOID / "Armor.png", crop=(72, 0, 25, 32), tr=mono("#8a5a33"))

# ---- Medieval Items Props LARGE (in-zip README licence) ----
for defid, asset, tr in [
    ("anvil", "asset_51", None),
    ("bag-of-stones", "asset_02", None),
    ("box-of-prosperity", "asset_34", None),
    ("leather-bag", "asset_71", None),
    ("puzzlebox", "asset_67", None),
    ("sewing-case", "asset_37", None),
    ("fire-pit", "asset_99", None),
    ("generator", "asset_79", None),
    ("eat-o-matic", "asset_40", None),
    ("heart-shield", "asset_63", mono("#c94f6a")),
    ("moon-shield", "asset_21", mono("#8a7fd0")),
    ("sun-shield", "asset_89", mono("#c9972f")),
    ("cap-of-brilliance", "asset_05", None),
    ("spiked-shield", "asset_55", mono("#7a828c")),
    ("harold-the-hateful-hat", "asset_73", None),
    ("nocturnal-lock-lifter", "asset_53", None),
]:
    add(defid, "medievalprops", MED / f"{asset}.png", tr=tr, target=256)


def apply_transform(im, tr):
    if not tr:
        return im
    mode, val = tr
    if mode == "mono":
        tint = tuple(int(val[i:i + 2], 16) for i in (1, 3, 5))
        px = im.load()
        for y in range(im.height):
            for x in range(im.width):
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255.0
                px[x, y] = (int(tint[0] * lum), int(tint[1] * lum), int(tint[2] * lum), a)
        return im
    if mode == "hue":
        px = im.load()
        for y in range(im.height):
            for x in range(im.width):
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
                h = (h + val / 360.0) % 1.0
                nr, ng, nb = colorsys.hsv_to_rgb(h, s, v)
                px[x, y] = (int(nr * 255), int(ng * 255), int(nb * 255), a)
        return im
    raise ValueError(tr)


def process(defid, pack, path, crop, tr, target):
    if not path.exists():
        raise FileNotFoundError(f"{defid}: source missing: {path}")
    im = Image.open(path).convert("RGBA")
    if crop:
        x, y, w, h = crop
        im = im.crop((x, y, x + w, y + h))
    bbox = im.getbbox()
    if bbox:
        im = im.crop(bbox)
    im = apply_transform(im, tr)
    pad = max(2, int(0.03 * max(im.size)))
    canvas = Image.new("RGBA", (im.width + 2 * pad, im.height + 2 * pad), (0, 0, 0, 0))
    canvas.alpha_composite(im, (pad, pad))
    im = canvas
    scale = target / max(im.size)
    new_size = (max(1, round(im.width * scale)), max(1, round(im.height * scale)))
    resample = Image.NEAREST if max(im.size) <= 320 else Image.LANCZOS
    if new_size != im.size:
        im = im.resize(new_size, resample)
    out = OUT / f"{defid}.png"
    tmp = OUT / f".tmp-{defid}.png"
    im.save(tmp)
    # Vite's watcher can briefly lock a watched PNG; retry, then fall back
    # to a direct overwrite of the destination.
    import time
    for _ in range(10):
        try:
            os.replace(tmp, out)
            break
        except PermissionError:
            time.sleep(0.5)
    else:
        im.save(out)
        tmp.unlink(missing_ok=True)
    return out


def main():
    only = sys.argv[1:] or None
    done = []
    for defid, pack, path, crop, tr, target in M:
        if only and defid not in only:
            continue
        process(defid, pack, path, crop, tr, target)
        done.append(defid)
        print(f"{defid} <- {pack} {path.name} crop={crop} tr={tr}")
    print(f"\nReplaced {len(done)} icons.")


if __name__ == "__main__":
    main()
