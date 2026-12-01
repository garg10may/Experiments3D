/**
 * 1890 U.S. Census Hollerith Card Fields, Sample Citizen Deck, & Cycle Phases
 */

export const CARD_COLS = 6;
export const CARD_ROWS = 3;

export const CARD_WIDTH = 5.4;
export const CARD_HEIGHT = 2.75;
export const CARD_THICKNESS = 0.036;

export const CENSUS_FIELDS = [
  // Col 0: Sex / Role
  { id: 'male', col: 0, row: 0, label: 'MALE', group: 'Sex', dialIdx: 0 },
  { id: 'female', col: 0, row: 1, label: 'FEMALE', group: 'Sex', dialIdx: 1 },
  { id: 'head', col: 0, row: 2, label: 'HH HEAD', group: 'Role', dialIdx: null },

  // Col 1: Age
  { id: 'age_youth', col: 1, row: 0, label: '0–19 YRS', group: 'Age', dialIdx: 2 },
  { id: 'age_adult', col: 1, row: 1, label: '20–39', group: 'Age', dialIdx: 3 },
  { id: 'age_senior', col: 1, row: 2, label: '40+ YRS', group: 'Age', dialIdx: 4 },

  // Col 2: Marital
  { id: 'single', col: 2, row: 0, label: 'SINGLE', group: 'Marital', dialIdx: 5 },
  { id: 'married', col: 2, row: 1, label: 'MARRIED', group: 'Marital', dialIdx: 6 },
  { id: 'widowed', col: 2, row: 2, label: 'WIDOWED', group: 'Marital', dialIdx: null },

  // Col 3: Birthplace
  { id: 'native', col: 3, row: 0, label: 'NATIVE US', group: 'Origin', dialIdx: 7 },
  { id: 'foreign', col: 3, row: 1, label: 'FOREIGN', group: 'Origin', dialIdx: 8 },
  { id: 'for_parents', col: 3, row: 2, label: 'FOR. PAR.', group: 'Origin', dialIdx: null },

  // Col 4: Occupation
  { id: 'agri', col: 4, row: 0, label: 'FARMING', group: 'Work', dialIdx: 9 },
  { id: 'industry', col: 4, row: 1, label: 'INDUSTRY', group: 'Work', dialIdx: 10 },
  { id: 'trade', col: 4, row: 2, label: 'TRADE/SVC', group: 'Work', dialIdx: null },

  // Col 5: Literacy / Status
  { id: 'literate', col: 5, row: 0, label: 'LITERATE', group: 'Status', dialIdx: 11 },
  { id: 'school', col: 5, row: 1, label: 'IN SCHOOL', group: 'Status', dialIdx: null },
  { id: 'owner', col: 5, row: 2, label: 'HOMEOWN', group: 'Status', dialIdx: null },
];

export const DIAL_DEFS = [
  { index: 0, fieldId: 'male', title: 'MALE' },
  { index: 1, fieldId: 'female', title: 'FEMALE' },
  { index: 2, fieldId: 'age_youth', title: 'AGE 0–19' },
  { index: 3, fieldId: 'age_adult', title: 'AGE 20–39' },
  { index: 4, fieldId: 'age_senior', title: 'AGE 40+' },
  { index: 5, fieldId: 'single', title: 'SINGLE' },
  { index: 6, fieldId: 'married', title: 'MARRIED' },
  { index: 7, fieldId: 'native', title: 'NATIVE US' },
  { index: 8, fieldId: 'foreign', title: 'FOREIGN' },
  { index: 9, fieldId: 'agri', title: 'FARMING' },
  { index: 10, fieldId: 'industry', title: 'INDUSTRY' },
  { index: 11, fieldId: 'literate', title: 'LITERATE' },
];

export const SORT_MODES = {
  birthplace: {
    id: 'birthplace',
    name: 'Sort by Birthplace & Origin',
    bins: ['NATIVE US', 'FOREIGN', 'FOR. PARENTS', 'OTHER'],
    classify: (holes) => {
      if (holes.includes('foreign')) return 1;
      if (holes.includes('for_parents')) return 2;
      if (holes.includes('native')) return 0;
      return 3;
    },
  },
  age: {
    id: 'age',
    name: 'Sort by Age Group',
    bins: ['AGE 0–19', 'AGE 20–39', 'AGE 40+', 'UNSPECIFIED'],
    classify: (holes) => {
      if (holes.includes('age_youth')) return 0;
      if (holes.includes('age_adult')) return 1;
      if (holes.includes('age_senior')) return 2;
      return 3;
    },
  },
  occupation: {
    id: 'occupation',
    name: 'Sort by Occupation',
    bins: ['FARMING', 'INDUSTRY', 'TRADE / SVC', 'NON-LABOR'],
    classify: (holes) => {
      if (holes.includes('agri')) return 0;
      if (holes.includes('industry')) return 1;
      if (holes.includes('trade')) return 2;
      return 3;
    },
  },
};

export const SAMPLE_CITIZENS = [
  {
    name: 'Maria Rossi — Chicago, IL',
    note: 'Textile worker, immigrated 1886',
    holes: ['female', 'age_adult', 'married', 'foreign', 'industry', 'literate'],
  },
  {
    name: 'Thomas Mercer — Des Moines, IA',
    note: 'Family wheat farmer, household head',
    holes: ['male', 'head', 'age_senior', 'married', 'native', 'agri', 'literate', 'owner'],
  },
  {
    name: 'Clara Becker — Milwaukee, WI',
    note: 'Student, born in US to German parents',
    holes: ['female', 'age_youth', 'single', 'native', 'for_parents', 'literate', 'school'],
  },
  {
    name: 'Samuel Brooks — Lowell, MA',
    note: 'Mill machinist, single boarder',
    holes: ['male', 'age_adult', 'single', 'native', 'industry', 'literate'],
  },
  {
    name: 'Patrick O’Connor — Boston, MA',
    note: 'Dock merchant & homeowner',
    holes: ['male', 'head', 'age_senior', 'widowed', 'foreign', 'trade', 'literate', 'owner'],
  },
  {
    name: 'Hannah Lindqvist — Duluth, MN',
    note: 'Dairy farm household',
    holes: ['female', 'age_adult', 'married', 'foreign', 'agri', 'literate', 'owner'],
  },
  {
    name: 'George Vance — Atlanta, GA',
    note: 'Dry goods clerk',
    holes: ['male', 'head', 'age_adult', 'married', 'native', 'trade', 'literate'],
  },
  {
    name: 'Arthur Chen — San Francisco, CA',
    note: 'Rail & foundry laborer',
    holes: ['male', 'age_senior', 'single', 'foreign', 'industry'],
  },
];

export const CENSUS_PHASES = [
  {
    id: 'place',
    label: '1. Place Card',
    range: [0.0, 0.22],
    desc: 'Operator places one citizen’s punched census card onto the vulcanite plate directly over the 18 mercury cups.',
  },
  {
    id: 'press',
    label: '2. Pull Lever',
    range: [0.22, 0.52],
    desc: 'Pin-Press descends: solid paper pushes spring pins UP (open circuit); punched holes let pins dip DOWN into liquid mercury!',
  },
  {
    id: 'tally',
    label: '3. Tally Dials',
    range: [0.52, 0.76],
    desc: 'Closed pin-to-mercury circuits send battery current to electromagnets behind the clock dials—advancing each matching counter by +1 and ringing the bell.',
  },
  {
    id: 'sort',
    label: '4. Sort Bin Pops',
    range: [0.76, 1.0],
    desc: 'A relay pops open the matching trapdoor lid on the Sorting Box so the operator drops the card straight into the right category bin.',
  },
];

export function getCellLocalPos(col, row) {
  const usableW = CARD_WIDTH - 0.8;
  const usableH = CARD_HEIGHT - 0.65;
  const colStep = usableW / (CARD_COLS - 1);
  const rowStep = usableH / (CARD_ROWS - 1);
  const x = -usableW / 2 + col * colStep;
  const y = usableH / 2 - row * rowStep - 0.08;
  return { x, y, colStep, rowStep };
}

export function getCensusPhaseInfo(phaseT) {
  const t = ((phaseT % 1) + 1) % 1;
  for (let i = 0; i < CENSUS_PHASES.length; i++) {
    const p = CENSUS_PHASES[i];
    if (t >= p.range[0] && t < p.range[1]) {
      return { index: i, ...p };
    }
  }
  return { index: CENSUS_PHASES.length - 1, ...CENSUS_PHASES[CENSUS_PHASES.length - 1] };
}
