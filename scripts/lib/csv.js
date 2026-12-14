/**
 * Minimaler CSV-Prser
 * Kann: frei wählbares Trennzeichen, Felder in Anführungszeichen,
 * verdoppelte Anführungszeichen ("") und Zeilenumbrüche innerhalb von Feldern.
 *
 * @param {string} text - kompletter Dateiinhalt
 * @param {string} delimiter - Trennzeichen, z. B. ";"
 * @returns {string[][]} Liste von Zeilen, jede Zeile ist eine Liste von Feldern
 */



export function parseCsv(text, delimiter = ',') {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (inQuotes) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"'; // "" steht für ein echtes Anführungszeichen
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === delimiter) {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (char !== '\r') {
      field += char;
    }
  }

  // letzte Zeile, falls die Datei nicht mit einem Zeilenumbruch endet
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}