"use strict";
const fragmentNames = ["Fragment I", "Fragment II", "Fragment III"];
const fragmentIcons = [989, 2944, 20608];

function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function sprite(id) {
  const img = el("img");
  img.src = "assets/items/" + id + ".png";
  img.alt = "";
  return img;
}
const content = document.querySelector("#content"),
  title = document.querySelector("#title"),
  statusNode = document.querySelector("#status");

function count(p, room, tile) {
  return Math.round(p.progress[room][tile] * goals[room * 3 + tile]);
}
function tileState(p, room, tile) {
  if (room === 3 && !p.unlocked) return "locked";
  if (p.bypass.includes(room * 3 + tile)) return "skip";
  const value = p.progress[room][tile];
  return value === 1 ? "done" : value > 0 ? "part" : "";
}
const tilesDone = (p) => p.progress.flat().filter((v) => v === 1).length;
const finalsDone = (p) => p.progress[3].filter((v) => v === 1).length;
const fragmentCount = (p) => p.fragments.filter(Boolean).length;
const spareKeys = (p) => p.earned - p.bypass.length;

const ordinal = (n) => n + (["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || "th");
let escapeOrder = new Map();
function stage(p) {
  if (p.escaped) return escapeOrder.has(p.name) ? ordinal(escapeOrder.get(p.name)) + " to escape!" : "Escaped!";
  if (p.unlocked) return "Throne Room · " + finalsDone(p) + "/2 final tiles";
  return fragmentCount(p) + "/3 fragments";
}
// Rooms (or the finale) that a single tile would finish.
function close(p) {
  const notes = [];
  if (p.escaped) return notes;
  if (p.unlocked) {
    if (finalsDone(p) === 1)
      notes.push({
        goal: "escaping",
        tiles: rooms[3].tasks.filter((_, i) => p.progress[3][i] !== 1).map((t) => t.title),
      });
    return notes;
  }
  for (let r = 0; r < 3; r++) {
    if (p.fragments[r]) continue;
    const missing = rooms[r].tasks.filter((_, i) => p.progress[r][i] !== 1);
    if (missing.length === 1) notes.push({ goal: fragmentNames[r], tiles: [missing[0].title] });
  }
  return notes;
}
function ranked(players) {
  const partial = (p) => p.progress.flat().reduce((sum, v) => sum + v, 0);
  const keys = (p) => [p.escaped, finalsDone(p), fragmentCount(p), partial(p), p.kc].map(Number);
  return [...players].sort((a, b) => {
    if (a.escaped && b.escaped && a.escapedTime !== b.escapedTime) return a.escapedTime - b.escapedTime;
    const left = keys(a), right = keys(b);
    for (let i = 0; i < left.length; i++) if (left[i] !== right[i]) return right[i] - left[i];
    return a.name.localeCompare(b.name);
  });
}
function playerLink(name) {
  const url = new URL("progress.html", location.href);
  url.searchParams.set("player", name);
  return url.href;
}
function boardLink(name) {
  const url = new URL("index.html", location.href);
  url.searchParams.set("player", name);
  return url.href;
}

function mini(p) {
  const grid = el("span", undefined, "mini");
  grid.setAttribute("aria-hidden", "true");
  rooms.forEach((room, r) => {
    const cleared = r === 3 ? p.escaped : p.fragments[r];
    room.tasks.forEach((task, t) => {
      const state = tileState(p, r, t);
      const mark = { done: "✓", part: "•", skip: "K" }[state] || "";
      const cell = el("i", mark, "cell " + state + (cleared ? " cleared" : ""));
      cell.title = task.title + " " + count(p, r, t) + "/" + goals[r * 3 + t];
      grid.append(cell);
    });
  });
  return grid;
}
// One hiscores row: rank, name, mini board, fragments, tiles, KC and stage.
function hiscoreRow(p, place) {
  const tr = el("tr", undefined, p.escaped ? "escaped" : "");
  const rank = el("td", String(place), "rank");
  const nameCell = el("td", undefined, "name");
  const link = el("a");
  link.href = playerLink(p.name);
  if (p.escaped) {
    const badge = sprite(22473);
    badge.className = "badge";
    badge.title = "Escaped";
    link.append(badge);
  }
  link.append(p.name);
  nameCell.append(link);
  const near = close(p);
  if (near.length)
    nameCell.append(el("small", "One tile from " + near.map((n) => n.goal).join(" and "), "note"));
  if (!p.escaped && spareKeys(p) > 0)
    nameCell.append(el("small", spareKeys(p) + " Skeleton Key" + (spareKeys(p) > 1 ? "s" : "") + " unspent", "note key-note"));
  const board = el("td", undefined, "board");
  board.append(mini(p));
  const frags = el("td", undefined, "frags");
  fragmentIcons.forEach((id, i) => {
    const img = sprite(id);
    img.title = fragmentNames[i] + (p.fragments[i] ? "" : " (not yet)");
    if (!p.fragments[i]) img.className = "missing";
    frags.append(img);
  });
  tr.append(
    rank,
    nameCell,
    board,
    frags,
    el("td", tilesDone(p) + "/12", "num"),
    el("td", p.kc.toLocaleString(), "num kc"),
    el("td", stage(p), "stage"),
  );
  return tr;
}

function overview(players) {
  title.textContent = "Hiscores";
  document.title = "Leaderboard · Escape the Theatre";
  const escaped = players.filter((p) => p.escaped).length;
  const throne = players.filter((p) => p.unlocked && !p.escaped).length;
  const near = players.filter((p) => close(p).length).length;
  content.append(
    el(
      "p",
      players.length + " players · " + escaped + " escaped · " + throne + " in the Throne Room · " + near + " one tile from their next step",
      "summary",
    ),
  );
  const legend = el("p", undefined, "legend");
  legend.append(
    el("i", "", "cell"), " Not started ",
    el("i", "•", "cell part"), " In progress ",
    el("i", "✓", "cell done"), " Complete ",
    el("i", "K", "cell skip"), " Skeleton Key ",
    el("i", "", "cell locked"), " Locked · Gold outline = room cleared",
  );
  content.append(legend);
  const table = el("table", undefined, "hiscores");
  const head = el("tr");
  ["Rank", "Name", "Board", "Fragments", "Tiles", "KC", "Progress"].forEach((label, i) =>
    head.append(el("th", label, ["rank", "name", "board", "frags", "num", "num kc", "stage"][i])),
  );
  const thead = el("thead");
  thead.append(head);
  const tbody = el("tbody");
  ranked(players).forEach((p, i) => tbody.append(hiscoreRow(p, i + 1)));
  table.append(thead, tbody);
  content.append(table);
}

function detail(p) {
  title.textContent = p.name;
  document.title = p.name + " · Escape the Theatre";
  content.append(el("p", tilesDone(p) + "/12 tiles · " + stage(p) + " · " + p.kc + " event KC", "summary"));

  const strip = el("div", undefined, "fragments");
  fragmentNames.forEach((name, i) => {
    if (i) strip.append(el("span", undefined, "line"));
    const key = el("span", undefined, "key" + (p.fragments[i] ? " earned" : ""));
    key.append(sprite(fragmentIcons[i]), (p.fragments[i] ? "✓ " : "") + name);
    strip.append(key);
  });
  content.append(strip);

  const next = p.earned < 3 ? " Next at " + (p.earned + 1) * 25 + " KC." : "";
  content.append(
    el("p", "Skeleton Key fragments: " + spareKeys(p) + " available, " + p.bypass.length + " used." + next, "summary"),
  );

  const near = close(p);
  if (p.escaped)
    content.append(el("p", stage(p).replace("!", "") + (p.escapedAt ? " · " + p.escapedAt : "!"), "near"));
  if (near.length) {
    const box = el("div", undefined, "notice");
    box.append(el("h3", "One tile away"));
    const list = el("ul");
    near.forEach((n) => list.append(el("li", n.tiles.join(" or ") + " finishes " + n.goal + ".")));
    box.append(list);
    content.append(box);
  }

  const grid = el("div", undefined, "rooms");
  rooms.forEach((room, r) => {
    const locked = r === 3 && !p.unlocked;
    const cleared = r === 3 ? p.escaped : p.fragments[r];
    const panel = el("section", undefined, "panel room" + (cleared ? " cleared" : "") + (locked ? " locked" : ""));
    const head = el("div", undefined, "row");
    head.append(
      el("span", locked ? "Locked" : cleared ? "Room cleared" : "Open room", "status"),
      el("span", p.progress[r].filter((v) => v === 1).length + (r === 3 ? " / 3 tiles · Need 2" : " / 3 tiles"), "count"),
    );
    const bossHead = el("div", undefined, "boss-head");
    const art = el("img", undefined, "boss-art" + (cleared ? " slain" : ""));
    art.src = bosses[r].art;
    art.alt = bosses[r].name;
    bossHead.append(el("h2", room.name), art);
    panel.append(head, bossHead, bossBar(p.progress[r], r, locked));
    const tasks = el("div", undefined, "tasks");
    room.tasks.forEach((task, t) => {
      const state = tileState(p, r, t);
      const tone = state === "done" || state === "skip" ? "done complete" : state === "part" ? "part" : "todo";
      const row = el("div", undefined, "task " + tone);
      const slot = el("span", undefined, "slot" + (task.icons.length === 1 ? " single" : ""));
      task.icons.forEach((id) => slot.append(sprite(id)));
      const text = el("span");
      const goal = goals[r * 3 + t];
      const note =
        state === "skip" ? "Skeleton Key fragment" : locked ? "Locked" : count(p, r, t) + "/" + goal;
      text.append(el("strong", task.title), el("small", note));
      row.title = task.desc;
      row.append(slot, text);
      tasks.append(row);
    });
    panel.append(tasks);
    grid.append(panel);
  });
  content.append(grid);

  const links = el("p", undefined, "links");
  const board = el("a", "Open on the haunted house board");
  board.href = boardLink(p.name);
  const share = el("a", "Link to this player");
  share.href = playerLink(p.name);
  const back = el("a", "Back to clan progress");
  back.href = "progress.html";
  links.append(board, share, back);
  content.append(links);
}

const selected = new URLSearchParams(location.search).get("player");
let displayed = null,
  loading = false;
function showPlayers(players) {
  content.replaceChildren();
  if (!selected) return overview(players);
  const player =
    players.find((p) => p.name === selected) ||
    players.find((p) => normalize(p.name) === normalize(selected));
  if (player) return detail(player);
  title.textContent = "Player not found";
  const message = el("p", "No one named " + selected + " is on the roster. ");
  const back = el("a", "Browse clan progress");
  back.href = "progress.html";
  message.append(back);
  content.append(message);
}
function displaySnapshot(snapshot) {
  if (!displayed || JSON.stringify(displayed.rows) !== JSON.stringify(snapshot.rows)) {
    const players = playersFromRows(snapshot.rows);
    // Only escapes with a recorded time get a place; ties share the earlier place.
    const timed = players.filter((p) => p.escaped && Number.isFinite(p.escapedTime)).sort((a, b) => a.escapedTime - b.escapedTime);
    escapeOrder = new Map(timed.map((p) => [p.name, 1 + timed.findIndex((q) => q.escapedTime === p.escapedTime)]));
    showPlayers(players);
  }
  displayed = snapshot;
}
const displayTime = (at) =>
  new Date(at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

async function refresh() {
  if (loading) return;
  if (!source) {
    displaySnapshot({ at: null, rows: sampleRows });
    statusNode.textContent = "Sample players · Add the published sheet link to js/config.js to go live.";
    return;
  }
  loading = true;
  const button = document.querySelector("#refresh");
  button.disabled = true;
  statusNode.textContent = "Checking live sheet…";
  try {
    const started = new Date().toISOString();
    const previous = displayed || cachedSnapshot();
    const rows = await loadRows();
    // Google can briefly serve mixed versions while it republishes; wait for two matching reads.
    if (previous && JSON.stringify(rows) !== JSON.stringify(previous.rows)) {
      const confirmation = await loadRows();
      if (JSON.stringify(rows) !== JSON.stringify(confirmation))
        throw Error("Google returned two different boards. Waiting for a consistent update.");
    }
    const saved = cachedSnapshot();
    const next = saved && Date.parse(saved.at) > Date.parse(started) ? saved : { at: started, rows };
    displaySnapshot(next);
    try {
      localStorage.setItem(cacheKey, JSON.stringify(next));
    } catch {}
    statusNode.textContent = "Sheet checked at " + displayTime(next.at) + " · Refreshes every minute";
  } catch (error) {
    const reason =
      location.protocol === "file:"
        ? "Open the leaderboard on GitHub Pages to read the live sheet."
        : error.name === "TimeoutError" || error.name === "AbortError"
          ? "The Google Sheets request timed out."
          : error instanceof TypeError
            ? "The browser could not reach Google Sheets."
            : error.message;
    if (!displayed) {
      const saved = cachedSnapshot();
      if (saved) displaySnapshot(saved);
    }
    statusNode.textContent =
      reason + (displayed ? " Showing saved progress from " + displayTime(displayed.at) + "." : " Retrying in one minute.");
  } finally {
    loading = false;
    button.disabled = false;
  }
}

window.addEventListener("storage", (event) => {
  if (event.key !== cacheKey || !event.newValue) return;
  const saved = cachedSnapshot();
  if (saved && (!displayed || Date.parse(saved.at) > Date.parse(displayed.at))) {
    displaySnapshot(saved);
    statusNode.textContent = "Sheet checked at " + displayTime(saved.at) + " in another tab";
  }
});
window.addEventListener("pageshow", (event) => {
  if (event.persisted) refresh();
});
document.querySelector("#refresh").addEventListener("click", refresh);
if (source) {
  setInterval(() => {
    if (!document.hidden) refresh();
  }, 60000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refresh();
  });
} else {
  document.querySelector("#refresh").hidden = true;
}
refresh();
