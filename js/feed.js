const goals = [3, 1, 1, 1, 1, 2, 1, 2, 1, 2, 1, 1];
const columns = [
  "Player",
  ...rooms.flatMap((room) => room.tasks.map((tile) => tile.title)),
  "Event KC", "Costume Closet skip", "Spirit Parlour skip", "Candy Vault skip",
];
const normalize = (s) =>
  s
    .normalize("NFD")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
function playersFromRows(rows) {
  const start = rows.findIndex((row) =>
    row.some((cell) => normalize(cell) === "player"),
  );
  if (start < 0) throw Error("The roster needs a Player column.");
  const headers = rows[start].map(normalize);
  const indices = columns.map((name) => headers.indexOf(normalize(name)));
  if (indices.includes(-1))
    throw Error("Missing column: " + columns[indices.indexOf(-1)]);
  // Optional: when the host records each escape, the site ranks escapes by it.
  const escapedColumn = headers.indexOf("escapedat");
  const players = [];
  const names = new Set();
  for (const row of rows.slice(start + 1)) {
    const name = row[indices[0]]?.trim();
    if (!name) continue;
    if (/^totals?$/i.test(name)) break;
    if (names.has(name.toLowerCase())) throw Error("Duplicate player: " + name);
    names.add(name.toLowerCase());
    const values = indices.slice(1,13).map((index, i) => {
      const value = (row[index] || "0").trim();
      if (i === 9 && /^(scythe|scy)$/i.test(value)) return 1;
      const parts = value.match(/^(\d+)(?:\s*\/\s*(\d+))?$/);
      if (
        !parts ||
        Number(parts[1]) > goals[i] ||
        (parts[2] && Number(parts[2]) !== goals[i])
      )
        throw Error("Check " + columns[i + 1] + " for " + name + ".");
      return Number(parts[1]) / goals[i];
    });
    const kc = Number((row[indices[13]] || "0").replace(/,/g, ""));
    if (!Number.isSafeInteger(kc) || kc < 0) throw Error("Check Event KC for "+name);
    const earned = Math.min(3,Math.floor(kc/25));
    const bypass = [];
    for (let room=0;room<3;room++) {
      const choice = row[indices[14+room]]?.trim();
      if (!choice) continue;
      const tile = rooms[room].tasks.findIndex(task=>normalize(task.title)===normalize(choice));
      if (tile<0 || bypass.length>=earned) throw Error("Check "+columns[14+room]+" for "+name);
      const index = room*3+tile;
      bypass.push(index);
      values[index]=1;
    }
    const progress = rooms.map((_, i) => values.slice(i * 3, i * 3 + 3));
    const fragments = progress
      .slice(0, 3)
      .map((room) => room.every((value) => value === 1));
    const unlocked = fragments.every(Boolean);
    if (!unlocked) progress[3].fill(0);
    const escaped = progress[3].filter((value) => value === 1).length >= 2;
    const current = escaped ? 4 : unlocked ? 3 : fragments.indexOf(false);
    const escapedAt = escaped && escapedColumn >= 0 ? row[escapedColumn]?.trim() || "" : "";
    const escapedTime = escapedAt ? sheetTime(escapedAt) : Infinity;
    players.push({ name, kc, earned, bypass, progress, current, fragments, unlocked, escaped, escapedAt, escapedTime });
  }
  if (!players.length) throw Error("Add a player below the header row.");
  return players;
}
// Reads "2026-12-14 21:30" (the sheet's format) or anything Date.parse accepts.
function sheetTime(text) {
  const m = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  const time = m
    ? new Date(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)).getTime()
    : Date.parse(text);
  return Number.isFinite(time) ? time : Infinity;
}
