export const CRT_COMPONENTS_INFO = {
  gun: {
    id: 'gun',
    name: 'Electron Gun (Thermionic Cathode + Anode)',
    subtitle: 'High-Speed Electron Beam Launcher',
    badge: 'ELECTRON GUN',
    cameraPos: [-1.8, 2.2, 4.4],
    cameraTarget: [-1.6, 1.3, 0.0],
    summary:
      'Just like a Light Bulb or Vacuum Tube, a hot cathode boils off negative electrons inside an airless glass funnel—then high-voltage focusing anodes shoot them forward as a tight beam.',
    physics:
      'Because electrons are nearly weightless, this beam can bend and sweep millions of times per second—far faster than any mechanical pen or ink needle!',
    details: [
      'Both ENIAC’s Cycling Unit and BINAC’s Console relied on CRTs to watch microsecond pulses.',
    ],
  },
  deflection: {
    id: 'deflection',
    name: 'Electrostatic Deflection Plates (X & Y)',
    subtitle: 'Steering Electrons with Voltage',
    badge: 'BEAM STEERING',
    cameraPos: [0.0, 2.3, 4.2],
    cameraTarget: [-0.2, 1.3, 0.0],
    summary:
      'Two pairs of flat metal plates inside the neck: Horizontal (X) plates sweep the beam left-to-right like a typewriter; Vertical (Y) plates bend the beam up (`1`) or down (`0`) according to the input signal.',
    physics:
      'Positive voltage on the upper Y-plate pulls the negative electron beam upward; negative voltage pushes it down. Try "Manual Beam" mode below to steer the beam yourself!',
    details: [
      'Soon after BINAC, engineers even used CRTs as memory ("Williams Tube RAM", 1947) by reading electrostatic dots left on the glass!',
    ],
  },
  phosphor: {
    id: 'phosphor',
    name: 'Phosphor-Coated Glass Screen',
    subtitle: 'Turning Electrons into Glowing Green Traces',
    badge: 'PHOSPHOR FACE',
    cameraPos: [2.6, 2.2, 4.2],
    cameraTarget: [1.8, 1.3, 0.0],
    summary:
      'The wide glass front face is coated inside with zinc-sulfide phosphor powder that glows bright green for a fraction of a second wherever fast electrons strike it.',
    physics:
      'Because the phosphor fades slowly ("persistence"), sweeping the beam thousands of times per second paints a crisp, steady waveform on the screen—letting ENIAC & BINAC engineers literally SEE binary 1s and 0s!',
    details: [
      'This exact CRT invention became televisions, radar screens, and early computer monitors.',
    ],
  },
};
