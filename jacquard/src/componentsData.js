/**
 * Educational Component Encyclopedia & 6-Step Guided Tour for the 3D Jacquard Loom.
 */

export const LOOM_COMPONENTS_INFO = {
  cards: {
    id: 'cards',
    name: 'Laced Punched Card Chain',
    subtitle: 'Endless Mechanical Program Belt (1 Card = 1 Weft Row)',
    badge: 'PROGRAM TAPE',
    cameraPos: [-4.4, 5.2, 4.6],
    cameraTarget: [-1.4, 3.2, -0.4],
    summary:
      'Thick, stiff pasteboard cards stitched together edge-to-edge into a continuous loop. Each card stores the exact up/down instructions for all 16 warp threads on a single pass of the shuttle.',
    physics:
      'Unlike an IBM reader that senses holes with electricity or light, the Jacquard loom uses pure mechanical pressure: a hole lets a steel needle pass harmlessly inside the prism, while solid card pushes the needle backward.',
    details: [
      'Complex silk portraits required chains of 20,000+ laced cards draped over overhead racks!',
      'Round guide holes at the card ends lock onto pegs on the prism for exact alignment.',
      'This 1804 punched-card loop directly inspired Charles Babbage and Herman Hollerith.',
    ],
  },
  prism: {
    id: 'prism',
    name: '4-Sided Card Prism (Cylinder)',
    subtitle: 'Indexing Drum & Card-to-Needle Press',
    badge: 'INDEXER',
    cameraPos: [-3.8, 4.4, 3.8],
    cameraTarget: [-1.1, 3.3, 0.0],
    summary:
      'A square wooden & brass drum perforated with 16 matching holes on each of its four faces. Before every shuttle pass, a pawl rotates the prism 90° to advance the card chain by one card.',
    physics:
      'Once indexed, the entire prism swings horizontally inward to press the active card flat against the 16 sensing needles. Because the prism face itself is drilled with holes, needles aligned with a card hole slide right inside without resistance.',
    details: [
      'Conical brass registration pegs at each end engage the cards’ edge holes so cards never slip.',
      'In Phase 1 (Index), watch the prism turn 90°; in Phase 2 (Press), watch it push into the needles.',
    ],
  },
  needles: {
    id: 'needles',
    name: '16 Spring-Loaded Sensing Needles',
    subtitle: 'Horizontal Mechanical Feelers & Rear Spring Box',
    badge: 'SENSORS',
    cameraPos: [-1.2, 4.8, 4.4],
    cameraTarget: [-0.2, 3.3, 0.0],
    summary:
      'Sixteen horizontal steel wires arranged across the width of the head. Each needle passes through a small eyelet loop around one vertical hook, and is pressed forward by a tiny helical spring at the back.',
    physics:
      'When the card presses against the needles: HOLE = needle tip slips into the hole, spring stays relaxed, and its hook stays upright. SOLID CARD = card pushes needle backward against its rear spring, bending its vertical hook out of the lifting knife’s path!',
    details: [
      'Think of each needle as a mechanical logic inverter: solid card pushes -> disables hook.',
      'Turn on X-Ray Head to watch the rear coil springs compress whenever a solid card spot pushes a needle!',
    ],
  },
  hooks: {
    id: 'hooks',
    name: 'Vertical Hooks & Griffe Knives',
    subtitle: 'Mechanical Selector Latch & Lifting Frame',
    badge: 'ACTUATOR',
    cameraPos: [2.4, 5.2, 4.4],
    cameraTarget: [0.0, 3.6, 0.0],
    summary:
      'Above the needles sits the Griffe—a reciprocating metal knife bar—and 16 springy vertical hooks whose tops normally hang directly above the knife edge.',
    physics:
      'Only hooks kept upright by a card HOLE remain seated over the Griffe blade. When the Griffe rises in Phase 3, it catches those upright hooks and hoists their warp threads up. Hooks tilted aside by a pushed needle miss the blade completely and stay down!',
    details: [
      'One simple reciprocating motion from a foot treadle or steam shaft lifts all selected threads at once.',
      'This converts binary holes (1/0) into high-force physical lifting without motors or electricity.',
    ],
  },
  harness: {
    id: 'harness',
    name: 'Harness Cords, Heddles & Lingoes',
    subtitle: 'Thread Linkages & Lead Tension Weights',
    badge: 'LINKAGE',
    cameraPos: [3.2, 2.5, 5.0],
    cameraTarget: [0.0, 1.3, 0.0],
    summary:
      'Braided harness cords connect each vertical hook in the overhead Jacquard head down to a metal heddle eye holding one warp thread. Heavy brass/lead weights called Lingoes hang below.',
    physics:
      'When a hook rises, its cord pulls the heddle eye (and its warp thread) upward. When the Griffe descends, gravity pulling on the Lingoes snaps the heddles and warp threads cleanly back down.',
    details: [
      'In real industrial looms, a single hook could control multiple repeated harness cords to mirror motifs.',
      'Lingoes keep cords taut so threads never tangle when returning to the bottom shed.',
    ],
  },
  warp: {
    id: 'warp',
    name: 'Warp Threads & Open Shed',
    subtitle: '16 Tensioned Longitudinal Silk Threads',
    badge: 'WARP / SHED',
    cameraPos: [4.2, 2.2, 5.4],
    cameraTarget: [0.2, 0.1, 0.4],
    summary:
      'Sixteen gold warp threads stretch from the rear Warp Beam through the heddle eyes to the front woven cloth. Raising selected threads creates a triangular tunnel called the Shed.',
    physics:
      'Wherever a warp thread is lifted UP (card had a HOLE), the shuttle passes UNDER it—so the gold warp sits visibly on the TOP face of the fabric. Where the warp stays DOWN (solid card), the indigo weft passes OVER it.',
    details: [
      'Warp = longitudinal (front-to-back) threads; Weft = horizontal thread carried by the shuttle.',
      'Binary pixel art in 1804: Warp-on-top = 1 (Gold), Weft-on-top = 0 (Indigo).',
    ],
  },
  shuttle: {
    id: 'shuttle',
    name: 'Flying Shuttle & Weft Yarn',
    subtitle: 'Horizontal Cross-Thread Carrier',
    badge: 'WEFT',
    cameraPos: [3.8, 2.4, 5.2],
    cameraTarget: [0.0, 0.2, 1.4],
    summary:
      'A sleek boat-shaped wooden shuttle housing a pirn (bobbin) of contrasting indigo weft yarn. In Phase 4, it darts left-to-right (and back) straight through the open Shed.',
    physics:
      'Because the Shed cleanly separates raised warps above from lowered warps below, one quick throw of the shuttle interlaces all 16 threads in a single horizontal pick.',
    details: [
      'Alternating shuttle direction (left→right, then right→left) creates clean selvage edges on the cloth.',
    ],
  },
  cloth: {
    id: 'cloth',
    name: 'Reed Comb & Woven Brocade Cloth',
    subtitle: 'Beat-Up Batten & Growing Patterned Textile',
    badge: 'OUTPUT CLOTH',
    cameraPos: [2.8, 3.0, 6.2],
    cameraTarget: [0.0, 0.1, 2.2],
    summary:
      'A vertical steel comb (the Reed) swings forward in Phase 5 to beat the newly laid weft thread tightly against the cloth edge, locking the woven pattern onto the front Cloth Beam.',
    physics:
      'Each completed pick adds one crisp row of gold-over-indigo / indigo-over-gold interlacing to the 3D fabric, gradually building the exact 16×16 motif punched into the card chain.',
    details: [
      'Watch the cloth surface closely: every gold crown is a spot where the card had a hole!',
    ],
  },
};

export const LOOM_TOUR_STEPS = [
  {
    id: 'program',
    title: '1. The Mechanical Program (Card Chain)',
    componentId: 'cards',
    phaseT: 0.05,
    explode: 0,
    xray: false,
    caption:
      'A Jacquard loom weaves complex patterns automatically using a continuous loop of laced pasteboard cards. Each card encodes ONE horizontal row of the fabric: holes mean "lift warp up", solid spots mean "leave warp down".',
    cameraPos: [-4.6, 5.2, 5.2],
    cameraTarget: [-1.0, 3.0, 0.0],
  },
  {
    id: 'prism_index',
    title: '2. Indexing the 4-Sided Card Prism',
    componentId: 'prism',
    phaseT: 0.12,
    explode: 0,
    xray: false,
    caption:
      'At the start of every pick, the square perforated Prism turns 90° to bring the next card to the front face, then swings inward to press that card flat against 16 steel sensing needles.',
    cameraPos: [-3.4, 4.3, 3.6],
    cameraTarget: [-1.0, 3.3, 0.0],
  },
  {
    id: 'needle_hook',
    title: '3. How a Hole Controls a Hook (No Electricity!)',
    componentId: 'needles',
    phaseT: 0.35,
    explode: 0,
    xray: true,
    caption:
      'Look inside the X-Ray needle box! Where the card has a HOLE, the needle slips inside the prism and its vertical hook stays UPRIGHT over the knife. Where the card is SOLID, it pushes the needle back—tilting the hook sideways clear of the knife!',
    cameraPos: [-0.8, 4.6, 4.0],
    cameraTarget: [-0.2, 3.35, 0.0],
  },
  {
    id: 'griffe_shed',
    title: '4. The Griffe Lift & Opening the Shed',
    componentId: 'hooks',
    phaseT: 0.58,
    explode: 0,
    xray: true,
    caption:
      'Now the Griffe (lifting knife bar) rises! It catches ONLY the upright hooks (holes) and pulls their harness cords upward—raising those gold warp threads to open a triangular tunnel called the Shed.',
    cameraPos: [3.2, 4.2, 5.6],
    cameraTarget: [0.0, 2.2, 0.4],
  },
  {
    id: 'shuttle_cloth',
    title: '5. Shuttle Throw & Beating Up Cloth',
    componentId: 'shuttle',
    phaseT: 0.76,
    explode: 0,
    xray: false,
    caption:
      'The wooden shuttle shoots across through the open Shed, laying an indigo weft thread. The Reed comb beats it tight into the cloth—revealing gold warp on top wherever there was a hole, and indigo weft on top wherever the card was solid!',
    cameraPos: [3.4, 2.8, 5.8],
    cameraTarget: [0.0, 0.2, 1.5],
  },
  {
    id: 'design_own',
    title: '6. Design & Weave Your Own Pattern!',
    componentId: 'cloth',
    phaseT: 0.5,
    explode: 0,
    xray: false,
    caption:
      'Click cells in the 16×16 Pattern Editor below (or pick a preset like Heart Motif or Jacquard Rose) to re-punch the 3D card chain live and watch the loom weave your exact textile!',
    cameraPos: [4.8, 4.8, 7.2],
    cameraTarget: [-0.2, 1.8, 0.6],
  },
];
