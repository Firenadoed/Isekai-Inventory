# Isekai Inventory — Portal Twilight

**Draw every item as if it came through a different portal but was put on display in the same shop.** Truck-kun can sell a frying pan next to a cursed sword. The same warm light, plum outlines and chunky pixels should make them look like a pair.

This is the art guide for new and replacement items. [Colour Scheme](docs/COLOR_SCHEME.md) defines the game colours; [index.css](src/index.css) implements them. The sprite rules below extend that palette to the inventory. Use the [export spec](docs/FALLBACK_ITEMS.md#replacement-asset-spec-applies-to-every-item-below) for delivery.

## What belongs together

The [logo](public/assets/logo.png) gives us a gold chest, a cyan-violet portal and four-point stars. The title screen uses dark glass and antique gold; the shop and battle UI use violet panels, cream text and bright signals. **Borrow the logo's shapes and lighting, not its level of detail.** A tiny diamond clasp can do the work of a whole glowing portal.

| Role | Existing colours | How to use them |
|---|---|---|
| World | Void `#17102E`, panel `#2E2452`, raised `#3D3170` | Preview backgrounds. Keep them out of the PNG canvas. |
| Ink and shade | Plum `#241B35`, moon lavender `#8B7BB8` | Outer contour, seams and cool reflected light. |
| Light | Lavender `#CFC6EC`, cream `#FFF1CF` | Broad lit planes and a few warm glints. |
| Hardware | Antique gold `#E4B95E`, star gold `#FFC94D` | Buckles, rivets, coins and polished edges. |
| Magic | Portal `#4DE8D8`, aurora `#9B6BFF`, sakura `#FF7EB6` | Pick one for a focal detail: a lens, gem or rune. Ordinary gear needs none. |

Keep local colour: a banana stays yellow and a leaf stays green. Tie them together with the same ink and light. Reserve the full pink–violet–cyan sweep for portals and Godly UI. Let UI borders and fills communicate rarity; never bake a rarity tile into the sprite. Keep combat indicators on their existing [semantic colours](docs/COLOR_SCHEME.md#3-semantic--combat-colours).

## Draw at backpack size

1. **Block the silhouette at 32 px on the long side.** Use one subject, roughly one source pixel of clear margin and a strong identifying feature. A pot needs two handles more than it needs rivets. Check it as a solid shape.
2. **Keep the camera consistent.** Show tools side-on, long blades pointing upper right where the footprint allows. Show vessels slightly from above so the rim is visible. Face shields and badges toward the player. Preserve the item's grid orientation.
3. **Outline in plum, one source pixel thick.** Use a lighter inner edge where dark materials meet the bag. Avoid pure black slabs, white sticker borders and smooth antialiasing.
4. **Light from upper left.** Give each material a base, a cool lower-right shadow and a lit face. Use hard-edged clusters. Metal gets a narrow bright glint; bread gets a broad warm patch. No airbrushed bloom or cast shadow.
5. **Spend detail on one feature.** Aim for 6–10 opaque colours overall. If a buckle, star or rune competes with the silhouette, drop it. Keep related upgrades recognisable by repeating the base shape and changing one feature, such as the stopper or guard.

### Starter ramps for the sprite editor

Read left to right: **shadow → body → light**. These are suggested mixes for artwork, including extra material midtones, not new UI tokens. Add the shared plum outline separately.

| Material | Shadow | Body | Light | Shape cue |
|---|---|---|---|---|
| Steel | `#554979` | `#8B7BB8` | `#CFC6EC` | Straight bevel with a cream nick |
| Brass | `#9B6E24` | `#E4B95E` | `#FFD97D` | Small square clasp or rivet |
| Leather / wood | `#58334A` | `#A65C43` | `#E89960` | Broad fold or one grain line |
| Herbs | `#285260` | `#429970` | `#99DB83` | Two distinct leaves |
| Enchanted glass | `#3D3170` | `#398FAA` | `#4DE8D8` | Hard rim, flat liquid line, one cream reflection |

For food and pets, keep the face or edible part prominent. For modern gadgets, use the steel ramp and a single indicator light. For scrolls and runes, draw a physical object with a folded edge or carved mark instead of a floating UI glyph.

## First redraw pass

Record each sprite's status in the [item art tracker](items.md). Count shared art once.

The initial folder check found 456 PNGs: 440 at 128 px longest side and 16 at 256 px. A 48-item sample showed that pixel scale and shading vary even between files with the same dimensions. Resizing alone won't unify them.

| Compare at 32 px | Keep | Change |
|---|---|---|
| [Hero longsword](public/assets/items/hero-longsword.png) / [Flail](public/assets/items/flail.png) | Distinct blade and spiked head | Use the same steel ramp and contour width. Simplify the chain into a few chunky links. |
| [Heroic potion](public/assets/items/heroic-potion.png) / [Boiling pot](public/assets/items/boiling-pot.png) | Potion's bold colour blocks and pot's open rim | Rebuild the pot's soft shading as three steel planes with a short cream rim highlight. |
| [White king](public/assets/items/white-king.png) / [Reverse](public/assets/items/reverse.png) | Instantly readable symbols | Give the king an ivory body and lavender shaded base. Carve the arrows into a small charm. |
| [Darksaber](public/assets/items/darksaber.png) / [Blood harvester](public/assets/items/blood-harvester.png) | Dark, threatening silhouettes | Add a thin lit edge inside the contour so the blade survives against violet. |

Start with these eight as a single review sheet. Once they read well together, use them as references for the rest of their families. Check `box-of-cogs`, `box-of-riches`, `present` and `relic-case` separately: all four PNGs are fully opaque. Redraw the object edges and leave transparent margins.

## Ready to ship?

- [ ] At 32 px, the item is recognisable beside its closest sibling without a label. Check on violet, pale Common and bright Legendary backgrounds, then in the packed bag.
- [ ] At 1×, the outline, light direction and pixel size match the neighbouring items. In grayscale, the key feature still stands out.
- [ ] Export a transparent RGBA PNG at **128 px longest side**, nearest-neighbour 4× from the 32 px drawing. Preserve aspect ratio and about 3% clear margin. No lettering, frame, watermark or baked background.
- [ ] Save as `public/assets/items/<defId>.png` and update [asset credits](public/assets/items/README-license.txt) with the source and licence.
