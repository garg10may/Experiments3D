/**
 * Educational Metadata & 6-Step Guided Tour for the 1890 Hollerith US Census Machine
 */

export const CENSUS_COMPONENTS_INFO = {
  card: {
    id: 'card',
    name: '1890 Hollerith Census Card',
    subtitle: 'Dollar-Bill Sized Demographic Record (1 Card = 1 Citizen)',
    badge: 'DATA RECORD',
    cameraPos: [-0.8, 3.8, 4.4],
    cameraTarget: [-1.1, 0.2, 0.6],
    summary:
      'Stiff manila cardstock the exact size of an 1890 US dollar bill (so Hollerith could store cards in existing Treasury money drawers!). Each punched hole records one demographic fact about a single person.',
    physics:
      'Paper acts as an electrical insulator between the brass pins above and the liquid mercury cups below. Only where a hole has been punched can electricity pass through.',
    details: [
      'The 1890 US Census recorded ~62.9 million citizens—each represented by one punched card.',
      'Tabulating the 1880 Census by hand took 8 years; Hollerith’s machine counted 1890 in about 1 year!',
    ],
  },
  pinPress: {
    id: 'pinPress',
    name: 'Spring-Loaded Brass Pin Press & Lever',
    subtitle: 'Parallel 18-Pin Sensing Head (Reads All Holes at Once)',
    badge: 'PIN PRESS',
    cameraPos: [-2.4, 3.0, 3.8],
    cameraTarget: [-1.1, 0.9, 0.6],
    summary:
      'When the operator pulls down the brass hand lever, this upper frame lowers a grid of spring-loaded telescoping brass pins onto the stationary card.',
    physics:
      'Every pin has its own tiny coil spring inside the press block. Where the card is SOLID paper, the pin gets pushed upward inside its sleeve—staying disconnected. Where there is a HOLE, the pin drops straight through the paper!',
    details: [
      'Unlike later rolling machines, the 1890 reader read every hole on the card simultaneously in one press.',
      'Turn on X-Ray Press to watch individual pins compress upward against solid paper while hole pins plunge down.',
    ],
  },
  mercuryCups: {
    id: 'mercuryCups',
    name: 'Liquid Mercury-Cup Bed',
    subtitle: 'Vulcanite Block with 18 Conductive Mercury Pools',
    badge: 'CONTACT BED',
    cameraPos: [-0.2, 2.2, 3.4],
    cameraTarget: [-1.1, 0.1, 0.6],
    summary:
      'Directly beneath the card tray sits a hard-rubber (vulcanite) block drilled with 18 small cups filled with liquid mercury—one pool under every possible hole location.',
    physics:
      'Why liquid mercury? Solid metal contacts could oxidize, bounce, or miss if a pin landed slightly off-center. Dipping a brass pin into liquid mercury guarantees an effortless, zero-friction, 100% reliable electrical connection!',
    details: [
      'Each mercury cup is wired individually to a counter dial or relay.',
      'Later Hollerith machines replaced toxic mercury cups with wire brushes and brass rollers.',
    ],
  },
  battery: {
    id: 'battery',
    name: 'Wet-Cell Battery & Completion Bell',
    subtitle: 'DC Power Source & Audible Card-Check Bell',
    badge: 'POWER & BELL',
    cameraPos: [-4.6, 2.8, 3.6],
    cameraTarget: [-3.4, 0.6, -0.4],
    summary:
      'Glass-jar wet-cell batteries supply low-voltage DC electricity to the upper Pin Press. A brass bell rings once every time a valid card completes a circuit.',
    physics:
      'Current enters the upper press, waits at every pin, and only flows down through pins that enter mercury cups. If a card was inserted backward or unpunched, no current flows and the bell stays silent—alerting the operator immediately!',
    details: [
      'Skilled operators could listen to the steady rhythm of the bell and tabulate 50–80 cards per minute.',
    ],
  },
  dials: {
    id: 'dials',
    name: 'Clock-Like Counter Dial Rack',
    subtitle: '12 Electromagnetic Stepping Registers (0–9,999)',
    badge: 'TABULATOR',
    cameraPos: [-0.6, 3.6, 4.8],
    cameraTarget: [-1.1, 2.3, -1.6],
    summary:
      'An upright mahogany cabinet housing clock-like analog dials. Each dial counts one specific census metric (Male, Female, Native Born, Foreign Born, Farming, etc.).',
    physics:
      'Every pulse from a mercury cup energizes a small electromagnet behind that dial, pulling a pawl that ticks the main dial needle forward by 1/100th of a revolution (and steps a tiny inner "hundreds" hand every 100 ticks).',
    details: [
      'Full 1890 machines had up to 40 dials plus mechanical relay logic to count combinations like "Married AND Foreign Born"!',
      'At the end of the day, clerks wrote down the dial readings and reset the hands to zero.',
    ],
  },
  sorter: {
    id: 'sorter',
    name: 'Electromagnetic Sorting Box',
    subtitle: 'Spring-Loaded Trapdoor Bins',
    badge: 'SORTER',
    cameraPos: [4.2, 3.4, 4.4],
    cameraTarget: [2.6, 0.8, 0.3],
    summary:
      'Sitting right beside the tabulator, this wooden cabinet contains compartment bins with spring-loaded lids held shut by latches.',
    physics:
      'When you select a sorting category (like Birthplace or Age), the matching hole’s electrical pulse triggers ONE solenoid inside the Sorting Box—popping open that specific bin’s lid so the operator drops the card right inside!',
    details: [
      'Sorting cards into state, age, and occupation piles let census workers run cross-tabulations rapidly.',
      'Change the "Sort Box By" dropdown in the top bar to watch different bin lids pop open!',
    ],
  },
};

export const CENSUS_TOUR_STEPS = [
  {
    id: 'problem',
    title: '1. The 1890 Census Crisis',
    componentId: 'card',
    phaseT: 0.1,
    explode: 0,
    xray: false,
    caption:
      'Hand-counting the 1880 US Census took 8 years—nearly outlasting the decade! Herman Hollerith turned every citizen’s survey answers into punched holes on a dollar-bill-sized paper card so electricity could count them.',
    cameraPos: [-0.6, 3.8, 4.6],
    cameraTarget: [-1.1, 0.3, 0.5],
  },
  {
    id: 'mercury_physics',
    title: '2. Pins Meet Liquid Mercury!',
    componentId: 'mercuryCups',
    phaseT: 0.42,
    explode: 0,
    xray: true,
    caption:
      'Pulling the lever lowers 18 spring-loaded brass pins onto the card. Solid paper pushes pins upward (circuit OPEN). Punched holes let pins plunge straight through into pools of liquid mercury below—closing the circuit!',
    cameraPos: [-2.4, 2.2, 3.0],
    cameraTarget: [-1.1, 0.45, 0.6],
  },
  {
    id: 'parallel_dials',
    title: '3. Parallel Counting on Clock Dials',
    componentId: 'dials',
    phaseT: 0.64,
    explode: 0,
    xray: false,
    caption:
      'Because every hole has its own mercury cup and wire, ALL attributes on a person’s card are counted at the exact same instant! Each electrical pulse ticks its electromagnet dial forward by +1 and rings the bell.',
    cameraPos: [-0.5, 3.5, 4.6],
    cameraTarget: [-1.1, 2.2, -1.5],
  },
  {
    id: 'sorting_box',
    title: '4. Automated Sorting Box',
    componentId: 'sorter',
    phaseT: 0.88,
    explode: 0,
    xray: false,
    caption:
      'At the end of the press, a relay fires inside the Sorting Box on the right—popping open ONE trapdoor lid matching the citizen’s Birthplace, Age, or Occupation so the operator drops the card into the right bin.',
    cameraPos: [4.2, 3.2, 4.5],
    cameraTarget: [2.4, 0.8, 0.2],
  },
  {
    id: 'explode_inspect',
    title: '5. Inside the Tabulator Sandwich',
    componentId: 'pinPress',
    phaseT: 0.42,
    explode: 0.55,
    xray: true,
    caption:
      'With Exploded View active, trace the complete stack from bottom to top: 18 Mercury Cups → Insulating Paper Card → 18 Spring-Loaded Brass Pins → Wet-Cell Battery & Dial Cabinet.',
    cameraPos: [-3.4, 3.4, 4.8],
    cameraTarget: [-0.8, 1.0, 0.2],
  },
  {
    id: 'interactive_census',
    title: '6. Punch & Tabulate Your Own Citizen!',
    componentId: 'card',
    phaseT: 0.1,
    explode: 0,
    xray: false,
    caption:
      'Click any of the 18 demographic buttons below (Sex, Age, Marital, Birthplace, Work, Literacy) to re-punch the 3D census card, change the Sorting Box rule, and watch the dials & sorting bins respond!',
    cameraPos: [-0.4, 5.2, 8.8],
    cameraTarget: [-0.2, 1.0, 0.0],
  },
];
