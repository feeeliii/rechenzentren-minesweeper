/**
 * Holt hoffentlich den Umriss von Deutschland aus der Natural-Earth-Weltkarte.
 *
 * Eingabe:  tmp/countries.geojson
 * Ausgabe:  data/raw/germany.geojson
 */
import { readFile, writeFile } from 'node:fs/promises';
import { boundingBox } from './lib/geo.js';

const INPUT = 'tmp/countries.geojson';
const OUTPUT = 'data/raw/germany.geojson';


async function main() {
  const world = JSON.parse(await readFile(INPUT, 'utf-8'));

  const germany = world.features.find((f) => f.properties.ADM0_A3 === 'DEU');
  if (!germany) throw new Error('Deutschland nicht gefunden');

  const output = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { name: 'Deutschland', source: 'Natural Earth 1:50m, Public Domain' },
        geometry: germany.geometry,
      },
    ],
  };
  await writeFile(OUTPUT, JSON.stringify(output) + '\n');

  // Ein paar Eckdaten zur Kontrolle
  const box = boundingBox(germany.geometry);
  console.log(`Geometrie: ${germany.geometry.type}`);
  console.log(`Länge:     ${box.west.toFixed(2)} bis ${box.east.toFixed(2)}`);
  console.log(`Breite:    ${box.south.toFixed(2)} bis ${box.north.toFixed(2)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});