import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, neighbors } from '../src/game.js';

// Kleines Testfeld, 3 × 3:
//   . * .
//   . . .
//     . .     <- unten links liegt außerhalb
const grid = {
  rows: 3,
  cols: 3,
  map: ['.*.', '...', ' ..'],
  mines: { '0,1': [7] },
};

test('erzeugt alle Felder mit Position', () => {
  const game = createGame(grid);
  assert.equal(game.cells.length, 3);
  assert.equal(game.cells[0].length, 3);
  assert.equal(game.cells[2][1].row, 2);
  assert.equal(game.cells[2][1].col, 1);
});

test('erkennt Felder außerhalb von Deutschland', () => {
  const game = createGame(grid);
  assert.equal(game.cells[2][0].inGame, false);
  assert.equal(game.cells[2][1].inGame, true);
});

test('erkennt Minen und merkt sich die Rechenzentren', () => {
  const game = createGame(grid);
  assert.equal(game.cells[0][1].mine, true);
  assert.deepEqual(game.cells[0][1].siteIds, [7]);
  assert.equal(game.cells[1][1].mine, false);
});

test('zählt die Minen in der Nachbarschaft', () => {
  const game = createGame(grid);
  assert.equal(game.cells[0][0].adjacent, 1); // neben der Mine
  assert.equal(game.cells[1][2].adjacent, 1); // schräg neben der Mine
  assert.equal(game.cells[2][2].adjacent, 0); // zu weit weg
});

test('Nachbarn: Felder außerhalb und jenseits des Rands zählen nicht', () => {
  const game = createGame(grid);
  // Ecke oben links hat nur 3 Nachbarn
  assert.equal(neighbors(game, 0, 0).length, 3);
  // unten Mitte: (2,0) liegt außerhalb, darum 4 statt 5
  assert.equal(neighbors(game, 2, 1).length, 4);
});

test('ein neues Spiel läuft und nichts ist aufgedeckt', () => {
  const game = createGame(grid);
  assert.equal(game.status, 'playing');
  assert.equal(game.cells.flat().some((c) => c.revealed || c.flagged), false);
});