# Project rules (for humans and AI agents)

## Commit and push every change

- **Every change must be committed and pushed** (`git add -A`, commit, `git push origin main`) before the task is reported done. Do not leave completed work uncommitted in the working tree.
- Verify before committing: `npm.cmd run typecheck`, `npm.cmd run lint` (0 errors; pre-existing `any` warnings are OK), and `npm.cmd run build` must pass.
- One logical change per commit where practical; write an imperative subject line summarizing the change (e.g. `Update game: …`, `Convert game engine to TypeScript`).
- Never commit secrets: `.env.local` / Supabase `service_role` keys stay out of git (see `.gitignore` / `.env.example`). Public sound/image assets must keep their license notes (e.g. `public/assets/sounds/README-license.txt`).

## No emojis

- **Emojis are banned** in product code, UI text, and game text (enforced by ESLint `no-restricted-syntax` for pictograph characters — see `eslint.config.js`).
- For visuals, use **inline SVG icons**, **existing repo assets**, or **download proper assets** instead: record the licence in the asset folder's `README-license.txt`, keep source archives uncommitted (gitignored `*.zip`), and follow the item-icon spec in `docs/FALLBACK_ITEMS.md` (128px longest side, real transparency, pixel-art style) for item art.
- Typographic symbols are fine (`★ ✓ ✕ → × ·`); pre-existing monochrome dingbats in battle logs (`⚡ ☠ ❄ ✨`) are grandfathered shorthand — do not add new ones, and never add color emojis.

## Codebase conventions

- **TypeScript everywhere in `src/`** (strict, `tsc --noEmit` in `npm run build`): no `.js`/`.jsx` files. Import specifiers use explicit `.ts`/`.tsx` extensions. Engine types live in `src/game/items.ts` (`ItemDef`, `PlacedItem`, `CombatantDef`, …), `src/game/battle.ts` (`Battle`, `AttackEvent`, …), `src/game/liveMatch.ts` (`MatchState`, …).
- **`useEffect`/`useLayoutEffect` are banned outside `src/lib/hooks/`** (ESLint `no-restricted-syntax`, see `eslint.config.js`). Put genuine subscriptions (listeners, intervals, external-system lifecycles) in hook primitives there; use derived state, event handlers, or data hooks elsewhere.
- **Windows shell:** use `npm.cmd` (PowerShell blocks `npm.ps1`). Dev server: `npm.cmd run dev -- --host 127.0.0.1 --port 5174 --strictPort` — do not reuse port 5173 (already occupied on the dev machine). `public/` is watch-ignored in `vite.config.js` (watcher crashes on this machine otherwise); restart the dev server after adding new files under `public/`.
- **Encoding:** edit files as UTF-8. Do NOT rewrite files with PowerShell `Get-Content`/`WriteAllText` pipelines (ANSI mojibake) — use dedicated file-edit tools or UTF-8-safe scripts.
- The battle engine (`src/game/battle.ts`) must stay headless/deterministic: no DOM/audio side effects in `tickBattle`; seeded battles replay byte-identically (all randomness through `b.rng`).
- `npm run lint` must stay at 0 errors.
