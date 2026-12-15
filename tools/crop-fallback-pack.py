#!/usr/bin/env python3
"""Replace remaining GENERATED fallback item art with licence-verified sprites
from fallback-assets-packs.zip (umbrella bundle of 10 itch.io sub-packs).

Licence audit (read in-zip, 2026-12-16):
- Nasha's Cozy Pets Pack: commercial use + modify, no credit required -> SHIP
- DogPack (creedey): commercial use + modify, no standalone redistribution -> SHIP
- Pixel Animals Pack (pulsarcp): CC0 -> SHIP
- Free Pets Pack (Frakassets): CC BY 4.0, credit "Frakassets" required -> SHIP (credited)
- Cozy Critters Free (voxmill): commercial use + modify, no credit required -> SHIP (audited, unused below except none)
- Slime Essentials (Sprite Kitchen): no licence in zip README; store page grants
  personal+commercial use and colour modification, credit appreciated -> SHIP (store-page basis)
- Slime Monster (Adriano Verissimo): personal+commercial use, no redistribution ->
  audited, UNUSED (no explicit modify grant; other slime packs cover the blobs)
- Creature & Pet Starter Free (JustaDev101): commercial use + modify -> SHIP
- Pixel Farm Animals Sprites (reodesuxz): commercial use + modify, no credit required -> SHIP
- Pond Life Sprites Pack (bobkingg): CC0 per LICENSE-CC0.txt + README -> SHIP

Transforms marked mono #rrggbb are luminance-preserving monochrome recolours.
Run from repo root:  python tools/crop-fallback-pack.py [umbrella-zip]
Output: public/assets/items/<defId>.png (128px longest side) and
public/assets/enemies/wild-boar.png (256px longest side, bonus enemy).
"""
import io, json, pathlib, sys, zipfile
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
UMBRELLA = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "fallback-assets-packs.zip"
ITEMS_OUT = ROOT / "public" / "assets" / "items"
ENEMIES_OUT = ROOT / "public" / "assets" / "enemies"

# umbrella entry -> pack key
PACKS = {
    "nasha": "nashas-cozy-pets-pack/nashas_cozy_pets_pack_v1.0.zip",
    "dogs": "free-32x32-pixel-art-pet-pack-dogs/DogPack.zip",
    "pulsar": "free-pixel-art-animals-birds/pixel_animals_pack.zip",
    "frak": "free-pets-pack/free_pets_pack_frakassets.zip",
    "cozy": "cozy-critters-free/Voxmill_Cozy_Critters_Free_v1.0.zip",
    "slimeess": "slime-essentials-free-animated-pixel-art-enemy-pack/slime_essentials_4_slimes_v1.zip",
    "slimemonster": "slime-monster-pixel-art/slime-monster.zip",
    "creature": "creature-pet-starter-free/Creature-Pet-Starter-FREE.zip",
    "farm": "free-pixel-farm-animals-sprites-32x32/Pixel_Farm_Animals_Sprites_v1.0.zip",
    "pond": "pond-life-sprites-pack-frog-duck-turtle-pixel-animals/pond-life-sprites-pack.zip",
}

def open_packs():
    outer = zipfile.ZipFile(UMBRELLA)
    packs = {}
    for key, entry in PACKS.items():
        packs[key] = zipfile.ZipFile(io.BytesIO(outer.read(entry)))
    return packs

def read_img(packs, key, subpath):
    data = packs[key].read(subpath)
    return Image.open(io.BytesIO(data)).convert("RGBA")

def mono(img, hexcol):
    rgb = tuple(int(hexcol[i:i+2], 16) for i in (1, 3, 5))
    out = img.copy()
    px = out.load()
    w, h = out.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255.0
            px[x, y] = (round(rgb[0] * lum), round(rgb[1] * lum), round(rgb[2] * lum), a)
    return out

def hue_shift(img, degrees, sat=1.0, val=1.0):
    import colorsys
    out = img.copy()
    px = out.load()
    w, h = out.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            hh, ss, vv = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            hh = (hh + degrees / 360.0) % 1.0
            ss = min(1.0, ss * sat)
            vv = min(1.0, vv * val)
            rr, gg, bb = colorsys.hsv_to_rgb(hh, ss, vv)
            px[x, y] = (round(rr * 255), round(gg * 255), round(bb * 255), a)
    return out

def trim_resize(img, target=128):
    bbox = img.getbbox()
    if bbox:
        img = img.crop(bbox)
    w, h = img.size
    scale = target / max(w, h)
    nw, nh = max(1, round(w * scale)), max(1, round(h * scale))
    if (nw, nh) != (w, h):
        img = img.resize((nw, nh), Image.NEAREST)
    return img

def frak_idle_south(packs, animal):
    """First Idle_South frame (32px scroller), lit + shine composited."""
    z = packs["frak"]
    js = json.loads(z.read(f"free_pets_pack_frakassets/{animal}/{animal}_32px_scroller.json"))
    frame = next(f for f in js["frames"] if f["filename"].endswith("_Idle_South_00.png"))
    fr = frame["frame"]
    box = (fr["x"], fr["y"], fr["x"] + fr["w"], fr["y"] + fr["h"])
    lit = read_img(packs, "frak", f"free_pets_pack_frakassets/{animal}/{animal}_32px_scroller_outline_lit.png").crop(box)
    shine = read_img(packs, "frak", f"free_pets_pack_frakassets/{animal}/{animal}_32px_scroller_outline_shine.png").crop(box)
    lit.alpha_composite(shine)
    return lit, f"Idle_South_00 rect x={box[0]} y={box[1]} {fr['w']}x{fr['h']}"

CR = "Creature_Pet_Starter_FREE_v1.0/Sizes/32px/Static"
# (defId, pack, subpath-or-special, mono-or-None, note)
MAPPING = [
    ("acorn-collar", "creature", f"{CR}/accessories/acc_collar_red.png", "#8a5a2b", "collar recoloured wood-brown"),
    ("amethyst-egg", "creature", f"{CR}/creature_eggs/dragon_gray_egg.png", "#8a5fd0", "egg recoloured amethyst purple"),
    ("armored-courage-puppy", "nasha", "sprites/dogs/shiba_inu.png", None, "shiba inu (Akamaru)"),
    ("armored-power-puppy", "dogs", "DogPack/sprites/sprite20.png", None, "grey sitting dog"),
    ("armored-wisdom-puppy", "dogs", "DogPack/sprites/sprite28.png", None, "blue-grey dog"),
    ("blue-sage-collar", "creature", f"{CR}/accessories/acc_collar_red.png", "#3a6fd0", "collar recoloured blue"),
    ("blueberries", "creature", f"{CR}/food/food_berries.png", "#6a9ae8", "berries recoloured blue"),
    ("broccoli-goobert", "creature", f"{CR}/creatures_adult/slime_orange_adult.png", "hue:+110", "slime hue-rotated orange->green"),
    ("carrot-goobert", "creature", f"{CR}/creatures_adult/slime_orange_adult.png", None, "orange slime as-is"),
    ("cheese-goobert", "creature", f"{CR}/creatures_adult/slime_orange_adult.png", "hue:+45", "slime hue-rotated orange->yellow"),
    ("chili-goobert", "slimeess", "assets/animations/fire_slime/idle/fire_slime_idle_00.png", None, "fire slime idle_00 as-is"),
    ("courage-puppy", "nasha", "sprites/dogs/corgi_sitting.png", None, "corgi sitting (Ein)"),
    ("crow", "creature", f"{CR}/creatures_adult/bird_gray_adult.png", "#23202e", "grey bird recoloured near-black"),
    ("dragon-knight", "creature", f"{CR}/creatures_adult/dragon_gray_adult.png", "#b03a34", "grey dragon recoloured red"),
    ("dragon-nest", "creature", f"{CR}/habitats/habitat_nest_blue.png", "#9e4a2f", "nest recoloured red-brown"),
    ("emerald-egg", "creature", f"{CR}/creature_eggs/frog_black_egg.png", "#4fd06a", "egg recoloured emerald green"),
    ("frog-prince", "pond", "sprites/frog_walk_1.png", None, "pond frog walk_1 as-is"),
    ("goobling", "slimeess", "assets/animations/green_slime/idle/green_slime_idle_00.png", None, "green slime idle_00 as-is"),
    ("hedgehog", "frak", "hedgehog-brown", None, "FRAK_SPECIAL"),
    ("hyper-hedgehog", "frak", "hedgehog-brown", "#d97a2e", "FRAK_SPECIAL recoloured orange"),
    ("jynx-torquilla", "creature", f"{CR}/creatures_young/bird_gray_baby.png", "#8a7a52", "baby bird recoloured mottled brown"),
    ("king-goobert", "creature", f"{CR}/creatures_adult/slime_orange_adult.png", "#c9972f", "CROWN_SPECIAL slime gold + crown"),
    ("mage-hat", "creature", f"{CR}/accessories/acc_witch_purple.png", None, "purple witch/wizard hat as-is"),
    ("mecha-bat", "pulsar", "pixel_animals_pack/frames/bat_idle_0.png", "#8b939c", "bat recoloured steel grey"),
    ("paradise-birb", "farm", "PNG/32x32/poultry/duck_white.png", "#e87aa8", "white duck recoloured pink"),
    ("poison-goobert", "slimeess", "assets/animations/poison_slime/idle/poison_slime_idle_00.png", None, "poison slime idle_00 as-is"),
    ("power-puppy", "dogs", "DogPack/sprites/sprite29.png", None, "tan dog"),
    ("rat", "farm", "PNG/32x32/critters/mouse.png", None, "mouse as-is (rat)"),
    ("rope", "nasha", "sprites/toys_accessories/knotted_rope_tug_toy.png", None, "knotted rope tug toy as-is"),
    ("ruby-chonk", "creature", f"{CR}/creatures_adult/slime_orange_adult.png", "hue:-35", "slime hue-rotated orange->red"),
    ("ruby-egg", "creature", f"{CR}/creature_eggs/slime_orange_egg.png", "#c02a3a", "egg recoloured ruby red"),
    ("sapphire-egg", "creature", f"{CR}/creature_eggs/fish_blue_egg.png", "#3a7fd0", "egg recoloured sapphire blue"),
    ("shelly", "pulsar", "pixel_animals_pack/frames/turtle_idle_0.png", None, "turtle idle_0 as-is"),
    ("spiked-collar", "creature", f"{CR}/accessories/acc_collar_red.png", "#7a7f8a", "collar recoloured stone grey"),
    ("spirit-bells", "creature", f"{CR}/accessories/acc_bell_blue.png", "#c9972f", "bell recoloured gold"),
    ("toad", "pulsar", "pixel_animals_pack/frames/frog_idle_0.png", "#5a7a3a", "frog recoloured darker olive (toad)"),
    ("toast-goobert", "creature", f"{CR}/creatures_adult/slime_orange_adult.png", "hue:-30,sat0.45,val0.55", "slime hue-rotated and darkened to toast brown"),
    ("turbo-shelly", "pond", "sprites/turtle_walk_1.png", "#2fa8a0", "pond turtle recoloured teal"),
    ("turtle", "pond", "sprites/turtle_walk_1.png", None, "pond turtle walk_1 as-is"),
    ("wisdom-puppy", "dogs", "DogPack/sprites/sprite30.png", None, "blue-teal dog"),
    # trials reviewed visually before keeping (appended only if kept):
    ("pandamonium", "creature", f"{CR}/creatures_adult/bear_black_adult.png", "#e8e0d0", "TRIAL panda mono light"),
    ("fedora", "creature", f"{CR}/accessories/acc_tophat_blue.png", "#6b4a2a", "TRIAL tophat recoloured brown"),
]

def main():
    packs = open_packs()
    done = []
    for def_id, key, sub, mono_hex, note in MAPPING:
        if note.startswith("TRIAL"):
            continue
        if sub == "hedgehog-brown":
            img, coords = frak_idle_south(packs, "hedgehog-brown")
            note = f"{coords}; lit+shine composite"
        else:
            img = read_img(packs, key, sub)
        if mono_hex and mono_hex.startswith("hue"):
            spec = mono_hex[4:]
            deg = float(spec.split(",")[0])
            kw = {}
            for part in spec.split(",")[1:]:
                if part.startswith("sat"): kw["sat"] = float(part[3:])
                if part.startswith("val"): kw["val"] = float(part[3:])
            img = hue_shift(img, deg, **kw)
        elif mono_hex:
            img = mono(img, mono_hex)
        if note.startswith("CROWN_SPECIAL"):
            crown = read_img(packs, "creature", f"{CR}/accessories/acc_crown_green.png")
            crown = mono(crown, "#c9972f")
            cb = crown.getbbox()
            if cb: crown = crown.crop(cb)
            bb = img.getbbox()
            if bb: img = img.crop(bb)
            cw = max(8, img.width * 55 // 100)
            crown = crown.resize((cw, max(1, round(crown.height * cw / crown.width))), Image.NEAREST)
            canvas = Image.new("RGBA", (img.width, img.height + crown.height // 2), (0, 0, 0, 0))
            canvas.alpha_composite(img, (0, crown.height // 2))
            canvas.alpha_composite(crown, ((img.width - cw) // 2, 0))
            img = canvas
            note = "gold slime + gold crown composited on top"
        out = trim_resize(img, 128)
        out.save(ITEMS_OUT / f"{def_id}.png")
        done.append((def_id, key, sub, mono_hex, note))
        print(f"{def_id}: {key}:{sub} mono={mono_hex} -> {out.size}")
    # bonus enemy: wild boar (farm pack has an explicit boar sprite)
    boar = read_img(packs, "farm", "PNG/128x128_x4/swine/boar.png")
    boar = trim_resize(boar, 256)
    boar.save(ENEMIES_OUT / "wild-boar.png")
    print(f"wild-boar (enemy): farm:PNG/128x128_x4/swine/boar.png -> {boar.size}")
    print(f"replaced {len(done)} item defs")

if __name__ == "__main__":
    main()
