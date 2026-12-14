/**
 * Holt hoffentlich den Umriss von Deutschland aus der Natural-Earth-Weltkarte.
 *
 * Eingabe:  tmp/countries.geojson
 * Ausgabe:  data/raw/germany.geojson
 */
import { readFile, writeFile } from 'node:fs/promises';

const INPUT = 'tmp/countries.geojson';
const OUTPUT = 'data/raw/germany.geojson';

/** Alle Ringe einer Geometrie, egal ob Polygon oder MultiPolygon. */
function ringsOf(geometry) {
  if (geometry.type === 'Polygon') return geometry.coordinates;
  if (geometry.type === 'MultiPolygon') return geometry.coordinates.flat();
  throw new Error(`Unerwarteter Geometrietyp: ${geometry.type}`);
}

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
  const points = ringsOf(germany.geometry).flat();
  const lons = points.map(([lon]) => lon);
  const lats = points.map(([, lat]) => lat);
  console.log(`Geometrie: ${germany.geometry.type}`);
  console.log(`Punkte:    ${points.length}`);
  console.log(`Länge:     ${Math.min(...lons).toFixed(2)} bis ${Math.max(...lons).toFixed(2)}`);
  console.log(`Breite:    ${Math.min(...lats).toFixed(2)} bis ${Math.max(...lats).toFixed(2)}`);
  console.log(`geschrieben nach ${OUTPUT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});