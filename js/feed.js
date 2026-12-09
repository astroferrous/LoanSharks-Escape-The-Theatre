const goals = [10, 1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1];
const columns = [
  "Player",
  ...rooms.flatMap((room) => room.tasks.map((tile) => tile.title)),
];
const normalize = (s) =>
  s
    .normalize("NFD")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
function sheetURL(address) {
  const link = new URL(address);
  const match = link.pathname.match(
    /^\/spreadsheets\/d\/e\/([a-zA-Z0-9_-]+)\/pub(?:html)?(?:\/sheet)?\/?$/,
  );
  if (link.origin !== "https://docs.google.com" || !match)
    throw Error("Use the published Google Sheets tab link.");
  const gid =
    link.searchParams.get("gid") ||
    new URLSearchParams(link.hash.slice(1)).get("gid");
  if (!gid || !/^\d+$/.test(gid))
    throw Error("Publish the Progress tab individually and include its gid.");
  return (
    "https://docs.google.com/spreadsheets/d/e/" +
    match[1] +
    "/pubhtml/sheet?headers=false&gid=" +
    gid
  );
}
function parseTable(html) {
  const template = document.createElement("template");
  template.innerHTML = html;
  return Array.from(template.content.querySelectorAll("table tr"), (row) =>
    Array.from(row.cells)
      .filter((cell) => cell.tagName === "TD")
      .map((cell) => cell.textContent.trim()),
  );
}
function playersFromRows(rows) {
  const start = rows.findIndex((row) =>
    row.some((cell) => normalize(cell) === "player"),
  );
  if (start < 0) throw Error("The published tab needs a Player column.");
  const headers = rows[start].map(normalize);
  const indices = columns.map((name) => headers.indexOf(normalize(name)));
  if (indices.includes(-1))
    throw Error("Missing column: " + columns[indices.indexOf(-1)]);
  const players = [];
  const names = new Set();
  for (const row of rows.slice(start + 1)) {
    const name = row[indices[0]]?.trim();
    if (!name) continue;
    if (/^totals?$/i.test(name)) break;
    if (names.has(name.toLowerCase())) throw Error("Duplicate player: " + name);
    names.add(name.toLowerCase());
    const values = indices.slice(1).map((index, i) => {
      const value = (row[index] || "0").trim();
      const parts = value.match(/^(\d+)(?:\s*\/\s*(\d+))?$/);
      if (
        !parts ||
        Number(parts[1]) > goals[i] ||
        (parts[2] && Number(parts[2]) !== goals[i])
      )
        throw Error("Check " + columns[i + 1] + " for " + name + ".");
      return Number(parts[1]) / goals[i];
    });
    const progress = rooms.map((_, i) => values.slice(i * 3, i * 3 + 3));
    const fragments = progress
      .slice(0, 3)
      .map((room) => room.every((value) => value === 1));
    const unlocked = fragments.every(Boolean);
    if (!unlocked) progress[3].fill(0);
    const escaped = progress[3].filter((value) => value === 1).length >= 2;
    const current = escaped ? 4 : unlocked ? 3 : fragments.indexOf(false);
    players.push({ name, progress, current, fragments, unlocked, escaped });
  }
  if (!players.length) throw Error("Add a player below the header row.");
  return players;
}
