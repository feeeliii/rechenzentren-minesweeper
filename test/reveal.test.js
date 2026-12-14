import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, reveal } from '../src/game.js';

// 5 × 3, eine Wand aus Minen in der Mitte:
//   . . * . .
//   . . * . .
//   . . * . .
const grid = {
  rows: 3,
  cols: 5,
  map: ['..*..', '..*..', '..*..'],
  mines: { '0,2': [1], '1,2': [2], '2,2': [3] },
};

/** Hilfsfunktion: Textbild der aufgedeckten Felder, z. B. "##...". */
function revealedMap(game) {
  return game.cells.map((line) => line.map((c) => (c.revealed ? '#' : '.')).join(''));
}

test('ein Feld mit Zahl deckt nur sich selbst auf', () => {
  const game = createGame(grid);
  reveal(game, 0, 1);
  assert.deepEqual(revealedMap(game), ['.#...', '.....', '.....']);
});

test('ein leeres Feld deckt die Umgebung bis zu den Zahlen auf', () => {
  const game = createGame(grid);
  reveal(game, 0, 0);
  assert.deepEqual(revealedMap(game), ['##...', '##...', '##...']);
  assert.equal(game.status, 'playing');
});

test('eine Mine aufdecken heißt verlieren', () => {
  const game = createGame(grid);
  reveal(game, 1, 2);
  assert.equal(game.status, 'lost');
  assert.equal(game.hit, game.cells[1][2]);
});

test('nach dem Spielende passiert nichts mehr', () => {
  const game = createGame(grid);
  reveal(game, 1, 2);
  reveal(game, 0, 0);
  assert.equal(game.cells[0][0].revealed, false);
});

test('Klicks außerhalb des Rasters werden ignoriert', () => {
  const game = createGame(grid);
  assert.doesNotThrow(() => reveal(game, 99, 99));
  assert.doesNotThrow(() => reveal(game, -1, 0));
});