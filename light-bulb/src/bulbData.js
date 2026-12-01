export const BULB_COMPONENTS_INFO = {
  filament: {
    id: 'filament',
    name: 'Coiled Tungsten / Carbon Filament',
    subtitle: 'Incandescent Light & Thermionic Emitter (~2,500 °C)',
    badge: 'FILAMENT',
    cameraPos: [0.4, 2.0, 4.2],
    cameraTarget: [0.0, 1.45, 0.0],
    summary:
      'A thin, coiled wire with electrical resistance. When current passes through it, electrical energy heats the wire white-hot (~2,500 °C) until it radiates bright visible light.',
    physics:
      'The accidental computing discovery: heating a metal filament so hot doesn’t just emit photons (light)—it also boils free electrons off the wire into the vacuum! That unexpected electron leak became the foundation of all vacuum-tube electronics.',
    details: [
      'Thomas Edison patented his practical incandescent bulb in 1879 using a carbonized filament.',
      'In 1883, Edison noticed black soot and mysterious current jumping inside bulbs—the "Edison Effect"!',
    ],
  },
  glassVacuum: {
    id: 'glassVacuum',
    name: 'Evacuated Glass Bulb',
    subtitle: 'Air-Free Chamber Preventing Burnout',
    badge: 'VACUUM',
    cameraPos: [1.8, 2.5, 5.0],
    cameraTarget: [0.0, 1.45, 0.0],
    summary:
      'A sealed glass envelope pumped free of oxygen (or filled with inert argon/nitrogen in modern bulbs).',
    physics:
      'In normal air, a 2,500 °C filament oxidizes and burns away in less than a second. Removing air lets the filament glow for 1,000+ hours—and accidentally creates the exact airless runway electrons need to fly in a Vacuum Tube!',
    details: [
      'Every Vacuum Tube in ENIAC and BINAC inherited its glass envelope directly from light-bulb manufacturing!',
    ],
  },
  edisonPlate: {
    id: 'edisonPlate',
    name: 'Edison Effect Metal Plate (1883 / Fleming Diode 1904)',
    subtitle: 'One-Way Electron Collector Inside a Light Bulb',
    badge: 'EDISON EFFECT',
    cameraPos: [1.1, 2.6, 4.4],
    cameraTarget: [0.3, 1.75, 0.0],
    summary:
      'In 1883, Thomas Edison sealed a second metal plate inside a light bulb—and discovered current flowed from the hot filament to the plate across empty space, ONLY when the plate was positive!',
    physics:
      'John Ambrose Fleming (1904) realized this light-bulb-with-a-plate worked as a one-way electronic valve (a Diode). Two years later (1906), Lee de Forest added a wire Control Grid between filament and plate—creating the Triode Vacuum Tube!',
    details: [
      'Toggle "Edison Plate (1883)" below to insert the plate inside the bulb and watch electrons jump the vacuum!',
    ],
  },
  screwBase: {
    id: 'screwBase',
    name: 'Brass Screw Base & Lead-In Wires',
    subtitle: 'Mechanical Mount & Dual Electrical Contacts',
    badge: 'SOCKET BASE',
    cameraPos: [0.8, 1.1, 4.2],
    cameraTarget: [0.0, 0.45, 0.0],
    summary:
      'Threaded brass shell and bottom center solder tip separated by dark glass insulation, bringing current into and out of the filament.',
    physics:
      'Glass-to-metal seals keep air out while passing copper/dumet wires through the glass stem without cracking as the bulb heats and cools.',
    details: [
      'Edison’s screw-base geometry evolved into multi-pin tube sockets on ENIAC and BINAC.',
    ],
  },
};

export const BULB_TOUR_STEPS = [
  {
    id: 'incandescence',
    title: '1. 1879: Heat Makes Light (In a Vacuum)',
    componentId: 'filament',
    powerOn: true,
    edisonPlate: false,
    explode: 0,
    caption:
      'An incandescent bulb passes electric current through a thin filament inside an airless glass bulb. Without oxygen to burn it up, the wire glows white-hot—giving us electric light!',
    cameraPos: [1.0, 2.3, 4.8],
    cameraTarget: [0.0, 1.4, 0.0],
  },
  {
    id: 'edison_effect',
    title: '2. 1883: The Mysterious "Edison Effect"',
    componentId: 'edisonPlate',
    powerOn: true,
    edisonPlate: true,
    explode: 0,
    caption:
      'Edison sealed a spare metal plate inside the bulb to study filament wear—and was stunned! Electrons boiled off the hot filament and jumped across the empty vacuum to the positive plate, even though nothing touched!',
    cameraPos: [1.1, 2.5, 4.3],
    cameraTarget: [0.2, 1.65, 0.0],
  },
  {
    id: 'diode_to_triode',
    title: '3. One Wire Away from the Vacuum Tube!',
    componentId: 'edisonPlate',
    powerOn: true,
    edisonPlate: true,
    explode: 0.45,
    caption:
      'In 1904 Fleming turned this into the Diode valve. In 1906 Lee de Forest slipped ONE wire mesh (Control Grid) between the filament and this plate—inventing the Triode Vacuum Tube that made ENIAC & BINAC possible!',
    cameraPos: [1.5, 2.7, 5.2],
    cameraTarget: [0.1, 1.5, 0.0],
  },
];
