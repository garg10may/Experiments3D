/**
 * Educational metadata, camera presets, and guided tour steps for the 3D Punch Card Machine.
 */

export const COMPONENTS_INFO = {
  card: {
    id: 'card',
    name: '80-Column IBM Punch Card',
    subtitle: 'Paper Binary Memory (7⅜" × 3¼" Cardstock)',
    badge: 'MEDIUM',
    cameraPos: [-0.8, 5.2, 6.2],
    cameraTarget: [0, 0.3, 0],
    summary:
      'A stiff, dry Manila paper card divided into 80 vertical columns and 12 horizontal rows. Each column stores exactly 1 character using a pattern of rectangular holes.',
    physics:
      'Paper is both an electrical insulator and opaque to light. Punching a hole removes that barrier at a precise (row, column) coordinate, turning a physical gap into a readable binary "1".',
    details: [
      'Top 3 rows (12, 11, 0) are Zone rows; rows 1–9 are Digit rows.',
      'The clipped top-left corner lets operators instantly spot an upside-down or backward card in a deck.',
      '80 columns = 80 bytes of text (the origin of the classic 80-character terminal width!).',
    ],
  },
  brushes: {
    id: 'brushes',
    name: '12 Wire Reading Brushes',
    subtitle: 'Electromechanical Contact Sensors (Brush Mode)',
    badge: 'SENSOR (BRUSH)',
    cameraPos: [2.8, 3.3, 3.8],
    cameraTarget: [0.0, 0.75, 0.0],
    summary:
      'Twelve fine, spring-loaded phosphor-bronze wire brushes suspended directly above the 12 card rows at the read station.',
    physics:
      'As the card slides underneath, solid paper pushes the springy bristles upward—keeping the electrical circuit OPEN (0). Whenever a rectangular hole passes under a brush, the bristles snap downward through the paper and touch the grounded brass roller below, closing the circuit (1).',
    details: [
      'Each brush is electrically wired to its own row line (12, 11, 0, 1..9) in the decoder.',
      'Multiple wire strands per brush ensure reliable contact even at 800+ cards per minute.',
      'Switch to Optical Mode to compare this mechanical switch with light-beam sensing!',
    ],
  },
  roller: {
    id: 'roller',
    name: 'Brass Contact Roller',
    subtitle: 'Common Ground / Return Electrode (Brush Mode)',
    badge: 'ELECTRODE',
    cameraPos: [3.2, 1.3, 4.2],
    cameraTarget: [0.0, -0.35, 0.0],
    summary:
      'A precision-machined rotating brass cylinder directly beneath the 12 reading brushes, connected via a slip-ring to the machine’s power return rail.',
    physics:
      'Whenever any wire brush drops through a punched hole, it touches this conductive brass surface. Current flows from the energized brush, through the tip into the brass roller, and triggers a solenoid or relay pulse for that specific row.',
    details: [
      'Rotates continuously in sync with card motion so friction never wears a groove in one spot.',
      'In Optical Mode, this roller is replaced by a stationary bank of 12 silicon photodiodes.',
    ],
  },
  opticalHead: {
    id: 'opticalHead',
    name: '12-Channel Optical Read Head',
    subtitle: 'Collimated Light Bar + Photodiode Array (Optical Mode)',
    badge: 'SENSOR (OPTICAL)',
    cameraPos: [3.2, 2.8, 4.2],
    cameraTarget: [0.0, 0.45, 0.0],
    summary:
      'Later high-speed readers (like the IBM 2501) replaced physical wire brushes with 12 beams of light above the card and 12 phototransistors below.',
    physics:
      'Solid cardstock blocks light, leaving the photodiode underneath in shadow (0 / LOW). When a punched hole passes the read slit, light shoots straight through the hole and hits the photodiode, generating an electrical voltage pulse (1 / HIGH) with zero mechanical wear.',
    details: [
      'No touching parts means cards don’t fray and reading speeds jumped past 1,000 cards/minute.',
      'Fiber-optic light pipes or lens slits kept adjacent row beams from bleeding into each other.',
    ],
  },
  feedRollers: {
    id: 'feedRollers',
    name: 'Capstan & Pinch Feed Rollers',
    subtitle: 'Precision Card Transport System',
    badge: 'TRANSPORT',
    cameraPos: [-3.4, 3.0, 5.2],
    cameraTarget: [-1.8, 0.25, 0.0],
    summary:
      'Rubberized upper pinch rollers press the card tightly against driven steel capstan rollers beneath the track, pulling it smoothly left-to-right.',
    physics:
      'Column-by-column reading requires constant, slip-free velocity. If the card slipped even half a millimeter, the machine would misalign columns and scramble characters.',
    details: [
      'Entry rollers feed the card from the input hopper into the read station.',
      'Exit rollers pull the card clear into the output stacker after column 80 passes.',
    ],
  },
  timingWheel: {
    id: 'timingWheel',
    name: 'Slotted Timing Emitter Wheel',
    subtitle: 'Column Synchronization Clock (1..80)',
    badge: 'TIMING SYNC',
    cameraPos: [2.6, 2.4, -4.4],
    cameraTarget: [0.2, 0.0, -2.55],
    summary:
      'A notched encoder disc geared directly to the drive shaft. Every time the card advances by the exact width of 1 column, a slot triggers a clock pulse.',
    physics:
      'How does the machine tell the difference between ONE space and FIVE spaces in a row, where no holes appear? The timing wheel answers "Read Column #N NOW!" regardless of whether any hole is present.',
    details: [
      'Generates 80 evenly spaced strobe pulses per card pass.',
      'The decoder only samples the 12 brush/photocell lines during each timing pulse.',
    ],
  },
  decoder: {
    id: 'decoder',
    name: '12-Wire Bus & Hollerith Decoder',
    subtitle: 'Zone + Digit Relay / Logic Matrix',
    badge: 'DECODER',
    cameraPos: [4.2, 3.5, 4.8],
    cameraTarget: [1.5, 0.6, -1.6],
    summary:
      'Twelve insulated wires carry row signals (12, 11, 0, 1–9) from the read head into a decoding matrix that translates active row combinations into characters.',
    physics:
      'When a column is strobed, active row pulses energize coils or logic gates. For example, Row 12 (Zone) + Row 1 (Digit) activate together to decode the letter "A"; Row 11 + Row 5 decode "N"; Row 4 alone decodes "4".',
    details: [
      'Converts 12 parallel row bits per column into internal binary (BCD / EBCDIC / ASCII).',
      'Watch the glowing pulses travel along the colored bus lines whenever a hole conducts!',
    ],
  },
  hopper: {
    id: 'hopper',
    name: 'Input Hopper & Output Stacker',
    subtitle: 'Card Deck Feeder & Receiver Trays',
    badge: 'HOPPER',
    cameraPos: [-6.5, 4.5, 6.5],
    cameraTarget: [-3.5, 0.4, 0.0],
    summary:
      'Cards sit stacked in the left input hopper; a thin picker knife slides the bottom card into the feed rollers, and after reading, cards glide into the right output stacker.',
    physics:
      'A mechanical throat plate leaves a gap just slightly thicker than one card (0.007 inches), preventing two cards from feeding at once.',
    details: [
      'Programmers carried boxes of hundreds or thousands of cards—one card per line of code!',
      'Dropping a box of unnumbered cards was every programmer’s worst nightmare.',
    ],
  },
};

export const TOUR_STEPS = [
  {
    id: 'overview',
    title: '1. The Core Idea: Paper as Memory',
    componentId: 'card',
    mode: 'brush',
    explode: 0,
    xray: false,
    colIndex: 0,
    caption:
      'Before magnetic disks or RAM, computers stored programs and data on stiff paper cards. Each card has 80 vertical columns and 12 rows. Holes act as 1s; solid paper acts as 0s.',
    cameraPos: [0.5, 5.8, 7.6],
    cameraTarget: [0, 0.3, 0],
  },
  {
    id: 'brush_physics',
    title: '2. Electromechanical Reading (Brushes)',
    componentId: 'brushes',
    mode: 'brush',
    explode: 0,
    xray: true,
    colIndex: 0,
    caption:
      'How does electricity read paper? Paper is an electrical INSULATOR. Above the card sit 12 springy wire brushes; below spins a metal brass roller. Solid paper blocks contact—but when a hole passes under a brush, the wire snaps through and touches the roller, closing the circuit!',
    cameraPos: [2.4, 2.2, 3.1],
    cameraTarget: [0.0, 0.35, 0.0],
  },
  {
    id: 'optical_physics',
    title: '3. Optical Reading (Light & Photocells)',
    componentId: 'opticalHead',
    mode: 'optical',
    explode: 0,
    xray: true,
    colIndex: 4,
    caption:
      'Later readers replaced brushes with light! Twelve collimated light beams shine from above onto 12 photodiodes below. Paper casts a shadow (0); a punched hole lets the light beam shoot straight through onto the sensor (1)—reading over 1,000 cards per minute with zero friction.',
    cameraPos: [2.5, 2.2, 3.2],
    cameraTarget: [0.0, 0.35, 0.0],
  },
  {
    id: 'timing_sync',
    title: '4. Timing Wheel: Knowing Which Column',
    componentId: 'timingWheel',
    mode: 'brush',
    explode: 0.25,
    xray: false,
    colIndex: 5,
    caption:
      'If a card has 5 blank spaces in a row, there are NO holes at all. How does the machine know 5 columns passed? The slotted Timing Wheel is geared to the feed rollers and fires 1 clock pulse per column, telling the decoder exactly when to sample the 12 rows.',
    cameraPos: [3.2, 2.6, -4.6],
    cameraTarget: [0.2, 0.1, -2.3],
  },
  {
    id: 'decoder_logic',
    title: '5. Decoding 12 Rows into Characters',
    componentId: 'decoder',
    mode: 'brush',
    explode: 0.35,
    xray: false,
    colIndex: 0,
    caption:
      'Each hole sends a pulse down its row wire (12, 11, 0, or 1–9) into the Decoder Matrix. Combining a Zone hole (12, 11, or 0) with a Digit hole (1–9) uniquely encodes every letter A–Z, digit 0–9, and punctuation mark!',
    cameraPos: [4.2, 3.5, 5.2],
    cameraTarget: [1.0, 0.5, -1.2],
  },
  {
    id: 'sandbox',
    title: '6. Punch & Read Your Own Card',
    componentId: 'card',
    mode: 'brush',
    explode: 0,
    xray: false,
    colIndex: 0,
    caption:
      'Try typing your own message in the Card Puncher panel or toggling individual holes on the matrix! Hit Play or Step 1 Column to watch the brushes or light beams read your exact data.',
    cameraPos: [1.8, 5.4, 7.8],
    cameraTarget: [0, 0.2, 0],
  },
];
