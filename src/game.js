/**
 * Spiellogik für Minesweepr
 */

/** Zeichen aus grid.json */
const OUTSIDE = ' ';
const MINE = '*';

/**
 * Erzeugt ein neues Spiel aus den Daten von grid.json.
 *
 * @param {{rows: number, cols: number, map: string[], mines: Record<string, number[]>}} grid
 */
export function createGame(grid) {
  const cells = [];
  for (let row = 0; row < grid.rows; row++) {
    const line = [];
    for (let col = 0; col < grid.cols; col++) {
      const char = grid.map[row][col];
      line.push({
        row,
        col,
        inGame: char !== OUTSIDE,
        mine: char === MINE,
        siteIds: grid.mines[`${row},${col}`] ?? [],
        adjacent: 0,
        revealed: false,
        flagged: false,
      });
    }
    cells.push(line);
  }

  const game = { rows: grid.rows, cols: grid.cols, cells, status: 'playing' };

  // Für jedes Feld zählen, wie viele Minen drumherum liegen
  for (const cell of allCells(game)) {
    cell.adjacent = neighbors(game, cell.row, cell.col).filter((n) => n.mine).length;
  }

  return game;
}

/** Alle Felder, die zum Spiel gehören, als flache Liste. */
export function allCells(game) {
  return game.cells.flat().filter((cell) => cell.inGame);
}

/** Die bis zu 8 Nachbarfelder, die zum Spiel gehören. */
export function neighbors(game, row, col) {
  const result = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue; // das Feld selbst
      const cell = game.cells[row + dr]?.[col + dc];
      if (cell?.inGame) result.push(cell);
    }
  }
  return result;
}

/**
 * Deckt ein Feld auf. Ist es leer (keine Minen drumherum),
 * werden die Nachbarn automatisch mit aufgedeckt.
 */
export function reveal(game, row, col) {
  const start = game.cells[row]?.[col];
  if (game.status !== 'playing' || !start?.inGame || start.revealed || start.flagged) return;

  if (start.mine) {
    start.revealed = true;
    game.status = 'lost';
    game.hit = start;
    return;
  }

  // Flood Fill: eine Liste von Feldern, die noch aufgedeckt werden müssen
  const todo = [start];
  while (todo.length > 0) {
    const cell = todo.pop();
    if (cell.revealed || cell.flagged) continue;
    cell.revealed = true;
    if (cell.adjacent === 0) {
      todo.push(...neighbors(game, cell.row, cell.col));
    }
  }
    if (allCells(game).every((cell) => cell.mine || cell.revealed)) {
    game.status = 'won';
  }
}

/** Setzt oder entfernt eine Flagge auf einem verdeckten Feld. */
export function toggleFlag(game, row, col) {
  const cell = game.cells[row]?.[col];
  if (game.status !== 'playing' || !cell?.inGame || cell.revealed) return;
  cell.flagged = !cell.flagged;
}