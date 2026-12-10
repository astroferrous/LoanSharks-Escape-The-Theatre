# Escape the Theatre

A static LoanSharks Theatre of Blood event board. Open index.html to preview the sample players. All artwork, fonts, CSS and JavaScript are included. The site runs directly from a GitHub Pages project path.

## One purple, one tile

Each player may credit a witnessed purple to one eligible tile, including in the finale. Two players can choose different tiles for the same drop. Both drops for Haunted Mirror or Déjà Boo must be dedicated to that tile. Pet and non-purple objectives can still count in the same raid.

## Event Board

![Event Board](images/Escape-the-Theatre-7-Day-Board.png)

## Tile Guide

![Tile Guide](images/Escape-the-Theatre-7-Day-Tile-Guide.png)

## Event Rules

![Event Rules](images/Escape-the-Theatre-7-Day-Event-Rules.png)

## Publish on GitHub Pages

1. Extract the ZIP. Upload index.html, css, js, assets, images and the other extracted files to the root of your GitHub repository. Keep the folder structure intact.
2. In Settings → Pages, choose Deploy from a branch, select main and /(root), then save.
3. Open the repository's Pages URL. Select a player and use Players → Copy current player link to share its board. Show Full Board in the room panel opens that player on the leaderboard.

## Tracker

`progress.html` is the clan tracker, styled after the Coxmas bingo leaderboard. The overview ranks every player with a mini board (one row per room, the Throne Room last), shows who is one tile from their next fragment or from escaping, and flags unspent Skeleton Key fragments. Click a player, or open `progress.html?player=Name`, for their four rooms, tile counts and KC. Both pages link to each other from the header.

## Player data

Progress lives in a Google Sheet. `sheet/Escape The Theatre.xlsx` is the template (import it with File → Import → Upload → Replace spreadsheet). Its Host guide tab explains each column. `sheet/build_sheet.py` regenerates it (`python sheet/build_sheet.py out.xlsx`).

- **Progress** is the only tab to publish. Row 3 holds the headers the site looks for: Player, the twelve tiles in room order, Event KC, the three room skip columns and the optional Escaped at. Cells use dropdowns. Calculated columns flag problems such as more Skeleton Keys spent than earned or duplicate names. The site stops reading at the TOTAL row.
- **Signups**, **Drops** and **Stats** stay private. Stats has tile completion, milestones, the escape podium and purple totals with charts.

To go live, publish only the Progress tab (File → Share → Publish to web → Progress → Web page) and paste its `/pubhtml` link with `gid=` between the quotes in `js/config.js`. Both the board and the tracker then read the sheet every minute while visible. The tracker waits for two matching reads before showing a change. Each page saves the last good read in the browser, so a failed check or a sheet mistake keeps the previous board up. With no link set, both pages show the sample roster in `js/roster.js`.

Haunted Mirror uses 1 for your own drop and 2 for the subsequent match from another raider. King Size Candy Bar takes 1/2 and 2/2 for personal purples, or Scythe. The board displays totals and cannot detect reuse of a drop across tiles; the Drops tab is there to settle that.

## Assets

The mansion is an original pixel-art illustration. Item sprites are OSRS inventory images from the OSRSReboxed item icon archive. RuneScape and RuneScape Bold are the RuneLite fonts used in the Coxmas project. Old School RuneScape belongs to Jagex. This is an unofficial fan event.
