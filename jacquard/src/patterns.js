/**
 * Jacquard Loom Pattern Definitions (16 Warp Threads × 16 Card Picks)
 *
 * Bit value per cell:
 *   1 = Punched HOLE in card -> Needle enters hole -> Hook stays upright -> Griffe lifts Warp UP (Gold Warp visible on top)
 *   0 = SOLID pasteboard    -> Needle pushed back  -> Hook tilts clear   -> Warp stays DOWN  (Indigo Weft visible on top)
 */

export const NUM_WARPS = 16;
export const NUM_PICKS = 16;

export const CYCLE_PHASES = [
  {
    id: 'index',
    label: '1. Index Card',
    range: [0.0, 0.2],
    desc: '4-sided prism rotates 90° to bring the next laced pasteboard card to the front face.',
  },
  {
    id: 'sense',
    label: '2. Press & Sense',
    range: [0.2, 0.42],
    desc: 'Prism presses the card against 16 needles: holes let needles pass; solid spots push needles back, tilting those hooks away.',
  },
  {
    id: 'lift',
    label: '3. Griffe Lift',
    range: [0.42, 0.65],
    desc: 'Griffe knife frame rises, catching only upright hooks (holes) and pulling their warp threads up to open the Shed.',
  },
  {
    id: 'shuttle',
    label: '4. Shuttle Throw',
    range: [0.65, 0.85],
    desc: 'Wooden flying shuttle shoots across through the open Shed, laying a horizontal weft thread.',
  },
  {
    id: 'beat',
    label: '5. Beat Up & Lock',
    range: [0.85, 1.0],
    desc: 'Reed comb packs the weft tight against the cloth, Griffe lowers, and the new woven row locks in place.',
  },
];

function parseAsciiPattern(lines) {
  return lines.map((row) =>
    row
      .trim()
      .split('')
      .slice(0, NUM_WARPS)
      .map((ch) => (ch === '#' ? 1 : 0))
  );
}

export const PRESET_PATTERNS = [
  {
    id: 'diamond',
    name: 'Diamond Brocade',
    note: 'Classic geometric brocade: raised gold warp threads form nested diamonds.',
    grid: parseAsciiPattern([
      '.......##.......',
      '......####......',
      '.....##..##.....',
      '....##....##....',
      '...##..##..##...',
      '..##..####..##..',
      '.##..##..##..##.',
      '##..##....##..##',
      '##..##....##..##',
      '.##..##..##..##.',
      '..##..####..##..',
      '...##..##..##...',
      '....##....##....',
      '.....##..##.....',
      '......####......',
      '.......##.......',
    ]),
  },
  {
    id: 'heart',
    name: 'Heart Motif',
    note: 'Each horizontal row of the heart corresponds to one punched pasteboard card.',
    grid: parseAsciiPattern([
      '................',
      '..####....####..',
      '.######..######.',
      '################',
      '################',
      '################',
      '.##############.',
      '..############..',
      '...##########...',
      '....########....',
      '.....######.....',
      '......####......',
      '.......##.......',
      '................',
      '..#.#.#.#.#.#.#.',
      '................',
    ]),
  },
  {
    id: 'rosette',
    name: 'Jacquard Rose',
    note: 'Inspired by Lyon silk brocade florals that made the 1804 Jacquard loom famous.',
    grid: parseAsciiPattern([
      '.......##.......',
      '....#..##..#....',
      '...###.##.###...',
      '..############..',
      '.###..####..###.',
      '..###.####.###..',
      '###..######..###',
      '####.##..##.####',
      '####.##..##.####',
      '###..######..###',
      '..###.####.###..',
      '.###..####..###.',
      '..############..',
      '...###.##.###...',
      '....#..##..#....',
      '.......##.......',
    ]),
  },
  {
    id: 'twill',
    name: '2×2 Twill & Step',
    note: 'Diagonal step weave showing how adjacent needles alternate cleanly across picks.',
    grid: parseAsciiPattern([
      '##..##..##..##..',
      '.##..##..##..##.',
      '..##..##..##..##',
      '#..##..##..##..#',
      '##..##..##..##..',
      '.##..##..##..##.',
      '..##..##..##..##',
      '#..##..##..##..#',
      '##..##..##..##..',
      '.##..##..##..##.',
      '..##..##..##..##',
      '#..##..##..##..#',
      '##..##..##..##..',
      '.##..##..##..##.',
      '..##..##..##..##',
      '#..##..##..##..#',
    ]),
  },
  {
    id: 'checker',
    name: '2×2 Checkerboard',
    note: 'Crystal-clear alternating blocks: ideal for inspecting raised vs. lowered hooks.',
    grid: parseAsciiPattern([
      '##..##..##..##..',
      '##..##..##..##..',
      '..##..##..##..##',
      '..##..##..##..##',
      '##..##..##..##..',
      '##..##..##..##..',
      '..##..##..##..##',
      '..##..##..##..##',
      '##..##..##..##..',
      '##..##..##..##..',
      '..##..##..##..##',
      '..##..##..##..##',
      '##..##..##..##..',
      '##..##..##..##..',
      '..##..##..##..##',
      '..##..##..##..##',
    ]),
  },
];

export function cloneGrid(grid) {
  return grid.map((row) => [...row]);
}

export function getPhaseInfo(phaseT) {
  const t = ((phaseT % 1) + 1) % 1;
  for (let i = 0; i < CYCLE_PHASES.length; i++) {
    const p = CYCLE_PHASES[i];
    if (t >= p.range[0] && t < p.range[1]) {
      return { index: i, ...p };
    }
  }
  return { index: CYCLE_PHASES.length - 1, ...CYCLE_PHASES[CYCLE_PHASES.length - 1] };
}
