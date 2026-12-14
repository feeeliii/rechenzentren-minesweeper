/**
 * Ray Casting => Wir ziehen vom Punkt aus eine gedachte Linie
 * nach rechts und zählen, wie oft sie den Rand kreuzt.
 * Ungerade Anzahl -> innen, gerade Anzahl -> außen.
 *
 * @param {[number, number]} point - [lon, lat]
 * @param {[number, number][]} ring - geschlossene Liste von Punkten
 * @returns {boolean}
 */
export function pointInRing([x, y], ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    // Kreuzt die Kante (j -> i) die Höhe y, und liegt der Schnittpunkt rechts vom Punkt?
    const crossesY = yi > y !== yj > y;
    if (crossesY && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

/**
 * Liegt ein Punkt innerhalb eines Polygons? Erster Ring = Außenrand, alle weiteren = Löcher.
 */
function pointInPolygon(point, rings) {
  const [outer, ...holes] = rings;
  return pointInRing(point, outer) && !holes.some((hole) => pointInRing(point, hole));
}

/**
 * Liegt ein Punkt innerhalb einer GeoJSON-Geometrie (Polygon oder MultiPolygon)?
 *
 * @param {[number, number]} point - [lon, lat]
 * @param {{type: string, coordinates: any}} geometry
 * @returns {boolean}
 */
export function pointInGeometry(point, geometry) {
  if (geometry.type === 'Polygon') return pointInPolygon(point, geometry.coordinates);
  if (geometry.type === 'MultiPolygon') {
    return geometry.coordinates.some((polygon) => pointInPolygon(point, polygon));
  }
  throw new Error(`Unerwarteter Geometrietyp: ${geometry.type}`);
}


/** Alle Ringe einer Geometrie, egal ob Polygon oder MultiPolygon. */
export function ringsOf(geometry) {
  if (geometry.type === 'Polygon') return geometry.coordinates;
  if (geometry.type === 'MultiPolygon') return geometry.coordinates.flat();
  throw new Error(`Unerwarteter Geometrietyp: ${geometry.type}`);
}

/** Kleinstes Rechteck, das die ganze Geometrie umschließt. */
export function boundingBox(geometry) {
  const points = ringsOf(geometry).flat();
  const lons = points.map(([lon]) => lon);
  const lats = points.map(([, lat]) => lat);
  return {
    west: Math.min(...lons),
    east: Math.max(...lons),
    south: Math.min(...lats),
    north: Math.max(...lats),
  };
}