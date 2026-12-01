/**
 * 1945 ENIAC Patch Programs, 4-Phase Addition Cycle & Decade Ring Helpers
 */

export const ENIAC_PHASES = [
  {
    id: 'read',
    label: '1. Clock & Read',
    range: [0.0, 0.22],
    desc: '100 kHz Cycling Unit emits timing pulses; IBM Card Reader or Function Table switches supply input digits.',
  },
  {
    id: 'transmit',
    label: '2. Patch Trunk',
    range: [0.22, 0.48],
    desc: 'Decimal digit pulses travel along thick copper patch cables inside the front Digit Trunks to target Accumulators.',
  },
  {
    id: 'count',
    label: '3. Tube Ring Add',
    range: [0.48, 0.78],
    desc: 'Inside each Accumulator, glowing vacuum-tube Decade Rings step 0→9 per pulse—rippling Carry pulses left when rolling past 9!',
  },
  {
    id: 'punch',
    label: '4. Punch Result',
    range: [0.78, 1.0],
    desc: 'Master Programmer advances loop counter and sends Accumulator B’s decimal digits to the IBM Card Punch.',
  },
];

export const ENIAC_PROGRAMS = {
  squares: {
    id: 'squares',
    name: 'Table of Squares (Odd-Add)',
    subtitle: 'Computes n² = 1, 4, 9, 16, 25… using only vacuum-tube addition',
    defaultInput: 1,
    defaultSwitch: 2,
    init: (inputVal, switchVal) => ({
      step: 0,
      accA: Math.max(1, inputVal),
      accB: 0,
      switchConst: Math.max(1, switchVal),
      history: [],
    }),
    nextOperation: (state) => {
      const nextStep = state.step + 1;
      const addVal = state.accA;
      const newB = (state.accB + addVal) % 10000;
      const newA = (state.accA + state.switchConst) % 10000;
      return {
        step: nextStep,
        sourceLabel: `Acc A (${addVal}) + Δ(${state.switchConst})`,
        targetAcc: 'B',
        deltaA: state.switchConst,
        deltaB: addVal,
        nextAccA: newA,
        nextAccB: newB,
        outputRow: `N=${String(nextStep).padStart(2, '0')}  OUT=${String(newB).padStart(4, '0')}`,
      };
    },
  },
  fibonacci: {
    id: 'fibonacci',
    name: 'Fibonacci Ping-Pong',
    subtitle: 'Acc A & Acc B swap additions across the Digit Trunk cables',
    defaultInput: 1,
    defaultSwitch: 1,
    init: (inputVal) => ({
      step: 0,
      accA: Math.max(1, inputVal),
      accB: 0,
      switchConst: 1,
      history: [],
    }),
    nextOperation: (state) => {
      const nextStep = state.step + 1;
      if (nextStep % 2 === 1) {
        const addVal = state.accA;
        const newB = (state.accB + addVal) % 10000;
        return {
          step: nextStep,
          sourceLabel: `Acc A → Acc B (+${addVal})`,
          targetAcc: 'B',
          deltaA: 0,
          deltaB: addVal,
          nextAccA: state.accA,
          nextAccB: newB,
          outputRow: `F${String(nextStep).padStart(2, '0')}  VAL=${String(newB).padStart(4, '0')}`,
        };
      } else {
        const addVal = state.accB;
        const newA = (state.accA + addVal) % 10000;
        return {
          step: nextStep,
          sourceLabel: `Acc B → Acc A (+${addVal})`,
          targetAcc: 'A',
          deltaA: addVal,
          deltaB: 0,
          nextAccA: newA,
          nextAccB: state.accB,
          outputRow: `F${String(nextStep).padStart(2, '0')}  VAL=${String(newA).padStart(4, '0')}`,
        };
      }
    },
  },
  ballistics: {
    id: 'ballistics',
    name: '1945 Ballistic Trajectory',
    subtitle: 'Original wartime mission: artillery firing-table altitude step',
    defaultInput: 95,
    defaultSwitch: 10,
    init: (inputVal, switchVal) => ({
      step: 0,
      accA: Math.max(10, inputVal), // initial upward velocity
      accB: 0, // altitude
      switchConst: Math.max(1, switchVal), // gravity decrement
      history: [],
    }),
    nextOperation: (state) => {
      const nextStep = state.step + 1;
      const v = state.accA;
      const newY = Math.max(0, (state.accB + v) % 10000);
      const newV = Math.max(0, state.accA - state.switchConst);
      return {
        step: nextStep,
        sourceLabel: `Vel=${v}  Grav=-${state.switchConst}`,
        targetAcc: 'B',
        deltaA: -state.switchConst,
        deltaB: v,
        nextAccA: newV,
        nextAccB: newY,
        outputRow: `T=${String(nextStep).padStart(2, '0')}s ALT=${String(newY).padStart(4, '0')}m`,
      };
    },
  },
};

export function numberToDigits(num) {
  const n = Math.abs(Math.floor(num)) % 10000;
  return [
    Math.floor(n / 1000) % 10, // thousands
    Math.floor(n / 100) % 10,  // hundreds
    Math.floor(n / 10) % 10,   // tens
    n % 10,                    // ones
  ];
}

export function getEniacPhaseInfo(phaseT) {
  const t = ((phaseT % 1) + 1) % 1;
  for (let i = 0; i < ENIAC_PHASES.length; i++) {
    const p = ENIAC_PHASES[i];
    if (t >= p.range[0] && t < p.range[1]) {
      return { index: i, ...p };
    }
  }
  return { index: ENIAC_PHASES.length - 1, ...ENIAC_PHASES[ENIAC_PHASES.length - 1] };
}
