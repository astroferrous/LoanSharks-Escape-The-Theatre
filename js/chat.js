"use strict";
// The chatbox under the house. It lists the viewed player's status as game
// messages and everyone's big moments as clan broadcasts. Between visits this
// browser remembers what each player had, so new tiles, rooms and escapes show
// up as timestamped lines, and the viewed player's get a level-up pop-up.
const chatKey = "escape-theatre-chat-v1:" + (source || "sample");
const fragmentNames = ["Fragment I", "Fragment II", "Fragment III"];
let chatFilter = "all";
let chatPlayers = null;
let chatLog = [];

function chatSnapshot(p) {
  return {
    tiles: p.progress.flat().map((v) => (v === 1 ? 1 : 0)),
    fragments: p.fragments.slice(),
    unlocked: p.unlocked,
    escaped: p.escaped,
    earned: p.earned,
  };
}

// Compares the roster with what this browser saw last and logs what changed.
function chatDiff(players) {
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(chatKey));
  } catch {}
  const seen = (saved && saved.seen) || {};
  const log = (saved && Array.isArray(saved.log) && saved.log) || [];
  const fresh = [];
  const now = Date.now();
  for (const p of players) {
    const before = seen[p.name.toLowerCase()];
    const after = chatSnapshot(p);
    seen[p.name.toLowerCase()] = after;
    if (!before) continue;
    after.tiles.forEach((done, i) => {
      if (done && !before.tiles[i])
        fresh.push({ t: now, who: p.name, type: "tile", room: Math.floor(i / 3), tile: i % 3 });
    });
    after.fragments.forEach((got, r) => {
      if (got && !before.fragments[r]) fresh.push({ t: now, who: p.name, type: "room", room: r });
    });
    if (after.earned > before.earned) fresh.push({ t: now, who: p.name, type: "key", count: after.earned });
    if (after.unlocked && !before.unlocked) fresh.push({ t: now, who: p.name, type: "unlock" });
    if (after.escaped && !before.escaped) fresh.push({ t: now, who: p.name, type: "escape" });
  }
  const kept = log.concat(fresh).slice(-80);
  try {
    localStorage.setItem(chatKey, JSON.stringify({ seen, log: kept }));
  } catch {}
  return { log: kept, fresh };
}

const stamp = (t) =>
  Number.isFinite(t)
    ? "[" + new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false }) + "] "
    : "";
function line(kind, html, t) {
  return { kind, html: (stamp(t) ? '<span class="ts">' + stamp(t) + "</span>" : "") + html, t };
}
const red = (text) => '<span class="c-red">' + esc(text) + "</span>";
const who = (name) => '<span class="c-name">' + esc(name) + "</span>";
const clan = '<span class="c-clan">[LoanSharks]</span> ';

function eventLine(e, mine) {
  const room = rooms[e.room];
  if (mine) {
    if (e.type === "tile")
      return line("game", "Tile complete: " + red(room.tasks[e.tile].title) + ".", e.t);
    if (e.type === "room")
      return line("game", "Congratulations, you've completed " + red(room.name) + "! You found " + esc(fragmentNames[e.room]) + ".", e.t);
    if (e.type === "key")
      return line("game", "You earn a Skeleton Key at " + red(e.count * 25 + " KC") + ".", e.t);
    if (e.type === "unlock")
      return line("game", "Verzik's Key is reforged. " + red("The Throne Room is open") + ".", e.t);
    return line("game", "Congratulations, you've escaped the Theatre of Blood!", e.t);
  }
  if (e.type === "tile")
    return line("clan", clan + who(e.who) + " has completed " + esc(room.tasks[e.tile].title) + ".", e.t);
  if (e.type === "room")
    return line("clan", clan + who(e.who) + " has cleared the " + esc(room.name) + "!", e.t);
  if (e.type === "key")
    return line("clan", clan + who(e.who) + " has earned a Skeleton Key.", e.t);
  if (e.type === "unlock")
    return line("clan", clan + who(e.who) + " has reforged Verzik's Key!", e.t);
  return line("clan", clan + who(e.who) + " has escaped the Theatre of Blood!", e.t);
}

function renderChat(players, state) {
  if (!$("chat")) return;
  if (players !== chatPlayers) {
    chatPlayers = players;
    const { log, fresh } = chatDiff(players);
    chatLog = log;
    const mine = fresh.filter((e) => e.who === state.name);
    const big = mine.find((e) => e.type === "escape") || mine.find((e) => e.type === "room") || mine.find((e) => e.type === "unlock");
    if (big) levelUp(big);
  }
  const lines = [];
  const done = state.progress.flat().filter((v) => v === 1).length;
  lines.push(line("game", "Welcome to the Theatre of Blood."));
  lines.push(line("game", "Your Event KC is: " + red(state.kc) + "."));
  if (state.escaped) lines.push(line("game", "You have escaped the Theatre! Tiles complete: " + red(done + "/12") + "."));
  else if (state.unlocked)
    lines.push(line("game", "The Throne Room is open. Final tiles: " + red(state.progress[3].filter((v) => v === 1).length + "/2") + "."));
  else
    lines.push(line("game", "Fragments found: " + red(state.fragments.filter(Boolean).length + "/3") + ". Tiles complete: " + red(done + "/12") + "."));
  const spare = state.earned - state.bypass.length;
  if (spare > 0 && !state.unlocked)
    lines.push(line("game", '<span class="c-warn">You have ' + spare + " unspent Skeleton Key" + (spare > 1 ? "s" : "") + ".</span>"));
  if (state.kc > 0 && done === 0) lines.push(line("game", "Oh dear, you are dead!"));

  // Escapes stay in the clan chat for everyone, earliest first.
  players
    .filter((p) => p.escaped)
    .sort((a, b) => a.escapedTime - b.escapedTime)
    .forEach((p) =>
      lines.push(line("clan", clan + who(p.name) + " has escaped the Theatre of Blood!", p.escapedTime)),
    );
  chatLog
    .filter((e) => e.type !== "escape")
    .forEach((e) => lines.push(eventLine(e, e.who === state.name)));

  $("chat").dataset.filter = chatFilter;
  $("chat").innerHTML = lines.map((l) => '<p class="msg ' + l.kind + '">' + l.html + "</p>").join("");
  $("chat").scrollTop = $("chat").scrollHeight;
}

document.querySelectorAll(".chat-tabs button").forEach((tab) => {
  tab.onclick = () => {
    chatFilter = tab.dataset.filter;
    document.querySelectorAll(".chat-tabs button").forEach((b) => b.setAttribute("aria-selected", String(b === tab)));
    $("chat").dataset.filter = chatFilter;
    $("chat").scrollTop = $("chat").scrollHeight;
  };
});

// The level-up window, with fireworks, for a room cleared or an escape.
function levelUp(e) {
  const box = $("levelup");
  const escaped = e.type === "escape";
  const unlock = e.type === "unlock";
  const art = escaped ? "assets/items/22473.png" : unlock ? "assets/items/20608.png" : "assets/items/" + keyIcons[e.room] + ".png";
  const headline = escaped
    ? "Congratulations, you've escaped the Theatre!"
    : unlock
      ? "Congratulations, you've reforged Verzik's Key!"
      : "Congratulations, you've cleared the " + rooms[e.room].name + "!";
  const detail = escaped
    ? "Verzik Vitur has been defeated."
    : unlock
      ? "The Throne Room is now open."
      : "You found " + fragmentNames[e.room] + ".";
  const sparks = Array.from({ length: 18 }, (_, i) => '<i style="--a:' + i * 20 + 'deg;--d:' + (i % 3) * 0.12 + 's"></i>').join("");
  box.innerHTML =
    '<div class="fireworks" aria-hidden="true">' + sparks + '</div><img alt="" src="' + art + '"><div><h3>' + esc(headline) +
    "</h3><p>" + esc(detail) + '</p><button id="continue">Click here to continue</button></div>';
  box.hidden = false;
  const dismiss = () => {
    box.hidden = true;
    removeEventListener("keydown", onKey);
  };
  const onKey = (k) => k.key === "Escape" && dismiss();
  addEventListener("keydown", onKey);
  $("continue").onclick = dismiss;
  $("continue").focus({ preventScroll: true });
}
