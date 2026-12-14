import { createGame, reveal, toggleFlag } from './game.js';

import { startBackground } from './background.js';

startBackground(document.querySelector('#background'));

// Symbole fürs Spielfeld
const SYMBOL_DATACENTER = '🗄️';
const SYMBOL_FLAG = '🚩';
const SYMBOL_WRONG_FLAG = '❌';

// Texte über dem Spielfeld, je nach Spielstand
const MESSAGES = {
  playing: 'Deck alle Felder ohne Rechenzentrum auf. Mit 🚩 markierst du Verdachtsfälle.',
  lost: 'Du hast ein Rechenzentrum getroffen! So viele sind in Deutschland geplant.',
  won: 'Geschafft! Du hast alle Rechenzentren umgangen.',
};

const response = await fetch('data/processed/grid.json');
const grid = await response.json();
let game = createGame(grid);
let mode = 'reveal'; // 'reveal' oder 'flag': was ein Tipp aufs Feld bewirkt

const board = document.querySelector('#board');
const status = document.querySelector('#status');
const restart = document.querySelector('#restart');
const modeReveal = document.querySelector('#mode-reveal');
const modeFlag = document.querySelector('#mode-flag');
board.style.setProperty('--cols', game.cols);
board.style.setProperty('--rows', game.rows);

/** Baut das HTML-Element für ein einzelnes Feld. */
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

  const lost = game.status === 'lost';
  const won = game.status === 'won';

  if (cell.revealed) {
    el.classList.add('revealed');
    if (cell.mine) {
      el.textContent = SYMBOL_DATACENTER;
      el.classList.add('mine', 'hit'); // das getroffene Rechenzentrum
    } else if (cell.adjacent > 0) {
      el.textContent = cell.adjacent;
      el.dataset.n = cell.adjacent;
    }
  } else if (lost && cell.mine && !cell.flagged) {
    // verloren: alle übrigen Rechenzentren zeigen
    el.classList.add('revealed', 'mine');
    el.textContent = SYMBOL_DATACENTER;
  } else if (lost && cell.flagged && !cell.mine) {
    // verloren: falsch gesetzte Flagge
    el.textContent = SYMBOL_WRONG_FLAG;
  } else if (cell.flagged || (won && cell.mine)) {
    // gesetzte Flaggen; beim Gewinnen bekommen alle Rechenzentren eine
    el.textContent = SYMBOL_FLAG;
  }

  return el;
}

/** Zeichnet das ganze Spielfeld, die Statuszeile und die Knöpfe neu. */
function render() {
  board.replaceChildren(...game.cells.flat().map(cellElement));
  status.textContent = MESSAGES[game.status];
  restart.hidden = game.status === 'playing';
  modeReveal.setAttribute('aria-pressed', mode === 'reveal');
  modeFlag.setAttribute('aria-pressed', mode === 'flag');
}

/** Liest Reihe und Spalte aus einem Feld-Button. */
function positionOf(el) {
  return [Number(el.dataset.row), Number(el.dataset.col)];
}

render();

// Tipp oder Linksklick: je nach Modus aufdecken oder Flagge setzen
board.addEventListener('click', (event) => {
  const el = event.target.closest('button.cell');
  if (!el) return;
  const [row, col] = positionOf(el);
  if (mode === 'flag') toggleFlag(game, row, col);
  else reveal(game, row, col);
  render();
});

// Rechtsklick (Computer): immer Flagge, egal welcher Modus
board.addEventListener('contextmenu', (event) => {
  const el = event.target.closest('button.cell');
  if (!el) return;
  event.preventDefault(); // kein Browser-Menü öffnen
  toggleFlag(game, ...positionOf(el));
  render();
});

// Modus wechseln
modeReveal.addEventListener('click', () => {
  mode = 'reveal';
  render();
});
modeFlag.addEventListener('click', () => {
  mode = 'flag';
  render();
});

// Neues Spiel
restart.addEventListener('click', () => {
  game = createGame(grid);
  mode = 'reveal';
  render();
});