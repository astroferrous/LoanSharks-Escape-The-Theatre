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
      const target = goals[selected * 3 + i];
      if (target > 1)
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
    '</h2><div class="meter">' +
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
      ? "View players"
      : "Return to " + rooms[current].name) +
    "</button>";
  $("action").onclick =
    current === 4 || active
      ? playerView
      : () => {
          selected = current;
          render();
        };
}
$("rules").onclick = () =>
  modal(
    `<h2>Event rules</h2><h3>One board per player</h3><p>Raid with anyone. All nine opening tiles are available from the start. Clear all three tiles in a room to recover its key fragment.</p><h3>Count your drops</h3><p>One drop may advance every eligible opening tile. Déjà Boo tracks two copies of the same personal purple. Trick or Treating counts all purples you witness, including your own.</p><h3>Make your prediction</h3><p>Make one call before entering each raid. For Séance, call the item. For The Sixth Sense, call the item and the recipient. You can name yourself.</p><h3>Unlock Verzik's Throne Room</h3><p>Collect all three fragments to reforge the key. Only later raids count toward the finale. The first player to finish any two of the three final tiles escapes and wins.</p>`,
  );
const params = new URLSearchParams(location.search);
const players = playersFromRows([
  columns,
  ["Astroferrous", "6", "0", "1", "1", "1", "1", "1", "1", "0"],
  ["soft plum", "10", "1", "1", "1", "1", "1", "1", "2", "1", "0", "0", "1"],
  ["im ass", "0"],
  ["iHydroxityv2", "10", "1", "1", "1", "1", "1", "1", "2", "1", "1", "0", "1"],
]);
let state, selected;
function choose(name, changeLink = false) {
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
      "Sample players" +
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
$("player").onclick = playerView;
choose(params.get("player"));
