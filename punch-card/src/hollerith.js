/**
 * IBM 029 Hollerith 12-Row Punch Card Encoding & Physical Dimensions
 *
 * Rows from top to bottom on a standard 80-column IBM card:
 * 12 (Zone), 11 (Zone), 0 (Zone/Digit), 1, 2, 3, 4, 5, 6, 7, 8, 9
 */

export const ROW_LABELS = ['12', '11', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

export const NUM_COLS = 80;
export const NUM_ROWS = 12;

// Real IBM card ratio is 7.375" x 3.25" (width : height ≈ 2.269 : 1)
// Scaled to Three.js world units:
export const CARD_WIDTH = 9.077;
export const CARD_HEIGHT = 4.0;
export const CARD_THICKNESS = 0.042;
export const CORNER_CUT = 0.36;

// Margins inside the card (normalized 0..1 or world units)
// Standard IBM card has ~0.25" left/right margins and ~0.1875" top/bottom margins
export const MARGIN_X = 0.44;
export const MARGIN_Y = 0.25;

// Rectangular hole dimensions in world units
export const HOLE_WIDTH = 0.062;
export const HOLE_HEIGHT = 0.175;

const CHAR_TO_ROWS = {
  ' ': [],
  '0': ['0'],
  '1': ['1'],
  '2': ['2'],
  '3': ['3'],
  '4': ['4'],
  '5': ['5'],
  '6': ['6'],
  '7': ['7'],
  '8': ['8'],
  '9': ['9'],

  // Zone 12 + 1..9 -> A..I
  A: ['12', '1'],
  B: ['12', '2'],
  C: ['12', '3'],
  D: ['12', '4'],
  E: ['12', '5'],
  F: ['12', '6'],
  G: ['12', '7'],
  H: ['12', '8'],
  I: ['12', '9'],

  // Zone 11 + 1..9 -> J..R
  J: ['11', '1'],
  K: ['11', '2'],
  L: ['11', '3'],
  M: ['11', '4'],
  N: ['11', '5'],
  O: ['11', '6'],
  P: ['11', '7'],
  Q: ['11', '8'],
  R: ['11', '9'],

  // Zone 0 + 2..9 -> S..Z
  S: ['0', '2'],
  T: ['0', '3'],
  U: ['0', '4'],
  V: ['0', '5'],
  W: ['0', '6'],
  X: ['0', '7'],
  Y: ['0', '8'],
  Z: ['0', '9'],

  // Punctuation (IBM 029)
  '&': ['12'],
  '-': ['11'],
  '/': ['0', '1'],
  '.': ['12', '3', '8'],
  ',': ['0', '3', '8'],
  '(': ['12', '5', '8'],
  ')': ['11', '5', '8'],
  '+': ['12', '6', '8'],
  '*': ['11', '4', '8'],
  '=': ['6', '8'],
  '$': ['11', '3', '8'],
  '#': ['3', '8'],
  '@': ['4', '8'],
  ':': ['2', '8'],
  '!': ['11', '2', '8'],
  '?': ['0', '7', '8'],
  "'": ['5', '8'],
  '"': ['7', '8'],
};

const KEY_TO_CHAR = {};
for (const [ch, rows] of Object.entries(CHAR_TO_ROWS)) {
  const key = [...rows].sort().join('+');
  KEY_TO_CHAR[key] = ch;
}

export function encodeChar(ch) {
  const upper = (ch || ' ').toUpperCase();
  if (upper in CHAR_TO_ROWS) {
    return [...CHAR_TO_ROWS[upper]];
  }
  return [];
}

export function decodeRows(rows) {
  if (!rows || rows.length === 0) return ' ';
  const key = [...rows].sort().join('+');
  return KEY_TO_CHAR[key] || '□';
}

export function describeRows(rows) {
  if (!rows || rows.length === 0) return 'No holes (Space / Blank column)';
  const zones = rows.filter((r) => r === '12' || r === '11' || r === '0');
  const digits = rows.filter((r) => r !== '12' && r !== '11' && r !== '0');
  const ch = decodeRows(rows);
  if (rows.length === 1 && (rows[0] === '0' || digits.length === 1)) {
    return `Single digit punch Row ${rows[0]} → '${ch}'`;
  }
  if (zones.length && digits.length) {
    return `Zone ${zones.join('+')} + Digit ${digits.join('+')} → '${ch}'`;
  }
  return `Rows ${rows.join(' + ')} → '${ch}'`;
}

/**
 * Encodes a string into an 80-column card matrix.
 * Returns { columns: string[][], text: string } where columns[c] is array of punched row labels.
 */
export function encodeCardText(inputText) {
  const clean = (inputText || '').toUpperCase().slice(0, NUM_COLS);
  const columns = [];
  for (let c = 0; c < NUM_COLS; c++) {
    const ch = c < clean.length ? clean[c] : ' ';
    columns.push(encodeChar(ch));
  }
  return { columns, text: clean };
}

/**
 * Returns local (x, y) coordinates on the card plane for column (0..79) and rowIndex (0..11).
 * Card center is (0, 0), +X is right (col 0 -> col 79), +Y is up (row 0 '12' -> row 11 '9').
 */
export function getCellLocalPosition(colIndex, rowIndex) {
  const usableW = CARD_WIDTH - MARGIN_X * 2;
  const usableH = CARD_HEIGHT - MARGIN_Y * 2;
  const colStep = usableW / (NUM_COLS - 1);
  const rowStep = usableH / (NUM_ROWS - 1);

  const x = -CARD_WIDTH / 2 + MARGIN_X + colIndex * colStep;
  const y = CARD_HEIGHT / 2 - MARGIN_Y - rowIndex * rowStep;
  return { x, y, colStep, rowStep };
}

export const PRESET_CARDS = [
  {
    id: 'hello',
    label: 'HELLO WORLD',
    text: 'HELLO WORLD! IBM 029 PUNCH CARD',
    note: 'Classic alphanumeric text using Zone (12, 11, 0) + Digit (1-9) combinations.',
  },
  {
    id: 'fortran',
    label: 'FORTRAN IV',
    text: '      WRITE(6,100) X, Y + 1.5',
    note: 'Real Fortran IV statement: columns 1-6 reserved for labels, code starts at col 7.',
  },
  {
    id: 'alphabet',
    label: 'A-Z + 0-9',
    text: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789',
    note: 'Notice the Zone diagonal patterns: A-I (12), J-R (11), S-Z (0), and digits 0-9.',
  },
];
