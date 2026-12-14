import { createGame } from './game.js';

const response = await fetch('data/processed/grid.json');
const grid = await response.json();
const game = createGame(grid);

console.log('Spiel geladen:', game);