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
  lost: 'Du hast ein Rechenzentrum getroffen! Die Karte zeigt neue Rechenzentrumsprojekte in Deutschland. Tipp auf eins für Details.',
  won: 'Geschafft! Du hast alle Rechenzentrumsprojekte umgangen. Tipp auf eins für Details.',
};

// Wartezeit, bevor nach dem Verlieren die Infokarte aufgeht,
// damit man erst sieht, wie alle Rechenzentren aufleuchten
const INFO_DELAY_MS = 800;

/** Lädt eine JSON-Datei vom Server. */
async function loadJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path} konnte nicht geladen werden (${response.status})`);
  return response.json();
}

const [grid, sites] = await Promise.all([
  loadJson('data/processed/grid.json'),
  loadJson('data/processed/datacenters.json'),
]);
const sitesById = new Map(sites.map((site) => [site.id, site]));

let game = createGame(grid);
let mode = 'reveal'; // 'reveal' oder 'flag': was ein Tipp aufs Feld bewirkt

const board = document.querySelector('#board');
const status = document.querySelector('#status');
const restart = document.querySelector('#restart');
const modeReveal = document.querySelector('#mode-reveal');
const modeFlag = document.querySelector('#mode-flag');
const info = document.querySelector('#info');
const infoContent = document.querySelector('#info-content');
board.style.setProperty('--cols', game.cols);
board.style.setProperty('--rows', game.rows);

const formatMw = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 });
const formatDate = new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric' });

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

/** Hilfsfunktion: ein Element mit Text erzeugen. */
function textElement(tag, text, className) {
  const el = document.createElement(tag);
  el.textContent = text;
  if (className) el.className = className;
  return el;
}

/** Baut die Infos zu einem Rechenzentrum. */
function siteElement(site) {
  const el = document.createElement('article');
  el.className = 'site';
  el.append(textElement('h3', site.name));

  const facts = [
    ['Betreiber', site.operator ?? 'unbekannt'],
    ['Eigentümer', site.owner ?? 'unbekannt'],
    ['Sitz des Eigentümers', site.ownerCountry ?? 'unbekannt'],
    ['Ort', [site.city, site.state].filter(Boolean).join(', ') || 'unbekannt'],
    ['Leistung', site.mw === null ? 'unbekannt' : `${formatMw.format(site.mw)} MW`],
    ['Geplante Inbetriebnahme', site.plannedStart ? formatDate.format(new Date(site.plannedStart)) : 'unbekannt'],
  ];
  const list = document.createElement('dl');
  for (const [label, value] of facts) {
    list.append(textElement('dt', label), textElement('dd', value));
  }
  el.append(list);

  return el;
}

/** Öffnet die Infokarte für ein Minenfeld. */
function showInfo(cell) {
  const cellSites = cell.siteIds.map((id) => sitesById.get(id));
  const heading = cellSites.length === 1
    ? 'Rechenzentrum in diesem Feld'
    : `${cellSites.length} Rechenzentren in diesem Feld`;
  infoContent.replaceChildren(textElement('h2', heading), ...cellSites.map(siteElement));
  info.showModal();
}

/** Zeichnet das ganze Spielfeld, die Statuszeile und die Knöpfe neu. */
function render() {
  board.replaceChildren(...game.cells.flat().map(cellElement));
  status.textContent = MESSAGES[game.status];
  restart.hidden = game.status === 'playing';
  modeReveal.setAttribute('aria-pressed', mode === 'reveal');
  modeFlag.setAttribute('aria-pressed', mode === 'flag');
}

/** Liest das Feld aus einem Button. */
function cellOf(el) {
  return game.cells[Number(el.dataset.row)][Number(el.dataset.col)];
}

render();

// Tipp oder Linksklick
board.addEventListener('click', (event) => {
  const el = event.target.closest('button.cell');
  if (!el) return;
  const cell = cellOf(el);

  // Spiel vorbei: Rechenzentren lassen sich antippen, um Details zu sehen
  if (game.status !== 'playing') {
    if (cell.mine) showInfo(cell);
    return;
  }

  if (mode === 'flag') toggleFlag(game, cell.row, cell.col);
  else reveal(game, cell.row, cell.col);
  render();

  if (game.status === 'lost') {
    const lostGame = game;
    setTimeout(() => {
      // nur öffnen, wenn in der Zwischenzeit kein neues Spiel gestartet wurde
      if (game === lostGame) showInfo(game.hit);
    }, INFO_DELAY_MS);
  }
});

// Rechtsklick (Computer): immer Flagge, egal welcher Modus
board.addEventListener('contextmenu', (event) => {
  const el = event.target.closest('button.cell');
  if (!el) return;
  event.preventDefault(); // kein Browser-Menü öffnen
  const cell = cellOf(el);
  toggleFlag(game, cell.row, cell.col);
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