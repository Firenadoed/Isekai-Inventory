import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { ITEM_DEFS } from "../src/game/items.ts";

const file = new URL("../items.md", import.meta.url);
const stages = ["Pending", "Queued", "Drawing", "Review", "Changed", "Kept"];
const pilot = [
  "hero-longsword", "flail", "heroic-potion", "boiling-pot",
  "white-king", "reverse", "darksaber", "blood-harvester",
];
const alpha = ["box-of-cogs", "box-of-riches", "present", "relic-case"];
const sprites = new Map();
for (const item of ITEM_DEFS) {
  const id = item.asset.match(/^\/assets\/items\/(.+)\.png$/)?.[1];
  if (!id || !existsSync(new URL(`../public${item.asset}`, import.meta.url))) {
    throw new Error(`Check asset for ${item.id}: ${item.asset}`);
  }
  if (!sprites.has(id)) sprites.set(id, []);
  sprites.get(id).push(item);
}

// Read the editable fields before rebuilding the names, links and totals.
const saved = new Map();
if (existsSync(file)) {
  const previous = readFileSync(file, "utf8");
  for (const line of previous.split(/\r?\n/)) {
    if (!line.startsWith("| ") || !line.includes("public/assets/items/")) continue;
    const row = line.match(/^\| \[`([^`]+)`\]\([^)]+\) \| [^|]+ \| ([^|]+) \| (.*) \|$/);
    if (!row || !sprites.has(row[1]) || saved.has(row[1]) || !stages.includes(row[2])) {
      throw new Error(`Check tracker row: ${line}`);
    }
    saved.set(row[1], { status: row[2], notes: row[3] });
  }
  const total = previous.match(/\*\*(\d+) unique sprites/);
  if (!total || Number(total[1]) !== saved.size) throw new Error("Check missing tracker rows before refreshing.");
}

const families = {
  pet: "Pets", gem: "Gems", food: "Food", chess: "Chess", card: "Cards",
  defence: "Defence", consumable: "Consumables", tool: "Tools", arcane: "Magic",
};
function group(id, item) {
  if (pilot.includes(id)) return "First eight";
  if (alpha.includes(id)) return "Transparency fixes";
  if (item.type === "bag") return "Bags";
  if (item.type === "weapon") return "Weapons";
  const tag = Object.keys(families).find(key => item.tags?.includes(key));
  return families[tag] ?? "Other support";
}

const rows = Array.from(sprites, ([id, items]) => {
  const main = items.find(item => item.id === id) ?? items[0];
  const names = items.map(item => item.name).join(" / ");
  const batch = group(id, main);
  const status = pilot.includes(id) ? "Queued" : "Pending";
  const notes = alpha.includes(id) ? "Check opaque edges" : "";
  return { id, names, batch, status, notes, ...saved.get(id) };
});
const count = (list, stage) => list.filter(row => row.status === stage).length;
const approved = count(rows, "Changed") + count(rows, "Kept");
const batches = ["First eight", "Transparency fixes", "Weapons", "Bags", ...Object.values(families), "Other support"]
  .map(name => ({ name, list: rows.filter(row => row.batch === name) }))
  .filter(batch => batch.list.length);
const summary = (name, list) => `| ${name} | ${list.length} | ${stages.map(stage => count(list, stage)).join(" | ")} |`;
const lines = [
  "# Portal Twilight item art tracker", "",
  `**${rows.length} unique sprites** for ${ITEM_DEFS.length} items. **${count(rows, "Changed")} changed**, ${count(rows, "Kept")} kept, **${rows.length - approved} left to approve** (${(100 * approved / rows.length).toFixed(1)}% complete).`, "",
  "Start with the [first eight](#first-eight) in [theme.md](theme.md#first-redraw-pass). Compare them together at 32 px before using them as references for other batches. Each sprite appears once; names separated by a slash share the same PNG. Click a sprite ID to inspect its art.", "",
  "| Batch | Total | Pending | Queued | Drawing | Review | Changed | Kept |",
  "|---|---:|---:|---:|---:|---:|---:|---:|",
  ...batches.map(({ name, list }) => summary(`[${name}](#${name.toLowerCase().replaceAll(" ", "-")})`, list)),
  summary("**Total**", rows), "",
  "## Updating progress", "",
  "1. Edit **Status** and **Notes** in the sprite rows. Move `Pending` → `Queued` → `Drawing` → `Review` as work starts and a replacement lands.",
  "2. Check the [style and export checklist](theme.md#ready-to-ship) against neighbouring sprites. Use `Changed` for an approved replacement or `Kept` for an approved original. Return failed reviews to `Drawing` with a specific note.",
  "3. Run `node --experimental-strip-types tools/item-tracker.mjs` from the project root to refresh counts and add new sprites. Save the tracker alongside each art batch.", "",
];
for (const { name, list } of batches) {
  list.sort((a, b) => pilot.indexOf(a.id) - pilot.indexOf(b.id) || a.names.localeCompare(b.names, "en"));
  lines.push(`## ${name}`, "", "| Sprite | In-game name | Status | Notes |", "|---|---|---|---|");
  for (const { id, names, status, notes } of list) {
    lines.push(`| [\`${id}\`](public/assets/items/${id}.png) | ${names} | ${status} | ${notes} |`);
  }
  lines.push("");
}
writeFileSync(file, lines.join("\n"));
