# Escape the Theatre

A static LoanSharks Theatre of Blood event board. Open index.html to preview the sample players. All artwork, fonts, CSS and JavaScript are included. The site runs directly from a GitHub Pages project path.

## Publish on GitHub Pages

1. Extract the ZIP. Upload index.html, css, js, assets and the other extracted files to the root of your GitHub repository. Keep the folder structure intact.
2. In Settings → Pages, choose Deploy from a branch, select main and /(root), then save.
3. Open the repository's Pages URL. Select a player and use View players → Copy current player link to share its board.

## Connect the tracker

1. On the sample board, click Connect sheet → Copy headers. Paste the headers into A1 of a Google Sheets tab named Progress.
2. Use one unique player name per row in column A. Fill the other columns with whole numbers. Blank cells count as zero. Use 0–10 for Trick or Treating, 0–2 for Déjà Boo and 0–1 for every other tile. Fractions such as 1/2 work when entered as plain text. The first nine tiles are open immediately. Keep the final three columns empty until the key is complete. Enter only results from subsequent raids.
3. In Google Sheets, choose File → Share → Publish to web. Select only Progress and Web page. Use the published URL containing /pubhtml and gid= followed by the tab number. This tab is public. Keep private notes in other tabs.
4. Paste the link into Connect sheet to preview it. To set the tracker for everyone, put that URL between the quotes in js/config.js and commit the change. Never put credentials or unpublished data in the repository.
5. The page checks the published tab every minute while visible. Google may take longer to republish edits. Refresh checks immediately. If a request fails, the last successfully loaded board stays visible until the next successful check.

The event host controls progress in Sheets. The site displays totals and awards each fragment independently. After all three fragments, any two of the final three tiles win. The host verifies raid dates, predictions, duplicates and any ties.

## Assets

The mansion is an original pixel-art illustration. Item sprites are OSRS inventory images from the OSRSReboxed item icon archive. RuneScape and RuneScape Bold are the RuneLite fonts used in the Coxmas project. Old School RuneScape belongs to Jagex. This is an unofficial fan event.
