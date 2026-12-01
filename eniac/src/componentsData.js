/**
 * Educational Component Guide & 6-Step Guided Tour for 1945 ENIAC 3D
 */

export const ENIAC_COMPONENTS_INFO = {
  cyclingUnit: {
    id: 'cyclingUnit',
    name: 'Cycling Unit & Master Programmer',
    subtitle: '100 kHz Electronic Clock & Loop Stepper',
    badge: 'CLOCK / CONTROL',
    cameraPos: [-3.2, 3.2, 5.2],
    cameraTarget: [-2.4, 1.8, -1.2],
    summary:
      'ENIAC’s heartbeat. The Cycling Unit houses a 100 kHz oscillator and cathode-ray oscilloscope that slices time into 200-microsecond "addition cycles" of 10 fundamental clock pulses.',
    physics:
      'Unlike mechanical gears, vacuum-tube flip-flops switch in microseconds. Every cycle broadcasts synchronized pulse trains (10P, 9P… 1P, CPP) across the trunk so all panels stay locked in step—5,000 additions per second!',
    details: [
      'The Master Programmer beside it held 10-step ring counters that acted like hardware `for` loops.',
      'ENIAC had no stored-program RAM at first—program flow moved as trigger pulses between panels!',
    ],
  },
  accumulators: {
    id: 'accumulators',
    name: 'Decade Ring-Counter Accumulators (A & B)',
    subtitle: 'Electronic Base-10 Storage & Addition Registers',
    badge: 'COMPUTE / TUBES',
    cameraPos: [0.0, 2.9, 5.0],
    cameraTarget: [0.0, 1.8, -1.2],
    summary:
      'ENIAC’s working memory and ALU combined! Each of ENIAC’s 20 Accumulators stored one 10-digit decimal number and could add incoming pulses directly into itself.',
    physics:
      'Instead of modern binary (0/1), ENIAC used Decade Ring Counters: 10 flip-flop vacuum-tube stages arranged in a circle (0 through 9). Exactly ONE neon lamp lights per digit. Receiving 4 pulses advances the lit stage 4 steps; crossing 9→0 fires a Carry pulse to the next ring!',
    details: [
      'A single Accumulator contained ~550 vacuum tubes (ENIAC had 17,468 tubes total!).',
      'Toggle X-Ray Panels to see the glowing vacuum-tube chassis racks inside the steel cabinets.',
    ],
  },
  patchCables: {
    id: 'patchCables',
    name: 'Program Trays & Digit Trunk Cables',
    subtitle: 'Physical Plugboard Wiring (ENIAC’s "Source Code")',
    badge: 'PROGRAMMING',
    cameraPos: [0.0, 2.4, 5.4],
    cameraTarget: [0.0, 1.1, -0.5],
    summary:
      'Thick bundles of 11-wire Digit Trunks and single-wire Program Cables plugged along horizontal metal trays across the front of the panels.',
    physics:
      'To "write a program," ENIAC’s six pioneering women programmers translated differential equations into physical wiring diagrams—plugging cables so one unit’s output pulse triggered the next unit’s input.',
    details: [
      'Reprogramming ENIAC for a new problem took days of careful cable-patching and switch-setting!',
      'Watch the glowing pulse packets race along the copper trunk cables during Phase 2.',
    ],
  },
  functionTable: {
    id: 'functionTable',
    name: 'Portable Function Table',
    subtitle: 'Read-Only Switch Matrix (1,200 Ten-Position Knobs)',
    badge: 'ROM SWITCHES',
    cameraPos: [3.4, 2.9, 4.8],
    cameraTarget: [2.4, 1.7, -1.2],
    summary:
      'Wheeled panels covered in banks of 10-position rotary switches (`0` through `9`) used to store physical constants, aerodynamic drag curves, and lookup tables.',
    physics:
      'Setting a rotary dial to `7` physically connected that digit’s output wire to the Cycling Unit’s 7-pulse line—so whenever ENIAC queried that row, 7 rapid pulses burst out onto the Digit Trunk!',
    details: [
      'Think of the Function Table as hand-dialed Read-Only Memory (ROM).',
      'Adjust the "Switch Δ" value in the bottom dock to change the rotary knob constant live!',
    ],
  },
  cardReader: {
    id: 'cardReader',
    name: 'IBM Punched-Card Reader (Input)',
    subtitle: 'Constant Transmitter Interface (80-Column Cards)',
    badge: 'CARD INPUT',
    cameraPos: [-4.4, 2.5, 4.2],
    cameraTarget: [-3.4, 0.85, 1.1],
    summary:
      'ENIAC’s bridge to the outside world! An attached IBM card reader fed initial parameters (like launch velocity or starting integer) from 80-column punch cards into ENIAC’s Constant Transmitter.',
    physics:
      'Slow electromechanical wire brushes read the paper card (~125 cards/min) and buffered the digits in relays so the lightning-fast 100 kHz vacuum tubes could ingest them at electronic speed.',
    details: [
      'Notice how ENIAC bridged the mechanical punch-card era and the electronic vacuum-tube era!',
      'Edit the "Input Card" value below to feed a new starting number into ENIAC.',
    ],
  },
  cardPunch: {
    id: 'cardPunch',
    name: 'IBM Card Punch (Output)',
    subtitle: 'Permanent Punched-Card Table Recorder',
    badge: 'CARD OUTPUT',
    cameraPos: [4.4, 2.5, 4.2],
    cameraTarget: [3.4, 0.85, 1.1],
    summary:
      'When ENIAC finished computing a trajectory step or mathematical table entry, it sent the final decimal digits to an IBM Card Punch to emboss permanent holes in blank output cards.',
    physics:
      'Vacuum-tube outputs energized heavy electromechanical punch solenoids—driving steel dies through cardstock to record results that could later be printed on an IBM tabulator.',
    details: [
      'ENIAC computed a 60-second artillery trajectory in 30 seconds—faster than the shell itself flew!',
    ],
  },
};

export const ENIAC_TOUR_STEPS = [
  {
    id: 'overview',
    title: '1. Welcome to ENIAC (1945)',
    componentId: 'accumulators',
    phaseT: 0.1,
    explode: 0,
    xray: false,
    caption:
      'Built in 1945 with 17,468 vacuum tubes, ENIAC replaced slow mechanical gears with microsecond electronic pulses—computing 5,000 additions per second. Yet it STILL used IBM punched cards for input & output!',
    cameraPos: [0.0, 3.8, 7.6],
    cameraTarget: [0.0, 1.5, -0.3],
  },
  {
    id: 'card_io',
    title: '2. Punched-Card Input & Constant Transmitter',
    componentId: 'cardReader',
    phaseT: 0.12,
    explode: 0,
    xray: false,
    caption:
      'At the start of a run, an IBM Card Reader reads starting numbers from an 80-column punch card into relays, converting paper hole positions into bursts of electronic clock pulses.',
    cameraPos: [-4.4, 2.4, 4.2],
    cameraTarget: [-3.4, 0.85, 1.1],
  },
  {
    id: 'patch_programming',
    title: '3. Programming with Cables & Switches',
    componentId: 'patchCables',
    phaseT: 0.35,
    explode: 0,
    xray: false,
    caption:
      'Early ENIAC had no stored-program RAM! Programmers wired thick patch cables across the front Digit Trunks and dialed rotary Function Table switches so pulse signals flowed physically from panel to panel.',
    cameraPos: [0.0, 2.4, 5.2],
    cameraTarget: [0.0, 1.2, -0.5],
  },
  {
    id: 'ring_counters',
    title: '4. Vacuum-Tube Decade Ring Counters',
    componentId: 'accumulators',
    phaseT: 0.62,
    explode: 0,
    xray: true,
    caption:
      'Look inside with X-Ray! Each decimal digit (`0–9`) is a ring of 10 vacuum-tube flip-flops—exactly ONE neon bulb glows per digit. Incoming pulses step the lit bulb around the ring and fire a Carry pulse past 9!',
    cameraPos: [0.0, 2.7, 4.4],
    cameraTarget: [0.0, 1.9, -1.2],
  },
  {
    id: 'output_punch',
    title: '5. Punching Results Back onto Paper',
    componentId: 'cardPunch',
    phaseT: 0.88,
    explode: 0,
    xray: false,
    caption:
      'Once Accumulator B finishes adding, ENIAC energizes solenoids inside the IBM Card Punch on the right—punching the computed answer onto an output card for permanent storage.',
    cameraPos: [4.4, 2.4, 4.2],
    cameraTarget: [3.4, 0.85, 1.1],
  },
  {
    id: 'sandbox',
    title: '6. Patch & Run Your Own ENIAC Program!',
    componentId: 'accumulators',
    phaseT: 0.1,
    explode: 0,
    xray: false,
    caption:
      'Switch between Table of Squares, Fibonacci Ping-Pong, or 1945 Ballistic Trajectory, change the Input Card & Function Switch values, and watch the glowing vacuum-tube rings count live!',
    cameraPos: [0.0, 3.8, 7.6],
    cameraTarget: [0.0, 1.5, -0.3],
  },
];
