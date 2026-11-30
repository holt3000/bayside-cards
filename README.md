# Bayside Cards

Custom Home Assistant dashboard cards in the cast-panel style: Lexend type, warm day / dark night / Halloween palettes, square corners and hard shadows.

One file, `bayside-cards.js`, holds everything:

- **Cast panels** — `cast-music-panel`, `cast-recipe-panel`, `cast-weather-panel`
- **TV remote** — `tv-remote-panel`
- **Bayside mobile cards** — `bayside-*` (grid, tiles, labels, today / calendar, music and TV pop-ups, cameras, points jars, swipe squares, at-home glance, Sync Box, masonry layout, title stats)
- **Cast dashboard extras** — `cast-watch-panel`, `cast-clock`, the Halloween palette and the two-finger volume dial
- **Boys Room cast screen** — `boys-room-cast` (speaker, Plex, kids, music, birthdays and YouTube all come from the card's config)
- **Patches** for those cards (calendar merge for Week Planner, playlist row, light counting, pop-up backdrop and section colours)

## Install

HACS → ⋮ → Custom repositories → add this repo as **Dashboard**, then download it. HACS registers the resource for you.

These cards are built for one home's entities and aren't meant as a general-purpose card pack.
