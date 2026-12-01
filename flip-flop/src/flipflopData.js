export const FLIPFLOP_COMPONENTS_INFO = {
  tubes: {
    id: 'tubes',
    name: 'Cross-Coupled Triode Pair (V1 & V2)',
    subtitle: 'Bistable Latch (Eccles & Jordan, 1918)',
    badge: 'BISTABLE PAIR',
    cameraPos: [0.0, 2.5, 5.2],
    cameraTarget: [0.0, 1.35, 0.0],
    summary:
      'Two Triode Vacuum Tubes wired symmetrically face-to-face and fed continuously by a +150V DC power rail through two Plate Load Resistors.',
    physics:
      'When powered, a conducting tube pulls current through its top resistor—dropping its own Plate voltage LOW! That LOW voltage feeds Tube B’s Grid and forces Tube B OFF. So Tube B’s resistor pulls Tube B’s Plate HIGH, holding Tube A ON even after the SET input pulse ends!',
    details: [
      'A Flip-Flop IS volatile: cutting the +150V supply wipes the stored bit! Only the SET/RESET input pulse can stop.',
      'Click "⚡ +150V Power: ON" in the top bar to cut power and watch the stored bit vanish!',
    ],
  },
  crossover: {
    id: 'crossover',
    name: 'Cross-Coupling Resistor-Capacitor Bridge',
    subtitle: 'Mutual Inhibition Feedback Wires',
    badge: 'FEEDBACK',
    cameraPos: [0.0, 2.2, 4.2],
    cameraTarget: [0.0, 1.25, 0.0],
    summary:
      'The glowing X-shaped crossover wires linking each tube’s Anode Plate diagonally down to the opposite tube’s Control Grid.',
    physics:
      'Without this X-bridge, the two tubes are independent switches. With the X-bridge, one tube being ON actively starves the other—creating two rock-solid stable states ("Flip" and "Flop").',
    details: [
      'A short pulse on SET pushes Tube A ON; a pulse on RESET pushes Tube B ON; a TOGGLE clock pulse flips whichever state is currently active!',
    ],
  },
  ring: {
    id: 'ring',
    name: 'ENIAC Decade Ring Counter (Base-10)',
    subtitle: '10 Flip-Flops Chained in a Loop (Digits 0–9)',
    badge: 'ENIAC USAGE',
    cameraPos: [0.2, 3.1, 6.0],
    cameraTarget: [0.0, 1.25, 0.0],
    summary:
      'ENIAC didn’t use binary (`0/1`)—it stored decimal digits (`0–9`) by chaining 10 Flip-Flops into a closed ring inside each Accumulator column.',
    physics:
      'Only ONE of the 10 Flip-Flops in a ring is ON at any moment. Each incoming addition pulse turns the active Flip-Flop OFF and flips the NEXT one ON (`3 → 4`). Stepping past `9 → 0` emits a Carry pulse to the tens column!',
    details: [
      'Switch to "Ring Mode (ENIAC)" below and click "+1 Clock Pulse" to watch the glowing active Flip-Flop step around the ring!',
    ],
  },
};

export const FLIPFLOP_TOUR_STEPS = [
  {
    id: 'why_ff',
    title: '1. Why Computers Needed a "Flip-Flop"',
    componentId: 'tubes',
    mode: 'latch',
    stateBit: 1,
    caption:
      'A single Vacuum Tube forgets its input the instant the input wire goes back to 0V. By cross-coupling TWO tubes in an X-shape (Eccles & Jordan, 1918), the circuit remembers 1 bit (`1` or `0`) after the pulse vanishes!',
    cameraPos: [0.0, 2.5, 5.2],
    cameraTarget: [0.0, 1.35, 0.0],
  },
  {
    id: 'x_bridge',
    title: '2. Mutual Inhibition: Only One Tube Wins',
    componentId: 'crossover',
    mode: 'latch',
    stateBit: 0,
    caption:
      'Watch the glowing X-wires! When you click RESET (0), Tube B conducts and pulls its Plate low—pushing Tube A’s Grid negative so Tube A stays locked OFF. Click SET (1) or TOGGLE to flip the tug-of-war!',
    cameraPos: [0.0, 2.1, 4.1],
    cameraTarget: [0.0, 1.2, 0.0],
  },
  {
    id: 'eniac_ring',
    title: '3. How ENIAC Counted 0–9 with Flip-Flops',
    componentId: 'ring',
    mode: 'ring',
    stateBit: 1,
    caption:
      'Now we’re in Ring Mode! ENIAC wired 10 Flip-Flops in a circle per digit (shown here as 10 neon stages around the ring). Each incoming pulse advances the single lit Flip-Flop by +1—creating Base-10 electronic memory & addition!',
    cameraPos: [0.0, 3.0, 5.8],
    cameraTarget: [0.0, 1.3, 0.0],
  },
];
