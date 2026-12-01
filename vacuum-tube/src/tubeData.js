export const TUBE_COMPONENTS_INFO = {
  cathode: {
    id: 'cathode',
    name: 'Heater Filament & Cathode',
    subtitle: 'Thermionic Electron Emitter (~800 °C)',
    badge: 'EMITTER',
    cameraPos: [0.4, 1.8, 4.4],
    cameraTarget: [0.0, 0.9, 0.0],
    summary:
      'A glowing tungsten heater warms the metal Cathode sleeve until electrons literally "boil off" its surface into the vacuum—a process called thermionic emission.',
    physics:
      'Turn OFF the Heater below and all electron flow stops—even if the Plate is positively charged! This hot filament is why ENIAC and BINAC glowed orange, consumed huge power, and needed tube replacements when filaments burned out.',
    details: [
      'A single BINAC CPU used ~700 of these tubes; ENIAC used 17,468!',
    ],
  },
  grid: {
    id: 'grid',
    name: 'Wire Control Grid (Lee de Forest, 1906)',
    subtitle: 'Electrostatic Electron Valve (Gate)',
    badge: 'CONTROL GRID',
    cameraPos: [0.6, 2.2, 4.0],
    cameraTarget: [0.0, 1.5, 0.0],
    summary:
      'A fine spiral of wire placed directly in the path between the Cathode and the top Anode Plate.',
    physics:
      'Because electrons have a NEGATIVE charge: applying a NEGATIVE voltage (-10V) to the Grid repels electrons back down—blocking current (OFF / 0). Raising the Grid toward 0V or +5V lets electrons stream straight through to the Plate (ON / 1)—with ZERO moving parts!',
    details: [
      'British engineers called vacuum tubes "Valves" because the grid acts like a faucet valve for electrons.',
      'No mechanical inertia means switching speeds jumped from 50 Hz (relays) to 4,000,000 Hz (BINAC)!',
    ],
  },
  plate: {
    id: 'plate',
    name: 'Anode (Plate) & Load Circuit',
    subtitle: 'Positive Collector & Output Terminal',
    badge: 'OUTPUT PLATE',
    cameraPos: [1.6, 2.7, 4.2],
    cameraTarget: [0.5, 1.9, 0.0],
    summary:
      'A metal collector plate held at high positive voltage (+150V) inside the top of the glass bulb.',
    physics:
      'Any electrons that pass through the Control Grid slam into the positive Anode Plate, producing an output current that drives the next logic stage (or lights a neon bit indicator in ENIAC / BINAC).',
    details: [
      'Wiring two triodes cross-coupled creates a Flip-Flop—storing 1 bit of memory (`0` or `1`)!',
    ],
  },
  envelope: {
    id: 'envelope',
    name: 'Evacuated Glass Bulb & Pin Base',
    subtitle: 'Air-Free Vacuum Chamber',
    badge: 'VACUUM SEAL',
    cameraPos: [2.2, 2.6, 5.2],
    cameraTarget: [0.0, 1.5, 0.0],
    summary:
      'Air is pumped out before sealing the glass envelope so electrons fly unimpeded from Cathode to Plate without colliding with oxygen or nitrogen molecules.',
    physics:
      'Without a vacuum, the glowing hot filament would instantly burn up in air (just like a broken light bulb), and electrons would scatter instead of forming a crisp beam.',
    details: [
      'Replaced in the 1950s by tiny solid-state Transistors that needed no glass bulb, no vacuum, and no heater!',
    ],
  },
};

export const TUBE_TOUR_STEPS = [
  {
    id: 'thermionic',
    title: '1. Boiling Electrons Off Metal',
    componentId: 'cathode',
    heater: true,
    gridV: 0,
    explode: 0,
    caption:
      'Inside the airless glass bulb, a glowing heater warms the Cathode until electrons boil off into the vacuum. These free negative electrons are pulled upward toward the positive Anode Plate.',
    cameraPos: [0.5, 2.1, 4.8],
    cameraTarget: [0.0, 1.25, 0.0],
  },
  {
    id: 'cutoff',
    title: '2. Negative Grid Blocks Current (OFF / 0)',
    componentId: 'grid',
    heater: true,
    gridV: -10,
    explode: 0,
    caption:
      'Set Control Grid to -10V (Negative): like charges repel! The negatively charged wire grid pushes the negative electrons back down—shutting off Plate current cleanly without any moving switch.',
    cameraPos: [0.5, 2.2, 4.0],
    cameraTarget: [0.0, 1.5, 0.0],
  },
  {
    id: 'conduct',
    title: '3. Open the Valve at 4,000,000 Hz (ON / 1)',
    componentId: 'plate',
    heater: true,
    gridV: 4,
    explode: 0,
    caption:
      'Raise Grid voltage to +4V: electrons rush right through the wire mesh into the Anode Plate! Because electrons weigh almost nothing, this switch toggles millions of times per second—powering ENIAC & BINAC.',
    cameraPos: [1.4, 2.4, 4.6],
    cameraTarget: [0.4, 1.6, 0.0],
  },
  {
    id: 'limits',
    title: '4. The Flaw That Led to Transistors',
    componentId: 'envelope',
    heater: false,
    gridV: 4,
    explode: 0.45,
    caption:
      'Try turning off the Heater: without heat, electrons stop emitting! Vacuum tubes were fragile, power-hungry, and burned out frequently—motivating Bell Labs’ 1947 invention of the solid-state Transistor.',
    cameraPos: [1.8, 2.7, 5.4],
    cameraTarget: [0.0, 1.5, 0.0],
  },
];
