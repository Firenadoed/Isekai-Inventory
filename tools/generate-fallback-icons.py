#!/usr/bin/env python3
"""Generate fallback item-icon PNGs for defs without licensed pack art.

Each generated icon is a 128x128 transparent PNG holding a rarity-coloured
rounded squircle tile (flat vector style), a simple geometric motif drawn
with PIL primitives (polygons / ellipses / lines / arcs), and the def's
1-3 letter monogram in PIL's default font. No emoji glyphs are used.

The FALLBACKS table below is the authoritative list: defId -> motif, plus an
optional accent keyword that picks the motif colour. Rarity and monogram are
read from src/game/items.js so regenerating after icon/rarity edits is safe.

Run from the repo root:  python tools/generate-fallback-icons.py
Output: public/assets/items/<defId>.png  (generated in-repo, no third-party
licence; see public/assets/items/README-license.txt).
"""
import pathlib
import re
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
ITEMS_JS = ROOT / "src" / "game" / "items.js"
OUT_DIR = ROOT / "public" / "assets" / "items"
SIZE = 128

# defId -> (motif, accent keyword). Accent keywords map to colours below.
FALLBACKS = {
    "acorn-collar": ("collar", "wood"),
    "amethyst-egg": ("egg", "purple"),
    "amethyst-whelp": ("dragon", "purple"),
    "amulet-of-alchemy": ("amulet", "purple"),
    "amulet-of-darkness": ("amulet", "shadow"),
    "amulet-of-energy": ("amulet", "electric"),
    "amulet-of-feasting": ("amulet", "orange"),
    "amulet-of-fortune": ("amulet", "gold"),
    "amulet-of-light": ("amulet", "holy"),
    "amulet-of-steel": ("amulet", "stone"),
    "amulet-of-the-wild": ("amulet", "nature"),
    "anvil": ("anvil", "stone"),
    "arcane-boots": ("boot", "purple"),
    "armored-courage-puppy": ("paw", "brown"),
    "armored-power-puppy": ("paw", "stone"),
    "armored-wisdom-puppy": ("paw", "blue"),
    "artifact-stone-cold": ("gem", "ice"),
    "artifact-stone-death": ("gem", "shadow"),
    "artifact-stone-heat": ("gem", "fire"),
    "automanaton": ("gear", "stone"),
    "badger-spirit-companion": ("ghost", "pale"),
    "bag-of-stones": ("box", "stone"),
    "battery": ("battery", "electric"),
    "belladonna-s-shade": ("blade", "poison"),
    "belladonna-s-whisper": ("blade", "purple"),
    "bismuth-cube": ("cube", "purple"),
    "blazing-spear": ("spear", "fire"),
    "blood-amulet": ("amulet", "blood"),
    "blood-goobert": ("blob", "blood"),
    "blood-harvester": ("scythe", "blood"),
    "bloodthorne": ("bow", "blood"),
    "bloody-dagger": ("dagger", "blood"),
    "blue-sage-collar": ("collar", "blue"),
    "blueberries": ("berries", "blue"),
    "book-of-ice": ("book", "ice"),
    "box-of-prosperity": ("box", ""),
    "brass-knuckles": ("glove", "gold"),
    "broccoli-goobert": ("blob", "nature"),
    "broom": ("broom", "wood"),
    "burning-banner": ("banner", "fire"),
    "burning-blade": ("blade", "fire"),
    "burning-sword": ("blade", "fire"),
    "busted-blade": ("blade", "stone"),
    "cap-of-brilliance": ("hat", "holy"),
    "cap-of-discomfort": ("hat", "red"),
    "cap-of-resilience": ("hat", "stone"),
    "carrot-goobert": ("blob", "orange"),
    "cat-spirit-companion": ("catblob", "orange"),
    "chain-whip": ("whip", "stone"),
    "chainsaw": ("saw", "red"),
    "charge-splitter": ("gear", "electric"),
    "cheese-goobert": ("blob", "yellow"),
    "chess-board": ("board", "wood"),
    "chili-goobert": ("blob", "red"),
    "chromium-cube": ("cube", "stone"),
    "chtulhu": ("ghost", "purple"),
    "claws-of-attack": ("claw", "pale"),
    "cog-badge": ("badge", "stone"),
    "coil": ("coil", "electric"),
    "cold-mirror": ("mirror", "ice"),
    "con-trap-tron": ("gear", "purple"),
    "corrupted-armor": ("armor", "shadow"),
    "courage-puppy": ("paw", "brown"),
    "critwood-staff": ("staff", "nature"),
    "crow": ("bird", "black"),
    "cubert": ("cube", "orange"),
    "cupcake-goobert": ("blob", "pink"),
    "cupdrake": ("dragon", "pink"),
    "cursed-dagger": ("dagger", "shadow"),
    "daggerang": ("dagger", "stone"),
    "dancing-dragon": ("dragon", "teal"),
    "darksaber": ("blade", "shadow"),
    "death-scythe": ("scythe", "shadow"),
    "deerwood-guardian": ("leaf", "nature"),
    "djinn-lamp": ("lamp", "purple"),
    "double-axe": ("axe", "stone"),
    "dragon-claws": ("claw", "red"),
    "dragon-knight": ("dragon", "red"),
    "dragon-nest": ("nest", "red"),
    "eat-o-matic": ("gear", "orange"),
    "emerald-egg": ("egg", "green"),
    "emerald-whelp": ("dragon", "green"),
    "employee-uniform": ("armor", "blue"),
    "encyclopspedia-of-darkness": ("book", "shadow"),
    "enraged-phoenix": ("bird", "fire"),
    "falcon-blade": ("blade", "teal"),
    "fanfare": ("horn", "gold"),
    "fedora": ("hat", "brown"),
    "fire-pit": ("flame", "fire"),
    "flame": ("flame", "fire"),
    "flame-badge": ("badge", "fire"),
    "flame-whip": ("whip", "fire"),
    "flute": ("flute", "wood"),
    "forest-dragon": ("dragon", "nature"),
    "forging-hammer": ("hammer", "stone"),
    "fortuna-s-grace": ("bow", "gold"),
    "fortuna-s-hope": ("bow", "purple"),
    "friendly-fire": ("flame", "fire"),
    "frieren-s-guide-to-ice": ("book", "ice"),
    "frog-prince": ("frog", "nature"),
    "frozen-buckler": ("shield", "ice"),
    "frozen-flame": ("flame", "ice"),
    "furcifer-prime-subscription": ("card", "purple"),
    "generator": ("gear", "stone"),
    "gloves-of-power": ("glove", "red"),
    "gold-cube": ("cube", "gold"),
    "goobert": ("blob", "teal"),
    "goobling": ("blob", "green"),
    "harold-the-hateful-hat": ("hat", "shadow"),
    "heart-shield": ("shield", "love"),
    "hedgehog": ("blob", "brown"),
    "hero-longsword": ("blade", "holy"),
    "hero-shield": ("shield", "holy"),
    "hero-sword": ("blade", "holy"),
    "holy-armor": ("armor", "holy"),
    "holy-spear": ("spear", "holy"),
    "hungry-blade": ("blade", "blood"),
    "hyper-hedgehog": ("blob", "orange"),
    "hypercube": ("cube", "rainbow"),
    "ice-armor": ("armor", "ice"),
    "ice-dragon": ("dragon", "ice"),
    "impractically-large-bloodthorne": ("blade", "blood"),
    "impractically-large-greatsword": ("blade", "stone"),
    "improved-whetstone": ("star", "stone"),
    "jynx-staff": ("staff", "ice"),
    "jynx-torquilla": ("bird", "blue"),
    "king-goobert": ("blob", "gold"),
    "leaf-badge": ("badge", "nature"),
    "leather-bag": ("box", ""),
    "leather-boots": ("boot", "brown"),
    "light-goobert": ("blob", "holy"),
    "lightsaber": ("blade", "electric"),
    "lucky-clover": ("clover", "nature"),
    "mage-hat": ("wizardhat", "purple"),
    "magic-for-dummies": ("book", "purple"),
    "magitecc-armor": ("armor", "purple"),
    "manathirst": ("blade", "blood"),
    "maneki-neko": ("catblob", "gold"),
    "mecha-armor": ("armor", "stone"),
    "mecha-bat": ("bat", "stone"),
    "mega-clover": ("clover", "nature"),
    "mercury-elemental": ("blob", "stone"),
    "miss-fortune": ("star", "purple"),
    "molten-dagger": ("dagger", "fire"),
    "molten-greatsword": ("blade", "fire"),
    "molten-spear": ("spear", "fire"),
    "moon-armor": ("armor", "moon"),
    "moon-shield": ("shield", "moon"),
    "mr-struggles": ("star", "red"),
    "mrs-struggles": ("star", "pink"),
    "nature-chronicles-trees": ("book", "nature"),
    "nocturnal-lock-lifter": ("gear", ""),
    "null-blade": ("blade", "shadow"),
    "obsidian-dragon": ("dragon", "shadow"),
    "owl-spirit-companion": ("bird", "brown"),
    "pandamonium": ("panda", "black"),
    "panzer-dragon": ("dragon", ""),
    "paradise-birb": ("bird", "pink"),
    "phoenix": ("bird", "fire"),
    "pine-protector": ("shield", "nature"),
    "plastic-cube": ("cube", "pink"),
    "pocket-sand": ("mound", "yellow"),
    "poison-dagger": ("dagger", "poison"),
    "poison-goobert": ("blob", "poison"),
    "poison-spear": ("spear", "poison"),
    "pop": ("blob", "pink"),
    "power-puppy": ("paw", "red"),
    "prismatic-sword": ("blade", "rainbow"),
    "prismatic-wand": ("star", "rainbow"),
    "puzzle-badge": ("badge", "teal"),
    "puzzlebox": ("box", "teal"),
    "rainbow-badge": ("badge", "rainbow"),
    "rainbow-goobert-deathslushy-mansquisher": ("blob", "rainbow"),
    "rainbow-goobert-epicglob-uberviscous": ("blob", "rainbow"),
    "rainbow-goobert-fluffyloaf-prismacrust": ("blob", "rainbow"),
    "rainbow-goobert-gigabrocolomega": ("blob", "rainbow"),
    "rainbow-goobert-megasludge-alphapuddle": ("blob", "rainbow"),
    "rainbow-goobert-omegaooze-primeslime": ("blob", "rainbow"),
    "rainbow-goobert-omnicolor-sugargoo": ("blob", "rainbow"),
    "rat": ("paw", "stone"),
    "rat-chef": ("blob", "white"),
    "repeater": ("gear", "blue"),
    "resistor": ("resistor", "red"),
    "ripsaw-blade": ("blade", "stone"),
    "rope": ("ring", "wood"),
    "ruby-chonk": ("blob", "red"),
    "ruby-egg": ("egg", "red"),
    "ruby-whelp": ("dragon", "fire"),
    "sapphire-egg": ("egg", "blue"),
    "sapphire-whelp": ("dragon", "ice"),
    "scale": ("scale", "gold"),
    "scissorswords": ("scissors", "red"),
    "scripture-of-light": ("book", "holy"),
    "serpent-staff": ("staff", "poison"),
    "sewing-case": ("box", "pink"),
    "shaman-mask": ("mask", "wood"),
    "shell-totem": ("shell", "teal"),
    "shelly": ("turtle", "nature"),
    "shepherd-s-crook": ("crook", "wood"),
    "shortbow": ("bow", "wood"),
    "shovel": ("shovel", "wood"),
    "shovel-b01-3000": ("gear", "stone"),
    "sir-sand": ("mound", "yellow"),
    "skull-badge": ("badge", "pale"),
    "sloth": ("paw", "brown"),
    "snake": ("snake", "poison"),
    "snow-stick": ("staff", "ice"),
    "snowball": ("snowball", "pale"),
    "snowmaster": ("snowball", "ice"),
    "spectral-dagger": ("dagger", "pale"),
    "spiked-collar": ("collar", "stone"),
    "spiked-shield": ("shield", "stone"),
    "spiked-staff": ("staff", "stone"),
    "spiked-wall": ("shield", "stone"),
    "spirit-bells": ("bell", "gold"),
    "spring-loader": ("gear", "stone"),
    "squirrel": ("paw", "orange"),
    "squirrel-archer": ("bow", "brown"),
    "stable-recombobulator": ("gear", "teal"),
    "staff-of-fire": ("staff", "fire"),
    "staff-of-unhealing": ("staff", "shadow"),
    "steel-goobert": ("blob", "stone"),
    "stone": ("stone", "stone"),
    "stone-armor": ("armor", "stone"),
    "stone-golem": ("blob", "stone"),
    "stone-shoes": ("boot", "stone"),
    "storage-coffin": ("box", "shadow"),
    "stuff-throwinator": ("star", "orange"),
    "sun-armor": ("armor", "sun"),
    "sun-shield": ("shield", "sun"),
    "thor-s-hammer": ("hammer", ""),
    "thorn-whip": ("whip", "nature"),
    "thornbloom": ("flower", "pink"),
    "thunder-drake": ("dragon", "electric"),
    "tim": ("stone", "stone"),
    "toad": ("frog", "nature"),
    "toast-goobert": ("blob", "brown"),
    "turbo-shelly": ("turtle", "teal"),
    "turtle": ("turtle", "nature"),
    "tusk-piercer": ("spear", "pale"),
    "tusk-poker": ("spear", "pale"),
    "unsettling-presence": ("ghost", "pale"),
    "vampiric-armor": ("armor", "blood"),
    "very-long-spear": ("spear", "blue"),
    "villain-sword": ("blade", "shadow"),
    "vineweave-basket": ("basket", "nature"),
    "water-elemental": ("blob", "water"),
    "winged-boots": ("boot", "pale"),
    "wisdom-puppy": ("paw", "teal"),
    "wolpertinger": ("bird", "brown"),
}

RARITY_TILE = {
    # rarity: (tile fill, border, default motif ink, monogram ink)
    "common": ((226, 219, 198), (120, 110, 92), (46, 36, 82), (46, 36, 82)),
    "rare": ((52, 116, 176), (28, 74, 120), (255, 241, 207), (255, 241, 207)),
    "epic": ((132, 84, 200), (82, 46, 140), (255, 241, 207), (255, 241, 207)),
    "legendary": ((232, 180, 60), (150, 108, 26), (52, 36, 10), (52, 36, 10)),
}
ACCENTS = {
    "fire": (214, 84, 32), "ice": (64, 170, 220), "poison": (74, 160, 64),
    "blood": (178, 34, 52), "shadow": (74, 52, 110), "holy": (196, 152, 36),
    "nature": (66, 140, 66), "love": (220, 92, 140), "electric": (214, 168, 24),
    "stone": (110, 118, 132), "rainbow": (196, 96, 180), "moon": (150, 140, 200),
    "sun": (232, 168, 32), "wood": (150, 102, 52), "water": (48, 140, 200),
    "dark": (58, 48, 84), "gold": (196, 150, 32), "pale": (168, 168, 178),
    "orange": (222, 120, 36), "pink": (232, 130, 170), "purple": (140, 80, 200),
    "teal": (36, 160, 160), "red": (198, 48, 52), "green": (74, 160, 74),
    "blue": (52, 116, 200), "yellow": (214, 176, 32), "white": (232, 228, 216),
    "black": (44, 40, 58), "brown": (140, 92, 52),
}


def tile_and_ink(rarity, accent):
    fill, border, ink, mono_ink = RARITY_TILE.get(rarity, RARITY_TILE["common"])
    if accent in ACCENTS:
        ink = ACCENTS[accent]
        # keep yellow/white accents readable on the pale common tile
        if rarity == "common" and accent in ("yellow", "white", "sun", "holy", "electric", "gold"):
            ink = (150, 116, 24) if accent != "white" else (128, 128, 138)
    return fill, border, ink, mono_ink


def star_points(cx, cy, r_out, r_in, n=4, rot=-90):
    pts = []
    import math
    for i in range(2 * n):
        r = r_out if i % 2 == 0 else r_in
        a = math.radians(rot + i * 180 / n)
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def octagon(cx, cy, r):
    import math
    return [(cx + r * math.cos(math.radians(22.5 + 45 * i)),
             cy + r * math.sin(math.radians(22.5 + 45 * i))) for i in range(8)]


def draw_motif(d, motif, ink, tile):
    """Draw the motif centred near (64, 56); ink = main colour, tile = bg."""
    W = 6
    if motif == "blade":
        d.polygon([(64, 12), (73, 26), (70, 60), (58, 60), (55, 26)], fill=ink)
        d.rectangle([46, 60, 82, 68], fill=ink)
        d.rectangle([60, 68, 68, 88], fill=ink)
        d.ellipse([58, 86, 70, 98], fill=ink)
    elif motif == "dagger":
        d.polygon([(64, 20), (71, 32), (69, 56), (59, 56), (57, 32)], fill=ink)
        d.rectangle([50, 56, 78, 63], fill=ink)
        d.line([(64, 63), (64, 82)], fill=ink, width=W)
        d.ellipse([59, 80, 69, 90], fill=ink)
    elif motif == "spear":
        d.line([(36, 94), (80, 30)], fill=ink, width=W)
        d.polygon([(80, 30), (94, 12), (88, 38)], fill=ink)
        d.line([(52, 78), (76, 54)], fill=ink, width=4)
    elif motif == "bow":
        d.arc([34, 14, 98, 98], start=55, end=305, fill=ink, width=W)
        d.line([(52, 20), (52, 92)], fill=tile, width=3)
        d.line([(52, 56), (92, 56)], fill=ink, width=4)
        d.polygon([(92, 56), (82, 50), (82, 62)], fill=ink)
    elif motif == "hammer":
        d.rectangle([38, 20, 90, 46], fill=ink)
        d.rectangle([59, 46, 69, 96], fill=ink)
        d.rectangle([44, 26, 84, 32], fill=tile)
    elif motif == "axe":
        d.line([(40, 94), (74, 30)], fill=ink, width=7)
        d.polygon([(56, 16), (90, 28), (86, 54), (58, 44)], fill=ink)
        d.polygon([(58, 44), (86, 54), (62, 58)], fill=tile)
    elif motif == "staff":
        d.line([(64, 30), (64, 102)], fill=ink, width=W)
        d.ellipse([50, 10, 78, 38], fill=ink)
        d.ellipse([58, 18, 70, 30], fill=tile)
        d.line([(48, 22), (38, 12)], fill=ink, width=4)
        d.line([(80, 22), (90, 12)], fill=ink, width=4)
    elif motif == "wand":
        d.line([(38, 92), (76, 36)], fill=ink, width=5)
        d.polygon(star_points(82, 28, 16, 6), fill=ink)
    elif motif == "whip":
        d.line([(30, 90), (40, 62), (62, 66), (74, 48), (90, 30)], fill=ink, width=5, joint="curve")
        d.rectangle([24, 84, 36, 96], fill=ink)
    elif motif == "claw":
        for dx in (-18, 0, 18):
            d.polygon([(64 + dx, 88), (58 + dx, 44), (66 + dx, 24), (72 + dx, 46)], fill=ink)
        d.ellipse([44, 80, 84, 98], fill=ink)
    elif motif == "scythe":
        d.line([(38, 98), (66, 30)], fill=ink, width=W)
        d.polygon([(56, 16), (96, 20), (94, 36), (70, 46), (58, 34), (54, 24)], fill=ink)
        d.polygon([(64, 28), (88, 30), (68, 40)], fill=tile)
    elif motif == "shield":
        d.polygon([(40, 22), (88, 22), (88, 56), (64, 90), (40, 56)], outline=ink, width=W)
        d.line([(64, 22), (64, 90)], fill=ink, width=4)
        d.line([(40, 40), (88, 40)], fill=ink, width=4)
    elif motif == "armor":
        d.polygon([(44, 24), (84, 24), (92, 60), (78, 90), (50, 90), (36, 60)], outline=ink, width=W)
        d.arc([54, 18, 74, 38], start=0, end=180, fill=ink, width=4)
        d.line([(48, 58), (80, 58)], fill=ink, width=4)
    elif motif == "hat":
        d.pieslice([42, 22, 86, 66], start=180, end=360, fill=ink)
        d.rectangle([30, 62, 98, 72], fill=ink)
    elif motif == "wizardhat":
        d.polygon([(64, 10), (86, 64), (42, 64)], fill=ink)
        d.polygon([(64, 10), (78, 30), (70, 34), (64, 22)], fill=tile)
        d.rectangle([30, 62, 98, 72], fill=ink)
    elif motif == "boot":
        d.polygon([(52, 14), (72, 14), (72, 62), (94, 76), (94, 94), (52, 94)], fill=ink)
    elif motif == "glove":
        d.polygon([(48, 94), (48, 44), (54, 26), (74, 26), (80, 44), (80, 94)], fill=ink)
        d.ellipse([74, 52, 90, 72], fill=ink)
        d.rectangle([46, 86, 82, 96], fill=tile)
    elif motif == "book":
        d.rectangle([42, 16, 88, 94], outline=ink, width=W)
        d.line([(52, 16), (52, 94)], fill=ink, width=4)
        for y in (34, 48, 62, 76):
            d.line([(60, y), (80, y)], fill=ink, width=3)
    elif motif == "gem":
        d.polygon([(64, 16), (88, 42), (64, 98), (40, 42)], outline=ink, width=W)
        d.line([(40, 42), (88, 42)], fill=ink, width=4)
        d.line([(64, 16), (64, 42)], fill=ink, width=3)
    elif motif == "crystal":
        d.polygon([(52, 20), (64, 44), (58, 94), (44, 60)], fill=ink)
        d.polygon([(72, 30), (86, 52), (78, 94), (66, 58)], fill=ink)
        d.polygon([(36, 52), (46, 66), (40, 94), (30, 70)], fill=ink)
    elif motif == "egg":
        d.ellipse([46, 18, 82, 94], outline=ink, width=W)
        d.line([(48, 58), (60, 50), (70, 60), (80, 52)], fill=ink, width=3)
    elif motif == "blob":
        d.ellipse([32, 40, 96, 94], fill=ink)
        d.ellipse([52, 60, 60, 70], fill=tile)
        d.ellipse([70, 60, 78, 70], fill=tile)
        d.arc([56, 68, 74, 84], start=15, end=165, fill=tile, width=3)
    elif motif == "ghost":
        d.polygon([(38, 92), (38, 48), (48, 30), (80, 30), (90, 48), (90, 92),
                   (80, 92), (80, 82), (70, 92), (60, 82), (50, 92), (38, 92)], fill=ink)
        d.ellipse([52, 54, 60, 66], fill=tile)
        d.ellipse([70, 54, 78, 66], fill=tile)
    elif motif == "catblob":
        d.polygon([(40, 44), (46, 22), (58, 38)], fill=ink)
        d.polygon([(88, 44), (82, 22), (70, 38)], fill=ink)
        d.ellipse([34, 36, 94, 94], fill=ink)
        d.ellipse([52, 60, 60, 70], fill=tile)
        d.ellipse([70, 60, 78, 70], fill=tile)
    elif motif == "panda":
        d.ellipse([36, 28, 56, 48], fill=ink)
        d.ellipse([74, 28, 94, 48], fill=ink)
        d.ellipse([34, 34, 96, 94], fill=ink)
        d.ellipse([44, 42, 88, 86], fill=(245, 242, 235))
        d.ellipse([50, 56, 60, 68], fill=ink)
        d.ellipse([70, 56, 80, 68], fill=ink)
    elif motif == "paw":
        d.ellipse([44, 50, 84, 88], fill=ink)
        for cx, cy in ((40, 44), (56, 34), (72, 34), (88, 44)):
            d.ellipse([cx - 8, cy - 10, cx + 8, cy + 10], fill=ink)
    elif motif == "feather":
        d.polygon([(38, 92), (72, 22), (88, 26), (56, 94)], fill=ink)
        d.line([(44, 86), (76, 30)], fill=tile, width=3)
    elif motif == "leaf":
        d.polygon([(34, 86), (44, 44), (70, 26), (92, 30), (84, 66), (56, 88)], fill=ink)
        d.line([(40, 84), (82, 38)], fill=tile, width=3)
    elif motif == "flower":
        import math
        for k in range(5):
            a = math.radians(-90 + 72 * k)
            cx, cy = 64 + 16 * math.cos(a), 44 + 16 * math.sin(a)
            d.ellipse([cx - 11, cy - 11, cx + 11, cy + 11], fill=ink)
        d.ellipse([58, 38, 70, 50], fill=tile)
        d.line([(64, 56), (64, 92)], fill=ink, width=4)
        d.ellipse([64, 66, 82, 78], fill=ink)
    elif motif == "flame":
        d.polygon([(64, 10), (78, 38), (84, 58), (76, 84), (64, 92), (50, 84),
                   (44, 58), (52, 40), (58, 30)], fill=ink)
    elif motif == "star":
        d.polygon(star_points(64, 54, 38, 15), fill=ink)
    elif motif == "bell":
        d.polygon([(48, 90), (50, 40), (58, 28), (70, 28), (78, 40), (80, 90)], fill=ink)
        d.ellipse([57, 88, 71, 102], fill=ink)
        d.ellipse([60, 18, 68, 28], fill=ink)
    elif motif == "mask":
        d.ellipse([42, 20, 86, 92], outline=ink, width=W)
        d.ellipse([52, 48, 62, 58], fill=ink)
        d.ellipse([68, 48, 78, 58], fill=ink)
        d.line([(56, 74), (72, 74)], fill=ink, width=3)
    elif motif == "gear":
        d.polygon(octagon(64, 54, 34), fill=ink)
        d.ellipse([54, 44, 74, 64], fill=tile)
    elif motif == "cube":
        d.polygon([(64, 18), (92, 34), (64, 50), (36, 34)], fill=ink)
        d.polygon([(36, 34), (64, 50), (64, 94), (36, 78)], fill=ink)
        d.polygon([(64, 50), (92, 34), (92, 78), (64, 94)], fill=tile, outline=ink, width=3)
    elif motif == "card":
        d.rounded_rectangle([30, 26, 76, 92], radius=8, outline=ink, width=W)
        d.rounded_rectangle([52, 34, 98, 100], radius=8, outline=ink, width=W)
    elif motif == "box":
        d.rectangle([34, 44, 94, 92], outline=ink, width=W)
        d.rectangle([30, 30, 98, 46], fill=ink)
        d.line([(64, 30), (64, 92)], fill=tile, width=4)
    elif motif == "basket":
        d.polygon([(36, 46), (92, 46), (82, 92), (46, 92)], outline=ink, width=W)
        d.line([(42, 62), (86, 62)], fill=ink, width=3)
        d.line([(46, 78), (82, 78)], fill=ink, width=3)
        d.arc([46, 18, 82, 52], start=180, end=360, fill=ink, width=4)
    elif motif == "mirror":
        d.rectangle([40, 14, 88, 94], outline=ink, width=W)
        d.ellipse([48, 24, 80, 62], outline=ink, width=4)
        d.line([(54, 54), (70, 34)], fill=ink, width=3)
    elif motif == "lamp":
        d.polygon([(26, 68), (46, 56), (78, 52), (94, 64), (82, 82), (44, 84)], fill=ink)
        d.ellipse([60, 42, 70, 54], fill=ink)
        d.arc([52, 30, 78, 58], start=180, end=360, fill=ink, width=4)
    elif motif == "banner":
        d.line([(44, 14), (44, 98)], fill=ink, width=W)
        d.polygon([(44, 18), (90, 28), (44, 44)], fill=ink)
    elif motif == "shell":
        for r in (34, 24, 15, 8):
            d.ellipse([64 - r, 56 - r, 64 + r, 56 + r], outline=ink, width=4)
    elif motif == "nest":
        d.pieslice([32, 44, 96, 96], start=0, end=180, fill=ink)
        d.ellipse([54, 30, 74, 58], outline=ink, width=4)
    elif motif == "anvil":
        d.polygon([(28, 38), (100, 38), (84, 56), (70, 56), (70, 74), (86, 74),
                   (86, 90), (42, 90), (42, 74), (58, 74), (58, 56), (44, 56)], fill=ink)
    elif motif == "battery":
        d.rectangle([32, 40, 88, 80], outline=ink, width=W)
        d.rectangle([88, 52, 98, 68], fill=ink)
        d.polygon([(66, 46), (52, 64), (62, 64), (56, 78), (74, 58), (64, 58)], fill=ink)
    elif motif == "coil":
        for r in (32, 22, 12):
            d.ellipse([64 - r, 56 - r, 64 + r, 56 + r], outline=ink, width=4)
    elif motif == "resistor":
        pts = [(24, 56), (40, 56), (48, 36), (64, 76), (80, 36), (88, 56), (104, 56)]
        d.line(pts, fill=ink, width=6, joint="curve")
    elif motif == "board":
        for i in range(4):
            for j in range(4):
                if (i + j) % 2 == 0:
                    d.rectangle([36 + i * 14, 28 + j * 14, 50 + i * 14, 42 + j * 14], fill=ink)
                else:
                    d.rectangle([36 + i * 14, 28 + j * 14, 50 + i * 14, 42 + j * 14], outline=ink, width=2)
    elif motif == "mushroom":
        d.pieslice([30, 24, 98, 78], start=180, end=360, fill=ink)
        d.rectangle([54, 60, 74, 92], fill=ink)
        for cx, cy in ((48, 40), (68, 32), (82, 46)):
            d.ellipse([cx - 5, cy - 4, cx + 5, cy + 4], fill=tile)
    elif motif == "stone":
        d.polygon([(36, 70), (42, 38), (64, 26), (88, 38), (92, 70), (72, 90), (46, 88)], fill=ink)
    elif motif == "crown":
        d.polygon([(36, 76), (40, 38), (54, 56), (64, 34), (74, 56), (88, 38), (92, 76)], fill=ink)
        d.rectangle([36, 76, 92, 88], fill=ink)
    elif motif == "amulet":
        d.arc([40, 8, 88, 56], start=10, end=170, fill=ink, width=4)
        d.polygon([(64, 48), (80, 68), (64, 98), (48, 68)], fill=ink)
    elif motif == "badge":
        d.ellipse([36, 24, 92, 80], outline=ink, width=W)
        d.polygon(star_points(64, 52, 16, 7), fill=ink)
        d.polygon([(54, 78), (74, 78), (68, 98), (60, 98)], fill=ink)
    elif motif == "collar":
        d.arc([36, 24, 92, 84], start=15, end=165, fill=ink, width=10)
        d.ellipse([56, 66, 72, 82], fill=ink)
    elif motif == "berries":
        for cx, cy in ((48, 62), (64, 56), (80, 62), (56, 76), (72, 76)):
            d.ellipse([cx - 11, cy - 11, cx + 11, cy + 11], fill=ink)
        d.polygon([(64, 44), (72, 26), (84, 30), (74, 46)], fill=ink)
    elif motif == "snowball":
        d.ellipse([40, 34, 88, 82], outline=ink, width=W)
        d.polygon(star_points(72, 44, 10, 4), fill=ink)
    elif motif == "mound":
        d.polygon([(28, 88), (64, 42), (100, 88)], fill=ink)
        for cx, cy in ((52, 74), (68, 80), (60, 64)):
            d.ellipse([cx - 3, cy - 3, cx + 3, cy + 3], fill=tile)
    elif motif == "ring":
        d.ellipse([38, 28, 90, 84], outline=ink, width=7)
    elif motif == "scale":
        d.line([(64, 22), (64, 88)], fill=ink, width=5)
        d.line([(34, 30), (94, 30)], fill=ink, width=5)
        for x in (38, 90):
            d.line([(x, 30), (x - 10, 54)], fill=ink, width=3)
            d.line([(x, 30), (x + 10, 54)], fill=ink, width=3)
            d.polygon([(x - 14, 54), (x + 14, 54), (x, 66)], fill=ink)
        d.line([(48, 92), (80, 92)], fill=ink, width=5)
    elif motif == "crook":
        d.line([(56, 98), (56, 44)], fill=ink, width=7)
        d.arc([56, 14, 92, 52], start=270, end=180, fill=ink, width=7)
    elif motif == "flute":
        d.polygon([(34, 84), (78, 28), (88, 38), (46, 92)], fill=ink)
        for t in (0.35, 0.5, 0.65):
            cx, cy = 34 + 44 * t, 84 - 56 * t
            d.ellipse([cx - 3, cy - 3, cx + 3, cy + 3], fill=tile)
    elif motif == "horn":
        d.polygon([(30, 44), (88, 28), (88, 78), (32, 62)], fill=ink)
        d.line([(26, 48), (26, 60)], fill=ink, width=6)
    elif motif == "frog":
        d.ellipse([34, 44, 94, 90], fill=ink)
        d.ellipse([46, 30, 62, 48], fill=ink)
        d.ellipse([68, 30, 84, 48], fill=ink)
        d.ellipse([51, 35, 58, 43], fill=tile)
        d.ellipse([73, 35, 80, 43], fill=tile)
    elif motif == "turtle":
        d.pieslice([30, 34, 84, 84], start=180, end=360, fill=ink)
        d.ellipse([80, 48, 100, 68], fill=ink)
        d.line([(40, 84), (88, 84)], fill=ink, width=5)
    elif motif == "bird":
        d.ellipse([38, 42, 84, 82], fill=ink)
        d.ellipse([66, 24, 92, 52], fill=ink)
        d.polygon([(90, 36), (104, 42), (90, 48)], fill=ink)
        d.polygon([(42, 66), (64, 74), (44, 84)], fill=tile)
        d.line([(56, 82), (52, 96)], fill=ink, width=4)
        d.line([(68, 82), (68, 96)], fill=ink, width=4)
    elif motif == "bat":
        d.polygon([(64, 40), (40, 22), (44, 52), (28, 62), (50, 66), (64, 58)], fill=ink)
        d.polygon([(64, 40), (88, 22), (84, 52), (100, 62), (78, 66), (64, 58)], fill=ink)
        d.ellipse([54, 44, 74, 74], fill=ink)
        d.polygon([(56, 46), (60, 36), (64, 46)], fill=tile)
        d.polygon([(72, 46), (68, 36), (64, 46)], fill=tile)
    elif motif == "snake":
        d.line([(32, 84), (52, 64), (76, 72), (88, 48)], fill=ink, width=9, joint="curve")
        d.ellipse([80, 32, 100, 52], fill=ink)
        d.line([(98, 40), (108, 34)], fill=ink, width=3)
        d.line([(98, 42), (108, 46)], fill=ink, width=3)
    elif motif == "saw":
        d.rectangle([28, 40, 82, 62], fill=ink)
        for x in range(30, 82, 10):
            d.polygon([(x, 62), (x + 10, 62), (x + 5, 74)], fill=ink)
        d.rectangle([76, 34, 96, 52], outline=ink, width=5)
    elif motif == "scissors":
        d.line([(42, 24), (78, 78)], fill=ink, width=6)
        d.line([(86, 24), (50, 78)], fill=ink, width=6)
        d.ellipse([36, 74, 54, 92], outline=ink, width=5)
        d.ellipse([74, 74, 92, 92], outline=ink, width=5)
    elif motif == "broom":
        d.line([(66, 16), (52, 62)], fill=ink, width=6)
        for dx in (-16, -8, 0, 8, 16):
            d.line([(52, 60), (52 + dx, 94)], fill=ink, width=4)
    elif motif == "shovel":
        d.line([(58, 16), (58, 56)], fill=ink, width=6)
        d.polygon([(44, 56), (72, 56), (70, 84), (58, 96), (46, 84)], fill=ink)
    elif motif == "dragon":
        # curled body (thick curve), raised wing, head with snout and horn
        d.polygon([(50, 62), (42, 24), (72, 40), (66, 64)], fill=ink)
        d.line([(26, 84), (44, 72), (62, 76), (74, 60), (82, 44)], fill=ink, width=11, joint="curve")
        d.polygon([(26, 84), (14, 92), (28, 74)], fill=ink)
        d.ellipse([72, 26, 95, 50], fill=ink)
        d.polygon([(92, 34), (106, 41), (92, 48)], fill=ink)
        d.polygon([(80, 28), (88, 14), (90, 30)], fill=ink)
        d.ellipse([84, 34, 88, 39], fill=tile)
        d.line([(52, 74), (48, 88)], fill=ink, width=5)
        d.line([(68, 72), (68, 86)], fill=ink, width=5)
    elif motif == "clover":
        for cx, cy in ((52, 40), (76, 40), (64, 56)):
            d.ellipse([cx - 13, cy - 12, cx + 13, cy + 12], fill=ink)
        d.line([(64, 62), (56, 92)], fill=ink, width=5)
    elif motif == "heart":
        d.ellipse([38, 28, 64, 54], fill=ink)
        d.ellipse([64, 28, 90, 54], fill=ink)
        d.polygon([(38, 44), (90, 44), (64, 92)], fill=ink)
    else:  # generic star fallback motif
        d.polygon(star_points(64, 54, 36, 14), fill=ink)


def load_def_meta():
    text = ITEMS_JS.read_text(encoding="utf-8")
    meta = {}
    for m in re.finditer(r'\{\s*"id"\s*:\s*"([^"]+)"', text):
        pass
    # def object starts: `{ id: "x",` (originals) or `{"id":"x",` (expansion)
    for m in re.finditer(r'\{\s*"?id"?\s*:\s*"([^"]+)"(.*?)(?=\n\s*\{|\n\s*\]|\Z)', text, re.S):
        body = m.group(2)[:4000]
        icon_m = re.search(r'"?icon"?\s*:\s*"([^"]*)"', body)
        rar_m = re.search(r'"?rarity"?\s*:\s*"([^"]*)"', body)
        if icon_m:
            meta[m.group(1)] = (rar_m.group(1) if rar_m else "common", icon_m.group(1))
    return meta


def monogram_for(def_id, icon):
    if icon and re.fullmatch(r"[A-Za-z]{1,3}", icon):
        return icon.upper()
    words = [w for w in re.split(r"[^A-Za-z]+", def_id) if w]
    return "".join(w[0] for w in words)[:3].upper() or "IT"


def generate(def_id, motif, accent, meta):
    rarity, icon = meta.get(def_id, ("common", ""))
    tile, border, ink, mono_ink = tile_and_ink(rarity, accent)
    im = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([6, 6, SIZE - 7, SIZE - 7], radius=26, fill=tile + (255,), outline=border + (255,), width=3)
    draw_motif(d, motif, ink, tile)
    mono = monogram_for(def_id, icon)
    try:
        font = ImageFont.load_default(size=30)
    except TypeError:
        font = ImageFont.load_default()
    d.text((SIZE // 2, 100), mono, font=font, fill=mono_ink + (255,), anchor="mm")
    out = OUT_DIR / f"{def_id}.png"
    im.save(out)
    return out


def main():
    meta = load_def_meta()
    missing = [d for d in FALLBACKS if d not in meta]
    if missing:
        print("WARNING: fallback ids not found in items.js:", missing, file=sys.stderr)
    for def_id, (motif, accent) in sorted(FALLBACKS.items()):
        generate(def_id, motif, accent, meta)
    print(f"generated {len(FALLBACKS)} fallback icons -> {OUT_DIR}")


if __name__ == "__main__":
    main()
