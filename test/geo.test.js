import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pointInRing, pointInGeometry } from '../scripts/lib/geo.js';

// Ein Quadrat von (0,0) bis (10,10). Punkte sind [lon, lat].
const square = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]];



test('Punkt in der Mitte liegt im Ring', () => {
  assert.equal(pointInRing([5, 5], square), true);
});

test('Punkt außerhalb liegt nicht im Ring', () => {
  assert.equal(pointInRing([15, 5], square), false);
  assert.equal(pointInRing([5, -1], square), false);
});

test('funktioniert auch bei nicht-rechteckigen Formen', () => {
  // L-Form: unten breit & oben schmal
  const lShape = [[0, 0], [10, 0], [10, 5], [5, 5], [5, 10], [0, 10], [0, 0]];
  assert.equal(pointInRing([2, 8], lShape), true); // im oberen linken Teil
  assert.equal(pointInRing([8, 8], lShape), false); // in der "Ecke", die fehlt
});

test('Polygon mit Loch: Punkt im Loch zählt nicht', () => {
  const hole = [[4, 4], [6, 4], [6, 6], [4, 6], [4, 4]];
  const polygon = { type: 'Polygon', coordinates: [square, hole] };
  assert.equal(pointInGeometry([2, 2], polygon), true);
  assert.equal(pointInGeometry([5, 5], polygon), false);
});

test('MultiPolygon: Punkt in irgendeinem Teil zählt', () => {
  const island = [[20, 20], [22, 20], [22, 22], [20, 22], [20, 20]];
  const multi = { type: 'MultiPolygon', coordinates: [[square], [island]] };
  assert.equal(pointInGeometry([5, 5], multi), true);
  assert.equal(pointInGeometry([21, 21], multi), true);
  assert.equal(pointInGeometry([15, 15], multi), false);
});