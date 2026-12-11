const $ = (id) => document.getElementById(id);
const keys = ["Fragment I", "Fragment II", "Fragment III"];
const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        ch
      ],
  );
const keyIcons = [989, 2944, 20608];
const icon = (id) => '<img alt="" src="assets/items/' + id + '.png">';
function modal(markup) {
  $("body").innerHTML = markup;
  if (!$("modal").open) $("modal").showModal();
  $("modal").scrollTop = 0;
}
const close = () => $("modal").close();
$("close").onclick = close;
$("modal").onclick = (e) => {
  if (e.target === $("modal")) {
    const box = e.target.getBoundingClientRect();
    if (
      e.clientX < box.left ||
      e.clientX > box.right ||
      e.clientY < box.top ||
      e.clientY > box.bottom
    )
      close();
  }
};

// Mouseover text in the top-left of the house, as in the game client.
// Actions are white, objects cyan and items orange.
const idleText = "Walk here";
function mouseover(action, target, kind = "object") {
  $("mouseover").innerHTML = action
    ? esc(action) + (target ? ' <span class="' + kind + '">' + esc(target) + "</span>" : "")
    : idleText;
}
$("map").addEventListener("mouseleave", () => mouseover(idleText));

// Room fragments and Skeleton Keys as inventory slots.
function renderInventory() {
  const slot = (filled, src, label, extra = "") =>
    '<span class="inv-slot' + (filled ? "" : " empty") + extra + '" title="' + esc(label) + '">' +
    (src ? '<img alt="" src="' + src + '">' : "") + "</span>";
  const fragments = keys
    .map((key, i) => slot(state.fragments[i], "assets/items/" + keyIcons[i] + ".png", state.fragments[i] ? key : key + " · clear " + rooms[i].name))
    .join("");
  const skeleton = [0, 1, 2]
    .map((i) => {
      const earned = i < state.earned;
      const used = i < state.bypass.length;
      const label = !earned
        ? "Skeleton Key · " + (i + 1) * 25 + " KC"
        : used
          ? "Skeleton Key · used"
          : "Skeleton Key · ready to spend";
      return slot(earned && !used, earned ? "assets/images/bone-key.png" : "", label, used ? " used" : "");
    })
    .join("");
  const spare = state.earned - state.bypass.length;
  const next = state.earned < 3 ? "Next key at " + (state.earned + 1) * 25 + " KC" : "All keys earned";
  $("inventory").innerHTML =
    '<div class="inv"><div class="inv-group"><span class="inv-label">Fragments</span><div class="inv-grid">' +
    fragments +
    '</div></div><div class="inv-group"><span class="inv-label">Skeleton Keys</span><div class="inv-grid">' +
    skeleton +
    '</div></div><p class="inv-note"><b>' +
    state.kc +
    "</b> event KC · " +
    spare +
    " key" +
    (spare === 1 ? "" : "s") +
    " to spend · " +
    state.bypass.length +
    " used · " +
    next +
    "</p></div>";
}

function roomStatus(i) {
  if (i === 3) return state.escaped ? "cleared" : state.unlocked ? "current" : "locked";
  return state.fragments[i] ? "cleared" : "current";
}

function render() {
  const { current, progress } = state;
  $("player").textContent = state.name;
  renderInventory();
  $("doors").innerHTML = rooms
    .map((room, i) => {
      const status = roomStatus(i);
      return (
        '<button aria-label="' +
        room.name +
        ", " +
        status +
        '" aria-pressed="' +
        (selected === i) +
        '" class="door d' +
        i +
        " " +
        status +
        (selected === i ? " selected" : "") +
        '"><span>' +
        (status === "locked"
          ? '<i class="lock"></i>'
          : status === "cleared"
            ? "✓ "
            : "") +
        room.name +
        "</span></button>"
      );
    })
    .join("");
  [...$("doors").children].forEach((button, i) => {
    const status = roomStatus(i);
    const verb = status === "locked" ? "Inspect" : status === "cleared" ? "Revisit" : "Enter";
    button.onmouseenter = button.onfocus = () => mouseover(verb, rooms[i].name);
    button.onclick = () => {
      selected = i;
      render();
      if (innerWidth <= 1000)
        $("details").scrollIntoView({ block: "nearest", behavior: "smooth" });
    };
  });
  const row = progress[selected],
    locked = selected === 3 && !state.unlocked,
    active =
      selected === 3
        ? state.unlocked && !state.escaped
        : !state.fragments[selected];
  const room = rooms[selected];
  // Quest-list colours: red not started, yellow in progress, green done.
  const tasks = room.tasks
    .map(({ title, desc, icons }, i) => {
      const done = row[i] === 1;
      const tone = done ? "done" : row[i] > 0 ? "part" : "todo";
      let detail = desc;
      const skipped = state.bypass.includes(selected * 3 + i);
      const target = goals[selected * 3 + i];
      if (skipped) detail += " (Skeleton Key)";
      else if (target > 1 && !done)
        detail += " (" + Math.round(row[i] * target) + "/" + target + ")";
      return (
        '<div class="task ' +
        tone +
        (done ? " complete" : "") +
        '" data-title="' +
        esc(title) +
        '"><span class="slot ' +
        (icons.length === 1 ? "single" : "") +
        '">' +
        icons.map(icon).join("") +
        "</span><span><strong>" +
        title +
        '<span class="sr-only">' +
        (done ? " (complete)" : tone === "part" ? " (in progress)" : " (not started)") +
        "</span></strong><small>" +
        detail +
        "</small></span></div>"
      );
    })
    .join("");
  const reward = locked
    ? "Verzik's Key"
    : selected === 3
      ? current === 4
        ? "Escaped!"
        : "Escape the Theatre"
      : keys[selected];
  const boss = bosses[selected];
  $("details").innerHTML =
    '<div class="row"><span class="status">' +
    (locked ? "Locked" : active ? "Open room" : "Room cleared") +
    '</span><span class="count">' +
    row.filter((n) => n === 1).length +
    (selected === 3 ? " / 3 tiles · Need 2" : " / 3 tiles") +
    '</span></div><div class="boss-head"><h2>' +
    room.name +
    '</h2><img class="boss-art' +
    (active || locked ? "" : " slain") +
    '" alt="' +
    esc(boss.name) +
    '" src="' +
    boss.art +
    '"></div><div id="bossbar"></div><small>One purple, one tile per player.</small><div class="tasks">' +
    tasks +
    '</div><div class="reward"><div>' +
    icon(selected === 3 ? (locked ? 20608 : 22516) : keyIcons[selected]) +
    "<span><small>" +
    (locked ? "Requires" : active ? "Room reward" : "Earned") +
    "</small><b>" +
    reward +
    '</b></span></div></div><button class="primary" id="action">Show Full Board</button>';
  $("bossbar").replaceWith(bossBar(row, selected, locked));
  document.querySelectorAll("#details .task").forEach((task) => {
    task.onmouseenter = () => mouseover("Examine", task.dataset.title, "item");
    task.onmouseleave = () => mouseover(idleText);
  });
  // Other rooms are one click away on the house, so the button always opens the full board.
  $("action").onclick = () => location.assign(fullBoardLink(state.name));
  renderChat(players, state);
}
$("rules").onclick = () =>
  modal(
    `<h2>Event rules</h2><h3>Seven days to escape</h3><p>Everyone has a personal board. Raid with anyone. All nine opening tiles are available from day one. Finish each room to earn a fragment.</p><h3>One purple, one tile per player</h3><p>Finish the raid to claim a purple. Your own drops count. Choose one tile per purple, including in the finale. Each player chooses independently. A pet or non-purple task can count in the same raid.</p><h3>Matching drops</h3><p>Haunted Mirror and Déjà Boo each need two separate drops. An Avernic used for Sugar Free Candy cannot count toward either.</p><h3>Skeleton Key fragments at 25, 50 and 75 KC</h3><p>Earn one fragment every 25 event clears, up to three. Spend each to complete one tile in an opening room of your choice. You can use only one per room. The Throne Room is excluded.</p><h3>Reforge Verzik's Key</h3><p>Finish all three opening rooms to unlock the Throne Room. Only raids after the unlock count toward the final three tiles.</p><h3>The Sixth Sense</h3><p>Make one exact item prediction before entering a raid. Any raider can receive it. A correctly called Scythe counts for The Sixth Sense or King Size Candy Bar. Choose one.</p><h3>Finish any two of the three final tiles</h3><p>Witness a Scythe or pull two personal purples for King Size Candy Bar. Witness Lil' Zik for I'm Behind You. The Sixth Sense is the third tile. The first three players to escape earn prizes.</p>`,
  );
const params = new URLSearchParams(location.search);
// The player's page on the leaderboard: all four rooms, tile counts and KC.
function fullBoardLink(name) {
  const url = new URL("progress.html", location.href);
  url.searchParams.set("player", name);
  return url.href;
}
// With a sheet in js/config.js, start from this browser's last good read and refresh it.
let players = source ? (cachedSnapshot() ? playersFromRows(cachedSnapshot().rows) : []) : playersFromRows(sampleRows);
let state, selected;
function choose(name, changeLink = false) {
  if (!players.length) return;
  state =
    players.find((t) => t.name === name) ||
    players.find((t) => name && normalize(t.name) === normalize(name)) ||
    players[0];
  selected = Math.min(3, state.current);
  if (changeLink) {
    const url = new URL(location.href);
    url.search = "";
    url.searchParams.set("player", state.name);
    history.replaceState(null, "", url);
  }
  render();
}

// The Players button opens a right-click style "Choose Option" menu.
const menu = $("menu");
function playerScore(t) {
  return t.progress.flat().reduce((sum, n) => sum + (n === 1 ? 10 : n), 0);
}
function closeMenu(focusButton = false) {
  if (menu.hidden) return;
  menu.hidden = true;
  $("player").setAttribute("aria-expanded", "false");
  if (focusButton) $("player").focus();
}
function playerMenu() {
  const ranking = [...players].sort((left, right) => playerScore(right) - playerScore(left));
  const tone = (p) => (p.escaped ? "lvl-green" : p.unlocked ? "lvl-yellow" : "lvl-orange");
  menu.innerHTML =
    '<div class="choose-head">Choose Option</div>' +
    ranking
      .map(
        (p, i) =>
          '<button role="menuitem" data-index="' +
          i +
          '"' +
          (p.name === state.name ? ' aria-current="true"' : "") +
          ">View <span class=\"who\">" +
          esc(p.name) +
          '</span> <span class="' +
          tone(p) +
          '">(' +
          (p.escaped
            ? "escaped"
            : p.unlocked
              ? "throne"
              : p.fragments.filter(Boolean).length + "/3 frags") +
          ")</span></button>",
      )
      .join("") +
    '<button role="menuitem" id="copy">Copy-link <span class="who">' +
    esc(state.name) +
    '</span></button><button role="menuitem" id="cancel">Cancel</button>';
  const box = $("player").getBoundingClientRect();
  menu.hidden = false;
  const width = menu.offsetWidth;
  menu.style.left = Math.max(8, Math.min(innerWidth - width - 8, box.right - width)) + "px";
  menu.style.top = box.bottom + 6 + "px";
  $("player").setAttribute("aria-expanded", "true");
  menu.querySelectorAll("[data-index]").forEach(
    (b) =>
      (b.onclick = () => {
        closeMenu();
        choose(ranking[Number(b.dataset.index)].name, true);
      }),
  );
  $("cancel").onclick = () => closeMenu(true);
  $("copy").onclick = async () => {
    choose(state.name, true);
    try {
      await navigator.clipboard.writeText(location.href);
      $("copy").textContent = "Link copied";
    } catch {
      $("copy").textContent = "Copy the address bar link";
    }
  };
  (menu.querySelector('[aria-current="true"]') || menu.querySelector("button")).focus();
}
$("player").onclick = (e) => {
  e.stopPropagation();
  if (!players.length) return;
  if (menu.hidden) playerMenu();
  else closeMenu();
};
document.addEventListener("click", (e) => {
  if (!menu.contains(e.target)) closeMenu();
});
menu.addEventListener("keydown", (e) => {
  const items = [...menu.querySelectorAll("button")];
  const at = items.indexOf(document.activeElement);
  if (e.key === "Escape") closeMenu(true);
  else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    items[(at + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length].focus();
  }
});
addEventListener("resize", () => closeMenu());

let loading = false;
async function refreshBoard() {
  if (loading) return;
  loading = true;
  try {
    const rows = await loadRows();
    const fresh = playersFromRows(rows);
    try {
      localStorage.setItem(cacheKey, JSON.stringify({ at: new Date().toISOString(), rows }));
    } catch {}
    const before = state, room = selected;
    players = fresh;
    choose(before?.name || params.get("player"));
    // Keep the room the visitor is looking at unless their progress moved on.
    if (before && before.name === state.name && before.current === state.current) {
      selected = room;
      render();
    }
    if (!menu.hidden) playerMenu();
  } catch (error) {
    if (!players.length)
      $("details").innerHTML =
        "<h2>Players unavailable</h2><p>" + esc(error instanceof TypeError ? "Could not reach the published sheet." : error.message) +
        " Retrying in one minute.</p>";
  } finally {
    loading = false;
  }
}
mouseover(idleText);
if (players.length) choose(params.get("player"));
else {
  $("player").textContent = "Players";
  $("details").innerHTML = "<h2>Loading players…</h2>";
}
if (source) {
  refreshBoard();
  setInterval(() => {
    if (!document.hidden) refreshBoard();
  }, 60000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refreshBoard();
  });
}
