# Backpack Wars — Web Prototype

A browser auto-battler inspired by Backpack Battles/Wars-style games.

## How to play

1. **Shop** — spend gold on items (reroll for 1g).
2. **Backpack** — click a stash item to pick it up, then click a highlighted
   cell to place it on the 6×4 grid. Press `R` to rotate, `Esc` to put back.
   Click a placed item to move it, or sell the held item for half price.
3. **Synergies** — adjacency matters:
   - 🪨 Whetstone: adjacent weapons +2 damage
   - 💎 Ruby: adjacent weapons +1 damage, 20% crit
   - 🍌 Banana: adjacent weapons inflict poison per hit
   - 🛡️ Tower Shield / 🔮 Gem Aegis: periodic block
   - 🥕 Carrot: periodic heal · 🧪 Potion: heal at battle start
4. **Battle** — press Start Battle and watch your build fight. Win rounds to
   climb; lose and you lose a life (5 lives). Enemy HP/damage scale per round.

## Run it

Either open `index.html` directly in a browser, or serve the folder:

```powershell
cd E:\backpack-wars
python -m http.server 8000
# then visit http://localhost:8000
```

## Files

- `index.html` — page layout
- `style.css` — styling
- `game.js` — game state, shop, placement, synergies, battle engine

## Ideas for v2

- Drag-and-drop with mouse (in addition to click-to-place)
- Enemy backpacks visualized as mini-grids instead of flat stats
- Item upgrading/star levels, backpack shapes, character classes
- PvP/ghost builds, sound effects, item animations in battle
