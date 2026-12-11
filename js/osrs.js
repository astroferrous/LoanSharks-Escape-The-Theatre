"use strict";
// In-game touches shared by the board and the leaderboard: the room bosses,
// their health bars and the music button.
const bosses = [
  { name: "The Maiden of Sugadinti", art: "assets/images/boss-maiden.png" },
  { name: "Pestilent Bloat", art: "assets/images/boss-bloat.png" },
  { name: "Sotetseg", art: "assets/images/boss-sotetseg.png" },
  { name: "Verzik Vitur", art: "assets/images/boss-verzik.png" },
];

// Share of the boss's health left: the room's tiles still to do.
// Partial tiles count, so 1 of 2 matching drops takes off half a tile.
function bossHealth(row, room) {
  const done = row.reduce((sum, value) => sum + value, 0);
  const need = room === 3 ? 2 : 3;
  return Math.max(0, 1 - Math.min(need, done) / need);
}

// The ToB health bar: green over red, with the tiles left written across it.
function bossBar(row, room, locked) {
  const boss = bosses[room];
  const hp = locked ? 1 : bossHealth(row, room);
  const need = room === 3 ? 2 : 3;
  const done = Math.min(need, row.filter((value) => value === 1).length);
  const label = locked ? "Locked" : hp === 0 ? "Defeated" : done + " / " + need + " tiles";
  const bar = document.createElement("div");
  bar.className = "bossbar" + (hp === 0 ? " dead" : "") + (locked ? " locked" : "");
  bar.setAttribute("role", "meter");
  bar.setAttribute("aria-label", boss.name + " health");
  bar.setAttribute("aria-valuemin", "0");
  bar.setAttribute("aria-valuemax", "100");
  bar.setAttribute("aria-valuenow", String(Math.round(hp * 100)));
  bar.setAttribute("aria-valuetext", label);
  const name = document.createElement("span");
  name.className = "boss-name";
  name.textContent = boss.name;
  const track = document.createElement("span");
  track.className = "hp";
  const fill = document.createElement("i");
  fill.style.width = hp * 100 + "%";
  const text = document.createElement("b");
  text.textContent = label;
  track.append(fill, text);
  bar.append(name, track);
  return bar;
}

// Music: off until the visitor asks for it.
(function music() {
  const button = document.getElementById("music");
  const track = document.getElementById("track");
  if (!button || !track) return;
  track.volume = 0.35;
  const show = () => {
    const playing = !track.paused;
    button.setAttribute("aria-pressed", String(playing));
    button.title = playing ? "Stop the music" : "Play Welcome to the Theatre";
  };
  button.addEventListener("click", () => {
    if (track.paused) track.play().catch(() => {});
    else track.pause();
  });
  track.addEventListener("play", show);
  track.addEventListener("pause", show);
})();
