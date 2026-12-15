"use strict";
/* Backpack Wars (web prototype)
   Buy items -> place them on a 6x4 backpack grid -> adjacent items synergize
   -> weapons auto-attack an enemy in battle. Survive endless scaling rounds.
*/

// ---------- Item definitions ----------
// w/h = footprint when rot=0. type: "weapon" items attack; "support" items trigger.
const ITEM_DEFS = [
  { id:"sword",    name:"Wooden Sword", icon:"🗡️", w:1, h:2, price:4, rarity:"common", type:"weapon", damage:4, cooldown:1.0, desc:"4 dmg every 1s" },
  { id:"dagger",   name:"Dagger",       icon:"🔪", w:1, h:1, price:3, rarity:"common", type:"weapon", damage:2, cooldown:0.6, desc:"2 dmg every 0.6s" },
  { id:"spear",    name:"Spear",        icon:"🔱", w:1, h:3, price:5, rarity:"common", type:"weapon", damage:6, cooldown:1.6, desc:"6 dmg every 1.6s" },
  { id:"club",     name:"War Hammer",   icon:"🔨", w:2, h:1, price:5, rarity:"common", type:"weapon", damage:7, cooldown:1.7, desc:"7 dmg every 1.7s" },
  { id:"banana",   name:"Banana",       icon:"🍌", w:1, h:1, price:3, rarity:"common", type:"support", desc:"Adjacent weapons inflict 1 poison per hit" },
  { id:"carrot",   name:"Carrot",       icon:"🥕", w:1, h:1, price:3, rarity:"common", type:"support", desc:"Heal 2 HP every 4s" },
  { id:"bow",      name:"Hunter Bow",   icon:"🏹", w:2, h:1, price:6, rarity:"rare",   type:"weapon", damage:5, cooldown:1.3, desc:"5 dmg every 1.3s" },
  { id:"axe",      name:"Battle Axe",   icon:"🪓", w:2, h:2, price:7, rarity:"rare",   type:"weapon", damage:9, cooldown:1.9, desc:"9 dmg every 1.9s" },
  { id:"whetstone",name:"Whetstone",    icon:"🪨", w:1, h:1, price:3, rarity:"rare",   type:"support", desc:"Adjacent weapons deal +2 dmg" },
  { id:"shield",   name:"Tower Shield", icon:"🛡️", w:2, h:2, price:6, rarity:"rare",   type:"support", desc:"Gain 4 block every 2.5s" },
  { id:"ruby",     name:"Ruby",         icon:"💎", w:1, h:1, price:4, rarity:"rare",   type:"support", desc:"Adjacent weapons: +1 dmg, 20% crit (x2)" },
  { id:"potion",   name:"Healing Potion",icon:"🧪",w:1, h:1, price:4, rarity:"rare",   type:"support", desc:"Heal 8 HP at battle start" },
  { id:"greatsword",name:"Greatsword",  icon:"⚔️", w:1, h:3, price:9, rarity:"epic",   type:"weapon", damage:12, cooldown:2.2, desc:"12 dmg every 2.2s" },
  { id:"gemshield",name:"Gem Aegis",    icon:"🔮", w:2, h:2, price:9, rarity:"epic",   type:"support", desc:"Gain 8 block every 3s; adjacent weapons +1 dmg" },
];
const defById = id => ITEM_DEFS.find(d => d.id === id);
const RARITY_WEIGHT = { common: 70, rare: 25, epic: 5 };

const COLS = 6, ROWS = 4, PLAYER_MAX_HP = 30, TICK = 0.1;

const MONSTERS = [
  ["👺","Goblin"], ["🐗","Wild Boar"], ["🕷️","Giant Spider"], ["👹","Oni"],
  ["🐺","Dire Wolf"], ["💀","Skeleton Warrior"], ["🧌","Troll"], ["🐉","Young Dragon"],
];

// ---------- State ----------
let nextUid = 1;
const state = {
  gold: 10, round: 1, lives: 5, wins: 0,
  phase: "shop", // shop | battle | result
  placed: [],    // {uid, defId, x, y, rot}
  stash: [],     // {uid, defId, rot}
  shop: [],      // {defId, sold}
  held: null,    // {uid, defId, rot, source:"stash"|"backpack", from:{x,y,rot}|null}
  hover: null,   // {x, y}
  enemy: null,
  battle: null,
  battleTimer: null,
  lastWin: false,
};

// ---------- Helpers ----------
const $ = sel => document.querySelector(sel);
const dimsOf = (def, rot) => rot ? { w: def.h, h: def.w } : { w: def.w, h: def.h };
const sellPriceOf = def => Math.max(1, Math.floor(def.price / 2));
const inBattle = () => state.phase === "battle";

function cellsOf(item) {
  const { w, h } = dimsOf(defById(item.defId), item.rot);
  const cells = [];
  for (let y = item.y; y < item.y + h; y++)
    for (let x = item.x; x < item.x + w; x++) cells.push({ x, y });
  return cells;
}
function canPlace(defId, rot, x, y, ignoreUid = null) {
  const { w, h } = dimsOf(defById(defId), rot);
  if (x < 0 || y < 0 || x + w > COLS || y + h > ROWS) return false;
  const wanted = new Set();
  for (let cy = y; cy < y + h; cy++) for (let cx = x; cx < x + w; cx++) wanted.add(cx + "," + cy);
  return state.placed.every(p => p.uid === ignoreUid || cellsOf(p).every(c => !wanted.has(c.x + "," + c.y)));
}
// Distinct placed items orthogonally adjacent to `item`.
function adjacentItems(item) {
  const own = new Set(cellsOf(item).map(c => c.x + "," + c.y));
  const neighbours = new Set();
  for (const { x, y } of cellsOf(item))
    for (const [nx, ny] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]])
      if (!own.has(nx + "," + ny)) neighbours.add(nx + "," + ny);
  return state.placed.filter(p => p.uid !== item.uid && cellsOf(p).some(c => neighbours.has(c.x + "," + c.y)));
}
// Effective stats for a placed weapon, including adjacency bonuses.
function weaponStats(item) {
  const def = defById(item.defId);
  const adj = adjacentItems(item);
  const count = id => adj.filter(a => a.defId === id).length;
  const bonusDmg = count("whetstone") * 2 + count("ruby") + count("gemshield");
  return {
    damage: def.damage + bonusDmg,
    cooldown: def.cooldown,
    poison: count("banana"),
    crit: Math.min(0.6, count("ruby") * 0.2),
    bonusDmg,
  };
}
const placedWeapons = () => state.placed.filter(p => defById(p.defId).type === "weapon");
const placedSupports = id => state.placed.filter(p => p.defId === id);

function makeEnemy(round) {
  const [icon, name] = MONSTERS[Math.floor(Math.random() * MONSTERS.length)];
  return {
    icon, name,
    maxHp: 22 + round * 7 + Math.floor(Math.random() * 6),
    damage: 2 + Math.floor(round * 0.9) + Math.floor(Math.random() * 3),
    interval: Math.max(0.9, 1.6 - round * 0.05),
    poison: round >= 4 && Math.random() < 0.4 ? 1 : 0,
  };
}
function randomShopDef() {
  const total = ITEM_DEFS.reduce((s, d) => s + RARITY_WEIGHT[d.rarity], 0);
  let r = Math.random() * total;
  for (const d of ITEM_DEFS) { r -= RARITY_WEIGHT[d.rarity]; if (r <= 0) return d.id; }
  return ITEM_DEFS[0].id;
}
function refreshShop() {
  state.shop = Array.from({ length: 4 }, () => ({ defId: randomShopDef(), sold: false }));
}

// ---------- Held-item handling ----------
function pickUpFromStash(uid) {
  if (inBattle() || state.held) return;
  const i = state.stash.findIndex(s => s.uid === uid);
  if (i < 0) return;
  const [it] = state.stash.splice(i, 1);
  state.held = { ...it, source: "stash", from: null };
  render();
}
function pickUpFromBackpack(uid) {
  if (inBattle() || state.held) return;
  const item = state.placed.find(p => p.uid === uid);
  if (!item) return;
  state.placed = state.placed.filter(p => p.uid !== uid);
  state.held = { uid: item.uid, defId: item.defId, rot: item.rot, source: "backpack",
                 from: { x: item.x, y: item.y, rot: item.rot } };
  render();
}
function cancelHeld() {
  if (!state.held) return;
  const h = state.held; state.held = null; state.hover = null;
  if (h.from && canPlace(h.defId, h.from.rot, h.from.x, h.from.y))
    state.placed.push({ uid: h.uid, defId: h.defId, x: h.from.x, y: h.from.y, rot: h.from.rot });
  else
    state.stash.push({ uid: h.uid, defId: h.defId, rot: h.from ? h.from.rot : h.rot });
  render();
}
function sellHeld() {
  if (!state.held) return;
  state.gold += sellPriceOf(defById(state.held.defId));
  state.held = null; state.hover = null;
  render();
}
function tryPlaceAt(x, y) {
  if (!state.held || inBattle()) return;
  const h = state.held;
  if (!canPlace(h.defId, h.rot, x, y)) {
    const bp = $("#backpack"); bp.classList.remove("shake"); void bp.offsetWidth; bp.classList.add("shake");
    return;
  }
  state.placed.push({ uid: h.uid, defId: h.defId, x, y, rot: h.rot });
  state.held = null; state.hover = null;
  render();
}

// ---------- Shop ----------
function buy(slotIndex) {
  if (inBattle()) return;
  const slot = state.shop[slotIndex];
  if (!slot || slot.sold) return;
  const def = defById(slot.defId);
  if (state.gold < def.price) return;
  state.gold -= def.price; slot.sold = true;
  state.stash.push({ uid: nextUid++, defId: def.id, rot: false });
  render();
}
function reroll() {
  if (inBattle() || state.gold < 1) return;
  state.gold -= 1; refreshShop(); render();
}

// ---------- Rendering ----------
function render() {
  $("#gold").textContent = state.gold;
  $("#round").textContent = state.round;
  $("#lives").textContent = Math.max(0, state.lives);
  $("#wins").textContent = state.wins;
  renderBackpack(); renderStash(); renderShop(); renderSynergies(); renderHeldBar(); renderEnemyPreview();
  $("#battle-btn").disabled = inBattle() || state.phase === "result" || placedWeapons().length === 0 || !!state.held;
  $("#next-btn").classList.toggle("hidden", state.phase !== "result");
  $("#battle-hint").textContent = state.held
    ? "Place or sell the item you're holding first."
    : inBattle() ? "Battle in progress…" :
      placedWeapons().length === 0 ? "You need at least one weapon in your backpack." :
      "Tip: weapons next to 🪨/💎 hit harder; next to 🍌 they poison.";
  $("#next-btn").disabled = state.lives <= 0;
}

function renderBackpack() {
  const bp = $("#backpack");
  bp.innerHTML = "";
  // valid/invalid preview cells
  const preview = new Map();
  if (state.held && state.hover) {
    const { w, h } = dimsOf(defById(state.held.defId), state.held.rot);
    const ok = canPlace(state.held.defId, state.held.rot, state.hover.x, state.hover.y);
    for (let y = state.hover.y; y < state.hover.y + h; y++)
      for (let x = state.hover.x; x < state.hover.x + w; x++)
        if (x >= 0 && y >= 0 && x < COLS && y < ROWS) preview.set(x + "," + y, ok);
  }
  const occupied = new Set(state.placed.flatMap(p => cellsOf(p).map(c => c.x + "," + c.y)));
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const cell = document.createElement("div");
    cell.className = "cell";
    if (occupied.has(x + "," + y)) cell.classList.add("occupied");
    if (preview.has(x + "," + y)) cell.classList.add(preview.get(x + "," + y) ? "valid" : "invalid");
    cell.addEventListener("mouseenter", () => { if (state.held) { state.hover = { x, y }; renderBackpack(); } });
    cell.addEventListener("click", () => tryPlaceAt(x, y));
    bp.appendChild(cell);
  }
  for (const item of state.placed) {
    const def = defById(item.defId);
    const { w, h } = dimsOf(def, item.rot);
    const el = document.createElement("div");
    el.className = "placed-item rarity-" + def.rarity;
    el.dataset.uid = item.uid;
    el.style.left = (item.x * 100) / COLS + "%";
    el.style.top = (item.y * 100) / ROWS + "%";
    el.style.width = (w * 100) / COLS + "%";
    el.style.height = (h * 100) / ROWS + "%";
    const stats = def.type === "weapon" ? weaponStats(item) : null;
    el.innerHTML = `<span class="icon">${def.icon}</span><span class="name">${def.name}</span>` +
      `<span class="size">${w}×${h}${stats ? " · " + stats.damage + " dmg" : ""}</span>`;
    el.title = def.desc + (stats && stats.bonusDmg ? `\n(+${stats.bonusDmg} from neighbours)` : "");
    el.addEventListener("click", ev => { ev.stopPropagation(); pickUpFromBackpack(item.uid); });
    bp.appendChild(el);
  }
}

function itemCard(def, extra = "") {
  return `<div class="icon">${def.icon}</div><div class="name">${def.name}</div>
    <div class="desc">${def.desc}</div>
    <div class="meta">${def.w}×${def.h} · <span class="rarity rarity-text-${def.rarity}">${def.rarity}</span></div>${extra}`;
}
function renderStash() {
  const el = $("#stash");
  if (!state.stash.length) { el.innerHTML = `<p class="empty">Buy something from the shop → it appears here.</p>`; return; }
  el.innerHTML = "";
  for (const it of state.stash) {
    const def = defById(it.defId);
    const card = document.createElement("div");
    card.className = "card clickable rarity-" + def.rarity;
    card.innerHTML = itemCard(def);
    card.title = "Click to pick up and place in backpack";
    card.addEventListener("click", () => pickUpFromStash(it.uid));
    el.appendChild(card);
  }
}
function renderShop() {
  const el = $("#shop");
  el.innerHTML = "";
  state.shop.forEach((slot, i) => {
    const def = defById(slot.defId);
    const card = document.createElement("div");
    card.className = "card rarity-" + def.rarity + (slot.sold ? " sold" : "");
    card.innerHTML = itemCard(def, slot.sold
      ? `<div class="meta">Sold out</div>`
      : `<button type="button" ${state.gold < def.price || inBattle() ? "disabled" : ""}>Buy · <span class="price">${def.price}g</span></button>`);
    const btn = card.querySelector("button");
    if (btn) btn.addEventListener("click", () => buy(i));
    el.appendChild(card);
  });
  $("#reroll-btn").disabled = inBattle() || state.gold < 1;
}
function renderSynergies() {
  const el = $("#synergy-list");
  const weapons = placedWeapons();
  if (!weapons.length) { el.innerHTML = `<p class="empty">Place a weapon next to a banana or whetstone to see bonuses.</p>`; return; }
  el.innerHTML = weapons.map(w => {
    const def = defById(w.defId), s = weaponStats(w);
    const bits = [];
    if (s.bonusDmg) bits.push(`<span class="bonus">+${s.bonusDmg} dmg</span>`);
    if (s.poison) bits.push(`<span class="bonus">${s.poison} poison/hit</span>`);
    if (s.crit) bits.push(`<span class="bonus">${Math.round(s.crit * 100)}% crit</span>`);
    return `${def.icon} ${def.name}: ${s.damage} dmg / ${s.cooldown}s${bits.length ? " — " + bits.join(", ") : ""}`;
  }).join("<br>");
}
function renderHeldBar() {
  const bar = $("#held-bar");
  bar.classList.toggle("hidden", !state.held);
  if (!state.held) return;
  const def = defById(state.held.defId);
  $("#held-text").innerHTML = `Holding: <b>${def.icon} ${def.name}</b> (sell for ${sellPriceOf(def)}g)`;
  $("#sell-btn").disabled = inBattle();
  $("#rotate-btn").disabled = inBattle();
  $("#cancel-btn").disabled = inBattle();
}
function renderEnemyPreview() {
  const e = state.enemy;
  $("#enemy-preview").innerHTML =
    `${e.icon} <b>${e.name}</b> — ${e.maxHp} HP · hits for ${e.damage} every ${e.interval.toFixed(1)}s` +
    (e.poison ? ` · applies ${e.poison} poison/hit` : "");
}

// ---------- Battle ----------
function startBattle() {
  if (inBattle() || !placedWeapons().length || state.held) return;
  const e = state.enemy;
  const timers = new Map(placedWeapons().map(w => [w.uid, weaponStats(w).cooldown]));
  state.battle = {
    playerHp: PLAYER_MAX_HP, playerMaxHp: PLAYER_MAX_HP, enemyHp: e.maxHp, enemyMaxHp: e.maxHp,
    playerPoison: 0, enemyPoison: 0, playerBlock: 0,
    timers, enemyTimer: e.interval, shieldTimer: 2.5, gemTimer: 3, carrotTimer: 4,
    poisonTimer: 1, elapsed: 0, speed: 1, over: false, log: [],
  };
  state.phase = "battle";
  $("#battle-panel").classList.remove("hidden");
  $("#result-banner").classList.add("hidden");
  battleLog(`Battle vs ${e.icon} ${e.name} (${e.maxHp} HP) begins!`, "info");
  const potions = placedSupports("potion").length;
  if (potions) { healPlayer(potions * 8, true); }
  renderBattle();
  clearInterval(state.battleTimer);
  state.battleTimer = setInterval(battleTick, TICK * 1000);
  render();
}
function battleLog(msg, cls = "") {
  const b = state.battle; if (!b) return;
  b.log.push({ msg, cls });
  if (b.log.length > 60) b.log.shift();
  const el = $("#battle-log");
  el.innerHTML = b.log.map(l => `<div class="${l.cls}">${l.msg}</div>`).join("");
  el.scrollTop = el.scrollHeight;
}
function floater(text, cls, nearPlayer) {
  const lane = nearPlayer ? $("#player-hp-fill") : $("#enemy-hp-fill");
  const wrap = $("#battle-panel").getBoundingClientRect(), r = lane.getBoundingClientRect();
  const span = document.createElement("span");
  span.className = "floater " + cls; span.textContent = text;
  span.style.left = (r.left - wrap.left + Math.random() * Math.max(10, r.width * 0.4)) + "px";
  span.style.top = (r.top - wrap.top - 6) + "px";
  $("#floaters").appendChild(span);
  setTimeout(() => span.remove(), 1050);
}
function flashWeapon(uid) {
  const el = document.querySelector(`.placed-item[data-uid="${uid}"]`);
  if (!el) return;
  el.classList.add("attacking");
  setTimeout(() => el.classList.remove("attacking"), 220);
}
function damageEnemy(amount, source) {
  const b = state.battle;
  b.enemyHp -= amount;
  floater("-" + amount, "dmg", false);
  if (source) battleLog(source);
}
function damagePlayer(amount, source) {
  const b = state.battle;
  if (b.playerBlock > 0 && amount > 0) {
    const blocked = Math.min(b.playerBlock, amount);
    b.playerBlock -= blocked; amount -= blocked;
    if (blocked) battleLog(`🛡️ Block absorbed ${blocked}.`, "info");
  }
  if (amount > 0) { b.playerHp -= amount; floater("-" + amount, "dmg", true); }
  if (source) battleLog(source, "bad");
}
function healPlayer(amount, silent = false) {
  const b = state.battle;
  const healed = Math.min(amount, b.playerMaxHp - b.playerHp);
  if (healed <= 0) return;
  b.playerHp += healed;
  floater("+" + healed, "heal", true);
  if (!silent) battleLog(`🥕 Healed ${healed} HP.`, "good");
}
function battleTick() {
  const b = state.battle;
  if (!b || b.over) return;
  for (let s = 0; s < b.speed; s++) {
    b.elapsed += TICK;
    // Weapons
    for (const w of placedWeapons()) {
      let t = (b.timers.get(w.uid) ?? weaponStats(w).cooldown) - TICK;
      if (t <= 0) {
        const stats = weaponStats(w), def = defById(w.defId);
        const crit = Math.random() < stats.crit;
        const dmg = crit ? stats.damage * 2 : stats.damage;
        flashWeapon(w.uid);
        damageEnemy(dmg, `${def.icon} ${def.name} hits for ${dmg}${crit ? " CRIT!" : ""}.`);
        if (stats.poison) { b.enemyPoison += stats.poison; battleLog(`🍌 Poison +${stats.poison}.`, "good"); }
        t = stats.cooldown;
      }
      b.timers.set(w.uid, t);
      if (b.enemyHp <= 0) break;
    }
    // Supports
    if (b.enemyHp > 0) {
      const shields = placedSupports("shield").length, gems = placedSupports("gemshield").length;
      b.shieldTimer -= TICK;
      if (b.shieldTimer <= 0) { b.shieldTimer = 2.5; if (shields) { b.playerBlock += shields * 4; battleLog(`🛡️ +${shields * 4} block.`, "good"); } }
      b.gemTimer -= TICK;
      if (b.gemTimer <= 0) { b.gemTimer = 3; if (gems) { b.playerBlock += gems * 8; battleLog(`🔮 +${gems * 8} block.`, "good"); } }
      b.carrotTimer -= TICK;
      if (b.carrotTimer <= 0) { b.carrotTimer = 4; if (placedSupports("carrot").length) healPlayer(placedSupports("carrot").length * 2); }
      // Enemy attack
      b.enemyTimer -= TICK;
      if (b.enemyTimer <= 0) {
        b.enemyTimer = state.enemy.interval;
        damagePlayer(state.enemy.damage, `${state.enemy.icon} ${state.enemy.name} hits you for ${state.enemy.damage}.`);
        if (state.enemy.poison && b.playerHp > 0) { b.playerPoison += state.enemy.poison; battleLog(`☠️ Poison +${state.enemy.poison}.`, "bad"); }
      }
      // Poison ticks once per second, stacks then decay by 1
      b.poisonTimer -= TICK;
      if (b.poisonTimer <= 0) {
        b.poisonTimer = 1;
        if (b.enemyPoison > 0) { const d = b.enemyPoison; b.enemyHp -= d; floater("-" + d, "poison", false); battleLog(`☠️ Poison deals ${d}.`, "good"); b.enemyPoison = Math.max(0, b.enemyPoison - 1); }
        if (b.playerPoison > 0 && b.playerHp > 0) { const d = b.playerPoison; b.playerHp -= d; floater("-" + d, "poison", true); battleLog(`☠️ Poison deals ${d} to you.`, "bad"); b.playerPoison = Math.max(0, b.playerPoison - 1); }
      }
    }
    if (b.enemyHp <= 0 || b.playerHp <= 0 || b.elapsed >= 30) break;
  }
  renderBattle();
  if (b.enemyHp <= 0 || b.playerHp <= 0 || b.elapsed >= 30) endBattle();
}
function renderBattle() {
  const b = state.battle; if (!b) return;
  const pct = v => Math.max(0, Math.min(100, (v / 100)));
  $("#player-hp-fill").style.width = pct((Math.max(0, b.playerHp) / b.playerMaxHp) * 100) + "%";
  $("#enemy-hp-fill").style.width = pct((Math.max(0, b.enemyHp) / b.enemyMaxHp) * 100) + "%";
  $("#player-hp-text").textContent = `${Math.max(0, Math.ceil(b.playerHp))}/${b.playerMaxHp}`;
  $("#enemy-hp-text").textContent = `${Math.max(0, Math.ceil(b.enemyHp))}/${b.enemyMaxHp}`;
  $("#enemy-name").textContent = `${state.enemy.icon} ${state.enemy.name}`;
  $("#player-status").textContent = (b.playerBlock ? `🛡️ ${b.playerBlock} ` : "") + (b.playerPoison ? `☠️ ${b.playerPoison}` : "");
  $("#enemy-status").textContent = b.enemyPoison ? `☠️ ${b.enemyPoison}` : "";
}
function endBattle() {
  const b = state.battle;
  b.over = true;
  clearInterval(state.battleTimer);
  const timeout = b.enemyHp > 0 && b.playerHp > 0;
  const win = timeout ? (b.playerHp / b.playerMaxHp >= b.enemyHp / b.enemyMaxHp) : b.enemyHp <= 0;
  state.lastWin = win;
  if (win) state.wins++; else state.lives--;
  state.phase = "result";
  const banner = $("#result-banner");
  banner.className = win ? "win" : "lose";
  banner.textContent = state.lives <= 0
    ? "💀 Game over — out of lives! Press Next Round to restart."
    : win ? "🏆 Victory! +1 bonus gold next round." : timeout ? "⏱️ Time! The healthier fighter wins — you lose." : "💔 Defeat! You lost a life.";
  battleLog(banner.textContent, win ? "good" : "bad");
  render();
}

// ---------- Round flow ----------
function nextRound() {
  if (state.phase !== "result") return;
  if (state.lives <= 0) { // restart run
    state.lives = 5; state.wins = 0; state.round = 1; state.gold = 10;
    state.placed = []; state.stash = []; state.held = null;
  } else {
    state.round++;
    const interest = Math.min(3, Math.floor(state.gold / 10));
    state.gold += 5 + interest + (state.lastWin ? 1 : 0);
  }
  state.enemy = makeEnemy(state.round);
  state.phase = "shop";
  state.battle = null;
  $("#battle-panel").classList.add("hidden");
  $("#result-banner").classList.add("hidden");
  refreshShop();
  render();
}

// ---------- Events ----------
$("#battle-btn").addEventListener("click", startBattle);
$("#next-btn").addEventListener("click", nextRound);
$("#reroll-btn").addEventListener("click", reroll);
$("#rotate-btn").addEventListener("click", () => { if (state.held && !inBattle()) { state.held.rot = !state.held.rot; render(); } });
$("#sell-btn").addEventListener("click", sellHeld);
$("#cancel-btn").addEventListener("click", cancelHeld);
$("#speed-btn").addEventListener("click", () => {
  if (!state.battle) return;
  state.battle.speed = state.battle.speed === 1 ? 2 : 1;
  $("#speed-btn").textContent = "⏩ Speed: " + state.battle.speed + "x";
});
document.addEventListener("keydown", ev => {
  if (!state.held || inBattle()) return;
  if (ev.key === "r" || ev.key === "R") { state.held.rot = !state.held.rot; render(); }
  if (ev.key === "Escape") cancelHeld();
});

// ---------- Init ----------
state.enemy = makeEnemy(1);
refreshShop();
render();
