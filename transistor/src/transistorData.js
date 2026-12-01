export const TRANSISTOR_COMPONENTS_INFO = {
  substrate: {
    id: 'substrate',
    name: 'P-Type Silicon Substrate',
    subtitle: 'Solid-State Semiconductor Crystal Body',
    badge: 'CRYSTAL BASE',
    cameraPos: [0.0, 2.4, 5.2],
    cameraTarget: [0.0, 0.7, 0.0],
    summary:
      'Pure silicon doped with trace boron atoms (creating electron "holes"). At 0V on the Gate, this P-type region separates the Source and Drain so no current can flow.',
    physics:
      'Unlike a vacuum tube that boils electrons into empty space, a transistor moves charges strictly inside a solid crystal—no glass, no airless vacuum, and no glowing filament!',
    details: [
      'Bell Labs invented the first transistor in 1947; MOSFETs (1959) became the building block of all modern chips.',
    ],
  },
  sourceDrain: {
    id: 'sourceDrain',
    name: 'N-Type Source & Drain Terminals',
    subtitle: 'Electron-Rich Silicon Wells & Contacts',
    badge: 'SOURCE / DRAIN',
    cameraPos: [-1.4, 2.5, 4.8],
    cameraTarget: [0.0, 1.0, 0.0],
    summary:
      'Two regions of silicon doped with phosphorus (providing abundant free electrons). Source supplies electrons; Drain collects them when the channel opens.',
    physics:
      'Think of Source as the Vacuum Tube’s Cathode and Drain as the Anode Plate—but shrunk into solid silicon and requiring almost zero warm-up power.',
    details: [
      'A single modern CPU packs tens of billions of these Source-Gate-Drain switches on one fingernail-sized chip!',
    ],
  },
  gate: {
    id: 'gate',
    name: 'Insulated Gate Electrode & Channel',
    subtitle: 'Electric-Field Switch (Zero Contact)',
    badge: 'GATE SWITCH',
    cameraPos: [0.6, 2.6, 4.3],
    cameraTarget: [0.0, 1.2, 0.0],
    summary:
      'A conductive metal/polysilicon plate separated from the silicon by a paper-thin glass-like Silicon Dioxide insulator.',
    physics:
      'Applying +5V to the Gate creates an electric field through the oxide that attracts electrons upward into the P-type gap, forming a glowing conductive bridge ("Inversion Channel") from Source to Drain!',
    details: [
      'Because the oxide insulates the Gate, almost zero steady current enters the Gate—allowing billions of switches without melting.',
    ],
  },
};

export const TRANSISTOR_TOUR_STEPS = [
  {
    id: 'post_binac',
    title: '1. Why Replace BINAC’s Vacuum Tubes?',
    componentId: 'substrate',
    gateV: 0,
    explode: 0,
    caption:
      'BINAC proved binary stored-program computing worked, but its 1,400 glass vacuum tubes still ran hot, drew kilowatts, and burned out. The Transistor replaced glass bulbs with solid silicon crystal!',
    cameraPos: [0.6, 2.8, 5.6],
    cameraTarget: [0.0, 0.9, 0.0],
  },
  {
    id: 'off_state',
    title: '2. Gate = 0V (Switch OFF / Barrier)',
    componentId: 'sourceDrain',
    gateV: 0,
    explode: 0,
    caption:
      'With 0V on the center Gate, electrons stay trapped in the left N-Type Source. The P-Type crystal middle blocks current cleanly—Output = 0.',
    cameraPos: [0.0, 2.5, 4.8],
    cameraTarget: [0.0, 1.0, 0.0],
  },
  {
    id: 'channel_on',
    title: '3. Gate = +5V (Inversion Channel Opens!)',
    componentId: 'gate',
    gateV: 5,
    explode: 0,
    caption:
      'Apply +5V to the Gate: its electric field pulls electrons up under the oxide insulator, opening a conductive channel bridge straight from Source to Drain—Output = 1!',
    cameraPos: [0.4, 2.4, 4.4],
    cameraTarget: [0.0, 1.1, 0.0],
  },
  {
    id: 'scale_leap',
    title: '4. From Rooms to Microchips',
    componentId: 'gate',
    gateV: 5,
    explode: 0.55,
    caption:
      'Because a transistor is just layered microscopic regions on a flat silicon wafer (see the Exploded sandwich!), engineers could soon print millions—then billions—of them onto a single Integrated Circuit!',
    cameraPos: [1.4, 3.0, 5.6],
    cameraTarget: [0.0, 1.1, 0.0],
  },
];
