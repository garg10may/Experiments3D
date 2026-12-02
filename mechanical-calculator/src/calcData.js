export const CALC_COMPONENTS_INFO = {
  steppedDrum: {
    id: 'steppedDrum',
    name: 'Leibniz Stepped Drum (Staffelwalze, 1673)',
    subtitle: 'Variable-Tooth Cylinder for Any Digit (0–9)',
    badge: 'INPUT DRUM',
    cameraPos: [-1.4, 2.5, 4.6],
    cameraTarget: [-0.8, 1.0, 0.3],
    summary:
      'A rotating cylinder machined with 9 longitudinal ribs of stair-stepped lengths. Sliding the small Input Pinion along the drum chooses how many teeth (0 through 9) mesh during one crank turn.',
    physics:
      'Why stepped lengths? At Position 0, zero teeth reach the pinion. At Position 4, only the 4 longest ribs reach far enough to engage the pinion—advancing the register by +4 in a single rotation! Turning the crank 3 times at Position 4 performs 4 × 3 = 12!',
    details: [
      'Invented by Gottfried Wilhelm Leibniz in 1673 and used in mechanical calculators for nearly 300 years (including the 1820 Arithmometer & Curta!).',
    ],
  },
  dials: {
    id: 'dials',
    name: 'Accumulator Number Wheels (0000–9999)',
    subtitle: 'Base-10 Brass Register Drums',
    badge: 'REGISTER',
    cameraPos: [0.8, 2.6, 4.5],
    cameraTarget: [0.3, 1.2, -0.3],
    summary:
      'Four 10-tooth brass wheels labeled 0–9 around their rims (`Ones`, `Tens`, `Hundreds`, `Thousands`), visible through windows in the brass top plate.',
    physics:
      'Each tooth represents 1/10th of a revolution (36°). When the Ones wheel rotates 36° × N teeth, the window rotates smoothly to display the new digit.',
    details: [
      'Try setting the Register to 0999 ("Load 0999" button below) and adding +1 to watch a full ripple carry to 1000!',
    ],
  },
  carryPawl: {
    id: 'carryPawl',
    name: 'Pascaline Carry Pawl (Sautoir, 1642)',
    subtitle: 'Automatic 9 → 0 Ripple Carry Latch',
    badge: 'CARRY MECHANISM',
    cameraPos: [0.2, 2.7, 3.9],
    cameraTarget: [0.0, 1.3, -0.3],
    summary:
      'A hinged weighted lever (Pascal’s "sautoir") sitting between each pair of adjacent number wheels.',
    physics:
      'Why is mechanical carry so tricky? If two gears stayed permanently meshed at 10:1, cranking 999+1 would jam from friction! Instead, a single Carry Pin on the right wheel lifts the weighted pawl as it approaches 9, then drops it at 9→0—nudging the next wheel forward by exactly 1 tooth!',
    details: [
      'Blaise Pascal invented this gravity-assisted carry mechanism at age 19 in 1642 to help his father with tax accounting.',
    ],
  },
  crank: {
    id: 'crank',
    name: 'Hand Crank & Main Drive Shaft',
    subtitle: 'Human-Powered Clock Cycle',
    badge: 'DRIVE CRANK',
    cameraPos: [-2.8, 2.4, 4.2],
    cameraTarget: [-1.8, 1.0, 0.2],
    summary:
      'One full 360° turn of the hand crank spins the Stepped Drum once—adding the selected digit (`0–9`) into the register.',
    physics:
      'Notice the major limitation: a human still had to set the digits and turn the crank step-by-step. Combining mechanical calculation with Jacquard’s punched-card instructions was Charles Babbage’s dream—finally realized electronically in ENIAC & BINAC!',
    details: [
      'Click "Turn Crank (+N)" or "Multiply (×3 Turns)" below to watch the gears mesh in real time.',
    ],
  },
};

export const CALC_TOUR_STEPS = [
  {
    id: 'intro',
    title: '1. Before Computers: Mechanical Gears (1642–1673)',
    componentId: 'dials',
    digit: 3,
    presetVal: 0,
    explode: 0,
    caption:
      'Long before electricity or punch cards, Blaise Pascal (1642) and Gottfried Leibniz (1673) proved brass gears could perform exact arithmetic—if you solved two puzzles: variable input and automatic carry!',
    cameraPos: [0.4, 2.9, 5.4],
    cameraTarget: [0.0, 1.0, 0.0],
  },
  {
    id: 'stepped_drum',
    title: '2. Leibniz’s Stepped Drum: Adding Any Digit 0–9',
    componentId: 'steppedDrum',
    digit: 5,
    presetVal: 4,
    explode: 0,
    caption:
      'Look at the stepped cylinder in front! Its 9 teeth have stair-stepped lengths. Sliding the Input Pinion to Digit 5 positions it where 5 ribs engage—so 1 crank turn adds +5!',
    cameraPos: [-1.2, 2.4, 4.3],
    cameraTarget: [-0.6, 1.0, 0.3],
  },
  {
    id: 'carry_cascade',
    title: '3. Pascal’s Carry Pawl (999 + 1 → 1000)',
    componentId: 'carryPawl',
    digit: 1,
    presetVal: 999,
    explode: 0,
    caption:
      'We loaded 0999 into the register with Input = 1. Click "Turn Crank (+1)" below and watch the Ones Carry Pin kick the Tens wheel, cascading right across Hundreds and Thousands to 1000!',
    cameraPos: [0.2, 2.7, 4.0],
    cameraTarget: [0.0, 1.25, -0.3],
  },
  {
    id: 'missing_program',
    title: '4. Why Jacquard & Electricity Came Next',
    componentId: 'crank',
    digit: 4,
    presetVal: 12,
    explode: 0.45,
    caption:
      'Mechanical calculators were brilliant at arithmetic, but had no automatic program—a human had to set levers and crank every step. Adding Jacquard’s punched cards (1804) and later electronic vacuum tubes (ENIAC 1945) gave birth to modern computers!',
    cameraPos: [-2.2, 2.8, 5.0],
    cameraTarget: [-0.4, 1.0, 0.0],
  },
];
