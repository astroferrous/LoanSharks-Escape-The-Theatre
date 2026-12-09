"use strict";
// Reads the published Progress tab named in js/config.js.
// With no link set, the tracker shows the sample roster from js/roster.js.
const source = defaultSheet.trim();
const cacheKey = "escape-theatre-progress-v1:" + source;

function sheetURL(address) {
  const link = new URL(address);
  const match = link.pathname.match(
    /^\/spreadsheets\/d\/e\/([a-zA-Z0-9_-]+)\/pub(?:html)?(?:\/sheet)?\/?$/,
  );
  if (link.origin !== "https://docs.google.com" || !match)
    throw Error("js/config.js needs the published Google Sheets tab link.");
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

function tableRows(html) {
  const template = document.createElement("template");
  template.innerHTML = html;
  return Array.from(template.content.querySelectorAll("table tr"), (row) =>
    Array.from(row.cells)
      .filter((cell) => cell.tagName === "TD")
      .map((cell) => cell.textContent.trim()),
  );
}

async function loadRows() {
  const url = new URL(sheetURL(source));
  url.searchParams.set("_refresh", Date.now());
  const response = await fetch(url, {
    credentials: "omit",
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw Error("Google returned HTTP " + response.status + ".");
  const rows = tableRows(await response.text());
  playersFromRows(rows); // Throws on a malformed sheet before it replaces the board.
  return rows;
}

function cachedSnapshot() {
  try {
    const saved = JSON.parse(localStorage.getItem(cacheKey));
    if (saved && Array.isArray(saved.rows)) {
      playersFromRows(saved.rows);
      return saved;
    }
  } catch {}
  return null;
}
