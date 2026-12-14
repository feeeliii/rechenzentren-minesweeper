/**
 * Baut das Minesweeper-Spielfeld: ein Raster über Deutschland,
 * in dem jedes Feld mit einem Rechenzentrum eine Mine ist.
 *
 * Eingabe:  data/raw/germany.geojson, data/processed/datacenters.json
 * Ausgabe:  data/processed/grid.json
 */
import { readFile, writeFile } from 'node:fs/promises';
import { pointInGeometry, boundingBox } from './lib/geo.js';

const GERMANY = 'data/raw/germany.geojson';
const SITES = 'data/processed/datacenters.json';
const OUTPUT = 'data/processed/grid.json';

// Feldgröße in Grad. 0,4° Länge × 0,25° Breite ergibt in Deutschland
// ungefähr quadratische Felder von 28 × 28 km.
const CELL_WIDTH = 0.4;
const CELL_HEIGHT = 0.25;

// Zeichen im Textbild
const OUTSIDE = ' ';
const LAND = '.';
const MINE = '*';

/** Rundet weg, was Gleitkommazahlen an Ungenauigkeit mitbringen (5.6000000000000005 -> 5.6). */
function tidy(n) {
  return Number(n.toFixed(6));
}

async function main() {
  const germany = JSON.parse(await readFile(GERMANY, 'utf-8')).features[0].geometry;
  const sites = JSON.parse(await readFile(SITES, 'utf-8'));

  // 1. Rasterrand: Bounding Box auf ganze Felder auf- bzw. abrunden
  const box = boundingBox(germany);
  const west = tidy(Math.floor(box.west / CELL_WIDTH) * CELL_WIDTH);
  const east = tidy(Math.ceil(box.east / CELL_WIDTH) * CELL_WIDTH);
  const south = tidy(Math.floor(box.south / CELL_HEIGHT) * CELL_HEIGHT);
  const north = tidy(Math.ceil(box.north / CELL_HEIGHT) * CELL_HEIGHT);
  const cols = Math.round((east - west) / CELL_WIDTH);
  const rows = Math.round((north - south) / CELL_HEIGHT);

  // 2. Minen: jedes Rechenzentrum seinem Feld zuordnen
  const mines = {};
  for (const site of sites) {
    const col = Math.floor((site.lon - west) / CELL_WIDTH);
    const row = Math.floor((north - site.lat) / CELL_HEIGHT);
    if (row < 0 || row >= rows || col < 0 || col >= cols) {
      console.warn(`außerhalb des Rasters, übersprungen: ${site.name}`);
      continue;
    }
    const key = `${row},${col}`;
    mines[key] ??= [];
    mines[key].push(site.id);
  }

  // 3. Textbild: für jedes Feld prüfen, ob es Mine, Land oder außerhalb ist
  const map = [];
  for (let row = 0; row < rows; row++) {
    let line = '';
    for (let col = 0; col < cols; col++) {
      const center = [west + (col + 0.5) * CELL_WIDTH, north - (row + 0.5) * CELL_HEIGHT];
      if (mines[`${row},${col}`]) line += MINE;
      else if (pointInGeometry(center, germany)) line += LAND;
      else line += OUTSIDE;
    }
    map.push(line);
  }

  const grid = { cellWidth: CELL_WIDTH, cellHeight: CELL_HEIGHT, west, north, cols, rows, map, mines };
  await writeFile(OUTPUT, JSON.stringify(grid, null, 2) + '\n');

  // Kontrolle
  const text = map.join('');
  const mineCount = text.split(MINE).length - 1;
  const fieldCount = text.length - (text.split(OUTSIDE).length - 1);
  console.log(map.map((line) => `|${line}|`).join('\n'));
  console.log(`\nRaster:  ${cols} × ${rows}`);
  console.log(`Felder:  ${fieldCount}`);
  console.log(`Minen:   ${mineCount} (${((mineCount / fieldCount) * 100).toFixed(1)} %)`);
  console.log(`geschrieben nach ${OUTPUT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});