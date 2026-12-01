/**
 * Educational Component Guide & 6-Step Guided Tour for 1949 BINAC 3D
 */

export const BINAC_COMPONENTS_INFO = {
  mercuryMemory: {
    id: 'mercuryMemory',
    name: 'Mercury Acoustic Delay-Line Memory',
    subtitle: 'Stored-Program Sound Waves in Liquid Mercury (512 Words)',
    badge: 'ACOUSTIC RAM',
    cameraPos: [-3.4, 2.9, 4.4],
    cameraTarget: [-2.4, 1.4, -0.4],
    summary:
      'Instead of ENIAC’s patch cables, BINAC stored BOTH instructions and numbers inside 18 stainless-steel tubes filled with liquid mercury! That made BINAC the first stored-program computer in the United States.',
    physics:
      'A quartz crystal transducer at the left end converts binary 1/0 voltage pulses into ultrasonic sound waves that travel through the liquid mercury (~1,450 m/s). At the right end, a second quartz crystal converts the sound back into electricity, amplifies it, and loops it back to the start!',
    details: [
      'Data literally existed only as moving ripples of sound trapped in a recirculating loop.',
      'Turn on X-Ray Tank to see the glowing cyan binary sound waves pulsing down the mercury tubes!',
    ],
  },
  twinCpus: {
    id: 'twinCpus',
    name: 'Twin Binary CPUs (Processor A & B)',
    subtitle: 'Base-2 Serial Vacuum-Tube Processors (~700 Tubes Each)',
    badge: 'BINARY ALU',
    cameraPos: [0.0, 2.8, 5.0],
    cameraTarget: [0.0, 1.5, -0.6],
    summary:
      'ENIAC needed 17,468 tubes to count in base-10. By switching to pure Binary (base-2) serial arithmetic, BINAC shrunk to two compact cabinets of ~700 vacuum tubes each—small enough for Northrop’s aircraft test goal!',
    physics:
      'Every number is processed bit-by-bit (0 or 1) at a 4 MHz clock rate. Two identical CPUs execute the exact same instruction simultaneously so no single failing vacuum tube can go unnoticed.',
    details: [
      'Each CPU displays its live 8-bit binary Accumulator (`1/0` neon lamps) on its front panel.',
      'Binary arithmetic eliminated ENIAC’s bulky 10-tube decimal ring counters.',
    ],
  },
  comparator: {
    id: 'comparator',
    name: 'Lockstep Error Comparator',
    subtitle: 'Bit-for-Bit Dual-CPU Fault Detector',
    badge: 'RELIABILITY',
    cameraPos: [0.0, 2.2, 3.8],
    cameraTarget: [0.0, 1.0, 0.2],
    summary:
      'Because 1949 vacuum tubes burned out frequently and BINAC was designed for airborne missile guidance, Eckert & Mauchly wired a hardware Comparator right between CPU A and CPU B.',
    physics:
      'Every clock pulse, an XOR-style comparator gate checks `Bit(CPU A) === Bit(CPU B)`. If they match, the green SYNC lamp stays lit and results write back to mercury memory. If a tube glitches and A ≠ B, the machine HALTS instantly!',
    details: [
      'Click "Inject Tube Fault" in the bottom dock to intentionally corrupt CPU B and watch the Comparator halt BINAC!',
    ],
  },
  magTape: {
    id: 'magTape',
    name: 'Magnetic Tape Converter Drive',
    subtitle: 'Replacing Slow Paper Punch Cards with Magnetic Tape',
    badge: 'TAPE I/O',
    cameraPos: [3.6, 2.7, 4.4],
    cameraTarget: [2.7, 1.35, -0.2],
    summary:
      'Paper punch cards were far too slow for a 4 MHz electronic binary computer. BINAC introduced an electromagnetic Magnetic Tape Converter to load stored programs directly into the mercury memory.',
    physics:
      'A read/write magnetic head magnetizes tiny North/South zones (`1/0`) along a moving reel of metallic tape—loading hundreds of binary words in seconds instead of feeding decks of paper cards.',
    details: [
      'Click "Reload Tape" below to watch the twin tape reels spin and stream the selected program into mercury memory!',
    ],
  },
  console: {
    id: 'console',
    name: 'Operator Console & 4-MHz Oscilloscope',
    subtitle: 'Binary Pulse Monitor, PC & Instruction Register',
    badge: 'CONSOLE',
    cameraPos: [-0.2, 2.4, 4.4],
    cameraTarget: [0.0, 0.9, 1.15],
    summary:
      'The operator’s desk in front of the twin CPUs, featuring a cathode-ray oscilloscope to inspect live 4-MHz serial binary pulse trains and switches to single-step the stored program.',
    physics:
      'Because acoustic memory circulated continuously, engineers checked program health visually on the CRT oscilloscope—seeing binary 1s as tall square pulses and 0s as flat baselines.',
    details: [
      'This stored-program architecture directly paved the way for UNIVAC I (1951)!',
    ],
  },
};

export const BINAC_TOUR_STEPS = [
  {
    id: 'leap',
    title: '1. From ENIAC (1945) to BINAC (1949)',
    componentId: 'twinCpus',
    phaseT: 0.1,
    explode: 0,
    xray: false,
    caption:
      'Four years after ENIAC, Eckert & Mauchly built BINAC. By switching from Base-10 to pure Binary (0/1) and adding Stored-Program Memory, tube count plunged from 17,468 down to ~700 per CPU—eliminating patch cables forever!',
    cameraPos: [0.0, 3.6, 7.6],
    cameraTarget: [0.0, 1.3, 0.0],
  },
  {
    id: 'mercury_waves',
    title: '2. Memory as Sound Waves in Mercury!',
    componentId: 'mercuryMemory',
    phaseT: 0.15,
    explode: 0,
    xray: true,
    caption:
      'Look inside the X-Ray Mercury Tank on the left! No RAM chips existed in 1949. Quartz crystals convert binary 1s & 0s into ultrasonic waves traveling through liquid mercury, then amplify and loop them around continuously!',
    cameraPos: [-3.4, 2.8, 4.2],
    cameraTarget: [-2.4, 1.4, -0.4],
  },
  {
    id: 'von_neumann',
    title: '3. Stored Program: Fetch → Decode → Execute',
    componentId: 'console',
    phaseT: 0.38,
    explode: 0,
    xray: false,
    caption:
      'Because BOTH instructions (`LDA`, `ADD`, `STO`, `JMP`) and numbers live inside the same mercury tank, BINAC fetches its next instruction automatically—no moving patch cables needed to switch programs!',
    cameraPos: [0.0, 2.5, 4.6],
    cameraTarget: [0.0, 1.1, 0.6],
  },
  {
    id: 'twin_lockstep',
    title: '4. Twin CPUs & Hardware Fault Comparator',
    componentId: 'comparator',
    phaseT: 0.85,
    explode: 0,
    xray: true,
    caption:
      'Built for aircraft guidance, BINAC ran TWO identical binary CPUs in lockstep! The central Comparator checks every single bit between CPU A and CPU B before writing back to mercury memory.',
    cameraPos: [0.0, 2.4, 4.4],
    cameraTarget: [0.0, 1.2, -0.2],
  },
  {
    id: 'mag_tape',
    title: '5. Magnetic Tape Replaces Punch Cards',
    componentId: 'magTape',
    phaseT: 0.12,
    explode: 0,
    xray: false,
    caption:
      'Instead of feeding thousands of slow paper punch cards, BINAC used this Magnetic Tape Converter on the right to stream binary programs rapidly into the mercury delay-line tank.',
    cameraPos: [3.6, 2.6, 4.2],
    cameraTarget: [2.7, 1.35, -0.2],
  },
  {
    id: 'sandbox',
    title: '6. Test Binary Programs & Fault Detection!',
    componentId: 'twinCpus',
    phaseT: 0.1,
    explode: 0,
    xray: true,
    caption:
      'Switch programs in the top bar (Powers of 2, +3 Sum, Missile Guidance), click "Reload Tape", or press "Inject Tube Fault" below to watch the Comparator catch a CPU B glitch in real time!',
    cameraPos: [0.0, 3.6, 7.6],
    cameraTarget: [0.0, 1.3, 0.0],
  },
];
