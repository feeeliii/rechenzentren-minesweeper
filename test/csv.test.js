import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv } from '../scripts/lib/csv.js';

test('trennt einfache Felder', () => {
  assert.deepEqual(parseCsv('a;b;c\n1;2;3', ';'), [
    ['a', 'b', 'c'],
    ['1', '2', '3'],
  ]);
});

test('behält leere Felder', () => {
  assert.deepEqual(parseCsv('a;;c', ';'), [['a', '', 'c']]);
});

test('versteht Anführungszeichen und verdoppelte Anführungszeichen', () => {
  const input = '"Lübbenau (""Home of STACKIT"")";STACKIT';
  assert.deepEqual(parseCsv(input, ';'), [
    ['Lübbenau ("Home of STACKIT")', 'STACKIT'],
  ]);
});

test('erlaubt Zeilenumbrüche in Feldern mit Anführungszeichen', () => {
  assert.deepEqual(parseCsv('"Zeile 1\nZeile 2";x', ';'), [
    ['Zeile 1\nZeile 2', 'x'],
  ]);
});

test('ignoriert Windows-Zeilenenden', () => {
  assert.deepEqual(parseCsv('a;b\r\n1;2\r\n', ';'), [
    ['a', 'b'],
    ['1', '2'],
  ]);
});