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
function render() {
  const { current, progress } = state;
  $("player").textContent = state.name;
  const next = state.earned < 3 ? " · Next at " + (state.earned+1)*25 + " KC" : "";
  $("keyStatus").textContent = state.kc + " KC · Skeleton Key fragments: " + (state.earned-state.bypass.length) + " available, " + state.bypass.length + " used" + next;
  $("progress").innerHTML = keys
    .map(
      (key, i) =>
        '<span class="key ' +
        (state.fragments[i] ? "earned" : "") +
        '">' +
        icon(keyIcons[i]) +
        (state.fragments[i] ? "✓ " : "") +
        key +
        "</span>",
    )
    .join('<span class="line"></span>');
  $("doors").innerHTML = rooms
    .map((room, i) => {
      const status =
        i === 3
          ? state.escaped
            ? "cleared"
            : state.unlocked
              ? "current"
              : "locked"
          : state.fragments[i]
            ? "cleared"
            : "current";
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
  [...$("doors").children].forEach(
    (button, i) =>
      (button.onclick = () => {
        selected = i;
        render();
        if (innerWidth <= 1000)
          $("details").scrollIntoView({ block: "nearest", behavior: "smooth" });
      }),
  );
  const row = progress[selected],
    locked = selected === 3 && !state.unlocked,
    active =
      selected === 3
        ? state.unlocked && !state.escaped
        : !state.fragments[selected];
  const room = rooms[selected];
  const tasks = room.tasks
    .map(({ title, desc, icons }, i) => {
      const done = row[i] === 1;
      let detail = desc;
      const skipped = state.bypass.includes(selected*3+i);
      const target = goals[selected * 3 + i];
      if (skipped) detail += " (Skeleton Key fragment)";
      else if (target > 1 && !done)
        detail += " (" + Math.round(row[i] * target) + "/" + target + ")";
      return (
        '<div class="task ' +
        (done ? "complete" : "") +
        '" ><span class="slot ' +
        (icons.length === 1 ? "single" : "") +
        '">' +
        icons.map(icon).join("") +
        "</span><span><strong>" +
        title +
        "</strong><small>" +
        detail +
        '</small></span><span class="check">' +
        (done ? "✓" : "") +
        "</span></div>"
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
  $("details").innerHTML =
    '<div class="row"><span class="status">' +
    (locked ? "Locked" : active ? "Open room" : "Room cleared") +
    '</span><span class="count">' +
    row.filter((n) => n === 1).length +
    (selected === 3 ? " / 3 tiles · Need 2" : " / 3 tiles") +
    "</span></div><h2>" +
    room.name +
    '</h2><small>One purple, one tile per player.</small><div class="meter">' +
    row.map((n) => '<i class="' + (n === 1 ? "done" : "") + '"></i>').join("") +
    '</div><div class="tasks">' +
    tasks +
    '</div><div class="reward"><div>' +
    icon(selected === 3 ? (locked ? 20608 : 22516) : keyIcons[selected]) +
    "<span><small>" +
    (locked ? "Requires" : active ? "Room reward" : "Earned") +
    "</small><b>" +
    reward +
    '</b></span></div></div><button class="primary" id="action">' +
    (current === 4 || active
      ? "Show Full Board"
      : "Return to " + rooms[current].name) +
    "</button>";
  $("action").onclick =
    current === 4 || active
      ? () => location.assign(fullBoardLink(state.name))
      : () => {
          selected = current;
          render();
        };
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
function playerView() {
  const ranking = [...players].sort(
    (left, right) => score(right) - score(left),
  );
  function score(t) {
    return t.progress.flat().reduce((sum, n) => sum + (n === 1 ? 10 : n), 0);
  }
  modal(
    "<h2>" +
      icon(22711) +
      " " +
      (source ? "Players" : "Sample players") +
      "</h2>" +
      ranking
        .map(
          (player, i) =>
            '<button class="standing" data-index="' +
            i +
            '"><strong>' +
            esc(player.name) +
            "</strong><span>" +
            player.progress.flat().filter((n) => n === 1).length +
            "/12</span><small>" +
            (player.escaped
              ? "Escaped!"
              : player.unlocked
                ? "Throne Room"
                : player.fragments.filter(Boolean).length + " / 3 fragments") +
            "</small></button>",
        )
        .join("") +
      '<button id="copy" class="secondary">Copy current player link</button>',
  );
  document.querySelectorAll(".standing").forEach(
    (b) =>
      (b.onclick = () => {
        choose(ranking[Number(b.dataset.index)].name, true);
        close();
      }),
  );
  $("copy").onclick = async () => {
    choose(state.name, true);
    try {
      await navigator.clipboard.writeText(location.href);
      $("copy").textContent = "Link copied";
    } catch {
      $("copy").textContent = "Copy the address bar link";
    }
  };
}
$("player").onclick = () => players.length && playerView();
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
    if ($("modal").open && $("copy")) playerView();
  } catch (error) {
    if (!players.length)
      $("details").innerHTML =
        "<h2>Players unavailable</h2><p>" + esc(error instanceof TypeError ? "Could not reach the published sheet." : error.message) +
        " Retrying in one minute.</p>";
  } finally {
    loading = false;
  }
}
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
