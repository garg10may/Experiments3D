/**
 * 1951 UNIVAC I (Universal Automatic Computer) Programs, Cycle Phases & Alphanumeric Data
 */

export const UNIVAC_PHASES = [
  {
    id: 'tape',
    label: '1. UNISERVO Read',
    range: [0.0, 0.25],
    desc: 'UNISERVO metallic tape reels spin rapidly inside vacuum buffer columns, streaming 12-character alphanumeric records into memory.',
  },
  {
    id: 'memory',
    label: '2. Mercury Fetch',
    range: [0.25, 0.5],
    desc: '1,000-word Mercury Delay-Line tank delivers the next stored instruction & 6-bit text record to the CPU.',
  },
  {
    id: 'compute',
    label: '3. Alphanumeric ALU',
    range: [0.5, 0.78],
    desc: '5,400 vacuum tubes + germanium diodes process text & decimal data simultaneously across registers rA and rX.',
  },
  {
    id: 'print',
    label: '4. Typewriter Out',
    range: [0.78, 1.0],
    desc: 'Results stream out to the Supervisory Electric Typewriter & UNISERVO output tape—no punch cards required!',
  },
];

export const UNIVAC_PROGRAMS = {
  election1952: {
    id: 'election1952',
    name: '1952 CBS Election Prediction',
    subtitle: 'Famous live TV broadcast: predicts Eisenhower landslide from early returns',
    badge: '1952 ELECTION',
    steps: [
      { regA: 'PRECINCT 005%', regX: 'IKE 52% STV 48%', out: '05% IN: MODEL PROJECTS IKE 438 - STV 93' },
      { regA: 'PRECINCT 007%', regX: 'OHIO/NY SWING', out: '07% IN: ODDS 100-TO-1 FOR EISENHOWER' },
      { regA: 'ELECTORAL TOT', regX: 'IKE 442  STV 089', out: 'FINAL: EISENHOWER 442  STEVENSON 89 (CBS)' },
      { regA: 'ACTUAL RESULT', regX: 'ERR < 1.0% MARGIN', out: 'ACTUAL VOTE: IKE 442 - STV 89 (EXACT!)' },
    ],
  },
  census1950: {
    id: 'census1950',
    name: '1950 U.S. Census Bureau Tabulation',
    subtitle: 'Replaced 18,000 punch cards per reel with metallic UNISERVO tape',
    badge: 'CENSUS BUREAU',
    steps: [
      { regA: 'STATE: NY    ', regX: 'POP: 14,830,192', out: 'NY  14,830,192  URBAN 85.5%  OK' },
      { regA: 'STATE: CA    ', regX: 'POP: 10,586,223', out: 'CA  10,586,223  GROWTH +53.3% OK' },
      { regA: 'STATE: PA    ', regX: 'POP: 10,498,012', out: 'PA  10,498,012  INDUSTRY TOP  OK' },
      { regA: 'USA TOTAL    ', regX: '150,697,361 REC', out: 'TOTAL US 1950: 150,697,361 CITIZENS' },
    ],
  },
  payroll: {
    id: 'payroll',
    name: '1954 Commercial Payroll (GE)',
    subtitle: 'First corporate business computing: processes names, hours & tax in 6-bit text',
    badge: 'BUSINESS DATA',
    steps: [
      { regA: 'EMP: HOPPER G', regX: 'HRS 40  PAY $180', out: 'PAYCHECK #01: GRACE HOPPER   $180.00' },
      { regA: 'EMP: HOLBERT ', regX: 'HRS 44  PAY $198', out: 'PAYCHECK #02: BETTY HOLBERTON $198.00' },
      { regA: 'EMP: ECKERT J', regX: 'HRS 40  PAY $210', out: 'PAYCHECK #03: J.P. ECKERT     $210.00' },
      { regA: 'BATCH LEDGER ', regX: '3 CHECKS PRINTED', out: 'PAYROLL COMPLETE: $588.00 DISBURSED' },
    ],
  },
};

export function getUnivacPhaseInfo(phaseT) {
  const t = ((phaseT % 1) + 1) % 1;
  for (let i = 0; i < UNIVAC_PHASES.length; i++) {
    const p = UNIVAC_PHASES[i];
    if (t >= p.range[0] && t < p.range[1]) return { index: i, ...p };
  }
  return { index: UNIVAC_PHASES.length - 1, ...UNIVAC_PHASES[UNIVAC_PHASES.length - 1] };
}
