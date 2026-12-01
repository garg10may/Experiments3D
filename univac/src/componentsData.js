export const UNIVAC_COMPONENTS_INFO = {
  cpuBay: {
    id: 'cpuBay',
    name: 'UNIVAC I Central Computer (5,400 Tubes)',
    subtitle: 'First Commercial Alphanumeric Stored-Program CPU',
    badge: 'CENTRAL CPU',
    cameraPos: [0.0, 3.2, 6.2],
    cameraTarget: [0.0, 1.55, -0.7],
    summary:
      'A walk-in 14×8-foot steel room housing 5,400 vacuum tubes and 18,000 germanium crystal diodes. Unlike ENIAC or BINAC, UNIVAC natively stored 6-bit letters and symbols alongside numbers.',
    physics:
      'Every instruction and data word held 12 alphanumeric characters. Two independent arithmetic circuits checked each calculation automatically—inheriting BINAC’s reliability focus for business & government use.',
    details: [
      '46 UNIVAC I systems were built—purchased by the U.S. Census Bureau, General Electric, U.S. Steel, and CBS!',
      'Toggle X-Ray Doors to see the glowing vacuum-tube chassis racks inside the massive steel bay.',
    ],
  },
  uniservo: {
    id: 'uniservo',
    name: 'UNISERVO Metallic Tape Drives',
    subtitle: 'Nickel-Plated Bronze Tape & Vacuum Buffer Columns',
    badge: 'TAPE STORAGE',
    cameraPos: [3.6, 2.7, 4.8],
    cameraTarget: [2.7, 1.35, -0.1],
    summary:
      'Tall external drives reading and writing 1,500-foot reels of thin nickel-plated phosphor-bronze metallic tape—each reel holding 1.44 million characters (equal to ~18,000 IBM punch cards!).',
    physics:
      'How do heavy tape reels start and stop in 5 milliseconds without snapping the metal tape? Look at the two clear Vacuum Buffer Columns beneath the reels: suction pulls a loose U-shaped loop of tape into each column so the read head accelerates just a few grams of tape instantly!',
    details: [
      'Replacing bulky paper card decks with reusable high-speed metallic tape changed business data processing forever.',
    ],
  },
  mercuryTank: {
    id: 'mercuryTank',
    name: '1,000-Word Mercury Delay-Line Memory',
    subtitle: 'Scaled-Up Acoustic Sound-Wave RAM',
    badge: 'ACOUSTIC RAM',
    cameraPos: [-3.6, 2.7, 4.8],
    cameraTarget: [-2.65, 1.35, -0.3],
    summary:
      'Seven large cylindrical mercury tanks holding 100 acoustic channels (1,000 twelve-character words = 12,000 characters of live RAM).',
    physics:
      'Just like BINAC, data circled continuously as ultrasonic waves through heated liquid mercury between quartz crystals—making it the last great computer built on acoustic memory before Magnetic Core RAM took over!',
    details: [
      'Click "Mercury Delay-Line RAM" in the breakdown panel to inspect a single tube’s crystal physics in 3D.',
    ],
  },
  console: {
    id: 'console',
    name: 'Supervisory Control Console & Typewriter',
    subtitle: 'Interactive Operator Desk & Live Printout',
    badge: 'OPERATOR DESK',
    cameraPos: [0.0, 2.5, 4.6],
    cameraTarget: [0.0, 1.0, 1.15],
    summary:
      'The iconic desk where operators monitored register neon lights (`rA`, `rX`, `PC`), controlled UNISERVO tape drives, and received typed answers on an electric typewriter.',
    physics:
      'On Election Night 1952, UNIVAC famously predicted Dwight Eisenhower’s 442-to-89 electoral landslide with only 5–7% of votes counted—stunned TV producers initially thought the computer was broken until actual results matched within 1%!',
    details: [
      'Switch programs below between 1952 CBS Election, 1950 U.S. Census, and 1954 GE Payroll!',
    ],
  },
};

export const UNIVAC_TOUR_STEPS = [
  {
    id: 'commercial',
    title: '1. 1951: The First Commercial Computer',
    componentId: 'cpuBay',
    phaseT: 0.1,
    xray: false,
    caption:
      'Built by Eckert & Mauchly right after BINAC, UNIVAC I was the first computer sold to businesses, the Census Bureau, and TV networks—bringing stored-program computing out of military labs.',
    cameraPos: [0.0, 3.3, 6.8],
    cameraTarget: [0.0, 1.4, -0.2],
  },
  {
    id: 'uniservo_vacuum',
    title: '2. UNISERVO Metal Tape & Vacuum Columns',
    componentId: 'uniservo',
    phaseT: 0.15,
    xray: false,
    caption:
      'One UNISERVO metallic tape reel replaced 18,000 IBM punch cards! Notice the U-shaped loops bobbing in the glass Vacuum Buffer Columns—letting the tape accelerate in milliseconds without snapping.',
    cameraPos: [3.6, 2.5, 4.4],
    cameraTarget: [2.7, 1.35, -0.1],
  },
  {
    id: 'alphanumeric',
    title: '3. Alphanumeric Text & 5,400 Tubes',
    componentId: 'cpuBay',
    phaseT: 0.62,
    xray: true,
    caption:
      'With X-Ray Doors active, see the glowing vacuum-tube racks inside! Unlike BINAC’s pure numbers, UNIVAC used 6-bit alphanumeric words (`A–Z`, `0–9`) so companies could store names, states, and payrolls.',
    cameraPos: [0.0, 2.8, 5.2],
    cameraTarget: [0.0, 1.55, -0.7],
  },
  {
    id: 'election_1952',
    title: '4. Election Night 1952 Live on CBS',
    componentId: 'console',
    phaseT: 0.88,
    xray: false,
    caption:
      'On November 4, 1952, UNIVAC predicted Eisenhower’s 442–89 landslide from just 7% of early returns—making "electronic brains" a household name overnight!',
    cameraPos: [0.0, 2.4, 4.5],
    cameraTarget: [0.0, 1.0, 1.15],
  },
];
