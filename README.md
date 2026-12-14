# Rechenzentren-Minesweeper

Finde die Rechenzentren auf der Deutschlandkarte, ohne eins zu treffen.

Inspiriert vom [Steuer-Minesweeper](https://github.com/okfde/steuer-minesweeper) von FragDenStaat.

## Daten

Die Daten stammen von [Heisseluft.org](https://heisseluft.org) und stehen unter
[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).

## Daten neu erzeugen

Voraussetzung: Node.js ab Version 20.

```bash
# Deutschland-Umriss (Natural Earth; nur nötig, wenn er sich ändern soll)
mkdir -p tmp
curl -L -o tmp/countries.geojson https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson
node scripts/extract-germany.js

# Rechenzentren aufbereiten
npm run data
```

Tests: `npm test`