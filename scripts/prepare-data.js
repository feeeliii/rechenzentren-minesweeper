import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { parseCsv } from './lib/csv.js';

const INPUT = 'data/raw/datacenters.csv';
const OUTPUT_DIR = 'data/processed';
const OUTPUT = `${OUTPUT_DIR}/datacenters.json`;
// Nachkommastellen beim Vergleichen von Koordinaten.
// 3 Stellen entsprechen etwa 100 Metern.
const COORD_PRECISION = 3;

// Spaltennamen in der CSV 
const COLUMNS = {
  name: 'Name des RZ (Recherche)',
  operator: 'Betreiber (Recherche)',
  owner: 'Eigentümer (Recherche)',
  ownerCountry: 'Sitz des Eigentümers (Recherche)',
  type: 'Art des RZ (Expertenmeinung)',
  state: 'Region (Recherche)',
  city: 'Stadt (Recherche)',
  lat: 'Latitude',
  lon: 'Longitude',
  gridKw: 'Netzanschluss (kW) (Recherche)',
  itKw: 'Stromkapazität für IT (kW) (Recherche)',
  plannedStart: 'Geplante Inbetriebnahme (Recherche)',
};

/** Leere Felder und "Unknown" werden zu null. */
function clean(value) {
  const v = (value ?? '').trim();
  return v === '' || v.toLowerCase() === 'unknown' ? null : v;
}

/** Text -> Zahl, leere Felder -> null. */
function toNumber(value) {
  const v = clean(value);
  return v === null ? null : Number(v);
}

/** Leistung in MW: der höhere Wert aus Netzanschluss und IT-Kapazität (beide in kW). */
function toMegawatt(gridKw, itKw) {
  const values = [gridKw, itKw].filter((v) => v !== null);
  return values.length > 0 ? Math.max(...values) / 1000 : null;
}

/** Wandelt die CSV-Zeilen in Objekte um. */
function toRecords(rows) {
    const headerIndex = rows.findIndex((row) => row[0] === COLUMNS.name);
  if (headerIndex === -1) throw new Error('Kopfzeile nicht gefunden');

  const header = rows[headerIndex];
  const col = (key) => header.indexOf(COLUMNS[key]);
  const sourceCols = header
    .map((title, i) => (title.startsWith('Verifizierte Quelle') ? i : -1))
    .filter((i) => i !== -1);

  return rows
    .slice(headerIndex + 1)
    .filter((row) => clean(row[col('name')]) !== null)
    .map((row) => {
      const get = (key) => clean(row[col(key)]);
      return {
        name: get('name'),
        operator: get('operator'),
        owner: get('owner'),
        ownerCountry: get('ownerCountry'),
        type: get('type'),
        state: get('state'),
        city: get('city'),
        lat: toNumber(get('lat')),
        lon: toNumber(get('lon')),
        mw: toMegawatt(toNumber(get('gridKw')), toNumber(get('itKw'))),
        plannedStart: get('plannedStart'),
        sources: sourceCols.map((i) => clean(row[i])).filter(Boolean),
      };
    });
}


/** Erkennt Bauphasen am Namen: "… - Phase 1", "… Phase II". */
function isPhase(name) {
  return /Phase\s+\w+$/i.test(name);
}

/** Entfernt die Phasen-Angabe: "Amberg - Phase 1" -> "Amberg". */
function stripPhase(name) {
  return name.replace(/\s*-?\s*Phase\s+\w+$/i, '').trim();
}

/** Fasst Einträge mit (fast) gleichen Koordinaten zu einem Standort zusammen. */
function mergeByLocation(records) {
  // 1. Gruppieren: gleiche gerundete Koordinaten -> gleiche Gruppe
  const groups = new Map();
  for (const rec of records) {
    const key = `${rec.lat.toFixed(COORD_PRECISION)},${rec.lon.toFixed(COORD_PRECISION)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(rec);
  }

  // 2. Jede Gruppe zu einem Standort machen
  return [...groups.values()].map((group) => {
    const first = group[0];
    const mws = group.map((g) => g.mw).filter((v) => v !== null);

    // Bauphasen addieren sich. Andere Einträge am selben Ort sind meist
    // doppelt erfasste Projekte, da nehmen wir nur den größten Wert.
    const allPhases = group.every((g) => isPhase(g.name));
    let mw = null;
    if (mws.length > 0) {
      mw = allPhases ? mws.reduce((a, b) => a + b, 0) : Math.max(...mws);
    }

    return {
      ...first,
      name: allPhases ? stripPhase(first.name) : first.name,
      mw,
      mergedFrom: group.length > 1 ? group.map((g) => g.name) : undefined,
      sources: [...new Set(group.flatMap((g) => g.sources))],
    };
  });
}







async function main() {
  const text = await readFile(INPUT, 'utf-8');
  const records = toRecords(parseCsv(text, ';'));

  const located = records.filter((r) => !/standort unbekannt/i.test(r.name));
  const sites = mergeByLocation(located).map((site, i) => ({ id: i + 1, ...site }));

  await mkdir(OUTPUT_DIR, { recursive: true });
  await writeFile(OUTPUT, JSON.stringify(sites, null, 2) + '\n');

  console.log(`Rechenzentren:          ${records.length}`);
  console.log(`ohne genauen Standort:  ${records.length - located.length}`);
  console.log(`Standorte:              ${sites.length}`);
  console.log(`geschrieben nach ${OUTPUT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});