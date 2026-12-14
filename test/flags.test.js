import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, reveal, toggleFlag } from '../src/game.js';

// Gleiches Feld wie in reveal.test.js
const grid = {
  rows: 3,
  cols: 5,
  map: ['..*..', '..*..', '..*..'],
  mines: { '0,2': [1], '1,2': [2], '2,2': [3] },
};

test('Flagge setzen und wieder entfernen', () => {
  const game = createGame(grid);
  toggleFlag(game, 0, 0);
  assert.equal(game.cells[0][0].flagged, true);
  toggleFlag(game, 0, 0);
  assert.equal(game.cells[0][0].flagged, false);
});

test('ein Feld mit Flagge lässt sich nicht aufdecken', () => {
  const game = createGame(grid);
  toggleFlag(game, 1, 2);
  reveal(game, 1, 2);
  assert.equal(game.status, 'playing');
  assert.equal(game.cells[1][2].revealed, false);
});

test('aufgedeckte Felder bekommen keine Flagge', () => {
  const game = createGame(grid);
  reveal(game, 0, 1);
  toggleFlag(game, 0, 1);
  assert.equal(game.cells[0][1].flagged, false);
});

test('gewonnen, wenn alle Felder ohne Mine aufgedeckt sind', () => {
  const game = createGame(grid);
  reveal(game, 0, 0); // linke Seite
  assert.equal(game.status, 'playing');
  reveal(game, 0, 4); // rechte Seite
  assert.equal(game.status, 'won');
});