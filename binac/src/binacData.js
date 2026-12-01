/**
 * 1949 BINAC Binary Stored-Program Instructions, Memory Words, & Cycle Phases
 *
 * Word format (8-bit educational representation):
 *   Top 3 bits (5..7): Opcode (1=LDA, 2=ADD, 3=SUB, 4=STO, 5=JMP)
 *   Low 5 bits (0..4): Address (0..7)
 */

export const MEM_WORDS = 8;

export const OPCODE_NAMES = {
  1: 'LDA',
  2: 'ADD',
  3: 'SUB',
  4: 'STO',
  5: 'JMP',
};

export const BINAC_PHASES = [
  {
    id: 'fetch',
    label: '1. Acoustic Fetch',
    range: [0.0, 0.25],
    desc: 'Wait for the ultrasonic wave at M[PC] to reach the mercury tube’s output quartz crystal and load into Instruction Register (IR).',
  },
  {
    id: 'decode',
    label: '2. Binary Decode',
    range: [0.25, 0.5],
    desc: 'Split the 8-bit binary word into Opcode (LDA/ADD/SUB/STO/JMP) and Memory Address, pulsing the target delay-line channel.',
  },
  {
    id: 'execute',
    label: '3. Twin-CPU ALU',
    range: [0.5, 0.78],
    desc: 'Processor A and Processor B execute pure binary (base-2) serial arithmetic in lockstep at 4 MHz using ~700 vacuum tubes each.',
  },
  {
    id: 'compare',
    label: '4. Compare & Store',
    range: [0.78, 1.0],
    desc: 'Comparator checks CPU A === CPU B bit-for-bit! If matched, results re-enter the Mercury Delay Line as new sound waves.',
  },
];

function instr(op, addr) {
  return ((op & 0x7) << 5) | (addr & 0x1f);
}

export const BINAC_PROGRAMS = {
  powers2: {
    id: 'powers2',
    name: 'Powers of 2 (Bit Shift)',
    subtitle: 'Doubles binary value each loop: 1 → 2 → 4 → 8 → 16 → 32…',
    makeMemory: () => [
      { word: instr(1, 6), kind: 'INSTR', note: 'LDA M[6]' },
      { word: instr(2, 6), kind: 'INSTR', note: 'ADD M[6]' },
      { word: instr(4, 6), kind: 'INSTR', note: 'STO M[6]' },
      { word: instr(5, 0), kind: 'INSTR', note: 'JMP M[0]' },
      { word: 0, kind: 'DATA', note: 'UNUSED' },
      { word: 0, kind: 'DATA', note: 'UNUSED' },
      { word: 1, kind: 'DATA', note: 'VAL = 1' },
      { word: 0, kind: 'DATA', note: 'UNUSED' },
    ],
  },
  sum: {
    id: 'sum',
    name: 'Binary Accumulator (+3)',
    subtitle: 'Stored-program loop adding M[7] into M[6] using binary adders',
    makeMemory: () => [
      { word: instr(1, 6), kind: 'INSTR', note: 'LDA M[6]' },
      { word: instr(2, 7), kind: 'INSTR', note: 'ADD M[7]' },
      { word: instr(4, 6), kind: 'INSTR', note: 'STO M[6]' },
      { word: instr(5, 0), kind: 'INSTR', note: 'JMP M[0]' },
      { word: 0, kind: 'DATA', note: 'UNUSED' },
      { word: 0, kind: 'DATA', note: 'UNUSED' },
      { word: 0, kind: 'DATA', note: 'SUM = 0' },
      { word: 3, kind: 'DATA', note: 'STEP = 3' },
    ],
  },
  guidance: {
    id: 'guidance',
    name: '1949 Missile Guidance',
    subtitle: 'Northrop airborne test: updates altitude & compares target offset',
    makeMemory: () => [
      { word: instr(1, 6), kind: 'INSTR', note: 'LDA M[6]' },
      { word: instr(2, 7), kind: 'INSTR', note: 'ADD M[7]' },
      { word: instr(4, 6), kind: 'INSTR', note: 'STO M[6]' },
      { word: instr(3, 5), kind: 'INSTR', note: 'SUB M[5]' },
      { word: instr(5, 0), kind: 'INSTR', note: 'JMP M[0]' },
      { word: 40, kind: 'DATA', note: 'TARGET = 40' },
      { word: 10, kind: 'DATA', note: 'ALT = 10' },
      { word: 5, kind: 'DATA', note: 'CLIMB = 5' },
    ],
  },
};

export function toBin8(val) {
  return ((val & 0xff) >>> 0).toString(2).padStart(8, '0');
}

export function decodeInstruction(word) {
  const op = (word >> 5) & 0x7;
  const addr = word & 0x1f;
  const name = OPCODE_NAMES[op] || 'NOP';
  return { op, addr, name, text: `${name} M[${addr}]` };
}

export function getBinacPhaseInfo(phaseT) {
  const t = ((phaseT % 1) + 1) % 1;
  for (let i = 0; i < BINAC_PHASES.length; i++) {
    const p = BINAC_PHASES[i];
    if (t >= p.range[0] && t < p.range[1]) {
      return { index: i, ...p };
    }
  }
  return { index: BINAC_PHASES.length - 1, ...BINAC_PHASES[BINAC_PHASES.length - 1] };
}
