# Advent Calendar

24 doors. Each one unlocks at midnight (viewer's local time) on its December day and plays a Christmas song from YouTube.

Live at https://ankaskowron.github.io/advent-calendar/

## Files
- `index.html`, `style.css`, `script.js` — the calendar
- `config.js` — title, year, image names and the songs. The songs are **scrambled**
  so nobody can peek; this file is generated, don't edit it by hand.
- `images/01.jpg` … `images/24.jpg` — door pictures

## Changing songs
The readable song list lives only on the owner's computer, in
`advent-calendar-songs/songs.js` (next to this folder, not on GitHub).
Edit it, then double-click `advent-calendar-songs/Zaszyfruj piosenki.command`:
it rewrites `config.js` here with the songs scrambled. Then upload `config.js` to GitHub.

## Preview before December
Double-click **`Preview advent calendar.command`** (next to this folder). It opens the
calendar with all doors open and working videos. Close the Terminal window to stop.
Don't double-click `index.html` itself: YouTube refuses to play on pages opened straight
from a file (Error 153). Any date works: add `?date=2026-12-10` to the address.
This only works on your own computer — on the published site it is ignored.

## Updating the site
On github.com open the repo → *Add file → Upload files* → drag the changed files → *Commit changes*.
The site refreshes about a minute later.

## Note
The scrambling stops anyone from simply reading the song list. A programmer who really
wanted to could still unscramble it — for an advent calendar that's fine.
