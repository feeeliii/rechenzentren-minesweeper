import { createGame, reveal, toggleFlag } from './game.js';

const response = await fetch('data/processed/grid.json');
const grid = await response.json();
const game = createGame(grid);

const board = document.querySelector('#board');
board.style.setProperty('--cols', game.cols);

function cellElement(cell) {
  if (!cell.inGame) {
    const el = document.createElement('div');
    el.className = 'cell outside';
    return el;
  }

  const el = document.createElement('button');
  el.className = 'cell';
  el.dataset.row = cell.row;
  el.dataset.col = cell.col;

  if (cell.revealed) {
    el.classList.add('revealed');
    if (cell.mine) el.textContent = '💥';
    else if (cell.adjacent > 0) el.textContent = cell.adjacent;
  } else if (cell.flagged) {
    el.textContent = '🚩';
  }

  return el;
}

/** Zeichnet das ganze Spielfeld neu. */
function render() {
  board.replaceChildren(...game.cells.flat().map(cellElement));
}

render();


// Linksklick: aufdecken
board.addEventListener('click', (event) => {
  const el = event.target.closest('button.cell');
  if (!el) return;
  reveal(game, Number(el.dataset.row), Number(el.dataset.col));
  render();
});

// Rechtsklick: Flagge setzen oder entfernen
board.addEventListener('contextmenu', (event) => {
  const el = event.target.closest('button.cell');
  if (!el) return;
  event.preventDefault(); // kein Browser-Menü öffnen
  toggleFlag(game, Number(el.dataset.row), Number(el.dataset.col));
  render();
});