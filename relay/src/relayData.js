/**
 * Educational Data & Guided Tour for the 3D Electromechanical Relay
 */

export const RELAY_COMPONENTS_INFO = {
  coil: {
    id: 'coil',
    name: 'Electromagnet Coil & Iron Core',
    subtitle: 'Low-Power Magnetic Actuator',
    badge: 'CONTROL INPUT',
    cameraPos: [-1.8, 2.5, 4.2],
    cameraTarget: [-0.9, 0.9, 0.0],
    summary:
      'Hundreds of turns of insulated copper wire wound around a soft iron core. Sending a small electrical current through this coil turns the iron core into a temporary magnet.',
    physics:
      'Notice that the Control Coil does NOT electrically touch the Output contacts! Magnetism bridges the gap—meaning a tiny 5V logic signal can safely switch a heavy 120V motor or another relay.',
    details: [
      'Invented by Joseph Henry (1835) to boost fading telegraph signals across long wires.',
      'Computers like Harvard Mark I (1944) & Zuse Z3 (1941) used thousands of these relays.',
    ],
  },
  armature: {
    id: 'armature',
    name: 'Hinged Armature & Return Spring',
    subtitle: 'Moving Mechanical Lever',
    badge: 'MOVING MASS',
    cameraPos: [0.6, 2.7, 4.0],
    cameraTarget: [0.3, 1.35, 0.0],
    summary:
      'A pivoted iron lever held slightly above the electromagnet by a coiled steel return spring.',
    physics:
      'When the coil energizes, magnetic pull overcomes the return spring and snaps the armature downward (~5–20 milliseconds). Because real metal has physical inertia, relays can only switch ~20–50 times per second—creating the loud "clack-clack" of early relay computers!',
    details: [
      'Why ENIAC replaced relays with vacuum tubes: tubes have no moving metal parts and switch 100,000× faster!',
    ],
  },
  contacts: {
    id: 'contacts',
    name: 'NO / NC Contact Terminals',
    subtitle: 'Common (COM), Normally-Closed (NC), Normally-Open (NO)',
    badge: 'OUTPUT SWITCH',
    cameraPos: [2.2, 2.2, 3.8],
    cameraTarget: [1.35, 1.1, 0.0],
    summary:
      'Brass contact points that open or close the Load circuit depending on whether the armature is resting (up) or pulled down (energized).',
    physics:
      'Wiring a bulb to NO (Normally-Open) creates a Buffer (1→1). Wiring it to NC (Normally-Closed) creates a NOT Gate / Inverter (0→1, 1→0)! Connecting two relays in series creates an AND Gate.',
    details: [
      'Sparking and mechanical wear on these contacts were major failure points in 1940s relay machines.',
    ],
  },
  loadLamp: {
    id: 'loadLamp',
    name: 'Switched Load Circuit & Lamp',
    subtitle: 'Isolated High-Power Output',
    badge: 'LOAD CIRCUIT',
    cameraPos: [3.2, 2.5, 4.4],
    cameraTarget: [2.3, 1.1, 0.1],
    summary:
      'Represents the downstream circuit controlled by the relay—whether a light bulb, a telegraph sounder, a card-punch solenoid, or the next logic gate in a computer.',
    physics:
      'Toggle between NO (Buffer: Input=1 → ON) and NC (NOT Gate: Input=0 → ON) below to see how one relay builds Boolean logic!',
    details: [
      'BINAC & ENIAC still used relays in their slow punch-card interfaces, while using vacuum tubes inside the CPU.',
    ],
  },
};

export const RELAY_TOUR_STEPS = [
  {
    id: 'what_is_relay',
    title: '1. Why Is It Called a "Relay"?',
    componentId: 'coil',
    energized: false,
    mode: 'NO',
    explode: 0,
    xray: false,
    caption:
      'Just like a relay race passing a baton, an 1835 telegraph relay took a weak signal arriving over miles of wire and used magnetism to flip on a fresh battery—relaying a strong new signal onward! That same electrically controlled switch later built early computers.',
    cameraPos: [0.4, 3.1, 5.6],
    cameraTarget: [0.3, 1.0, 0.0],
  },
  {
    id: 'energize',
    title: '2. Electromagnet Pulls the Armature',
    componentId: 'armature',
    energized: true,
    mode: 'NO',
    explode: 0,
    xray: true,
    caption:
      'When Control Input = 1, current flows through the copper coil, creating a magnetic field that pulls the hinged iron armature downward against its spring!',
    cameraPos: [0.3, 2.5, 4.1],
    cameraTarget: [0.1, 1.15, 0.0],
  },
  {
    id: 'logic_not',
    title: '3. Building Logic Gates (NO vs. NC)',
    componentId: 'contacts',
    energized: false,
    mode: 'NC',
    explode: 0,
    xray: false,
    caption:
      'Connect the output to the upper NC (Normally-Closed) contact and the relay becomes a NOT Inverter: when Input = 0, the lamp is ON; energizing the coil breaks the contact and turns it OFF!',
    cameraPos: [2.4, 2.3, 4.2],
    cameraTarget: [1.4, 1.1, 0.0],
  },
  {
    id: 'speed_limit',
    title: '4. Why Computers Outgrew Relays',
    componentId: 'armature',
    energized: true,
    mode: 'NO',
    explode: 0.45,
    xray: true,
    caption:
      'Relays are reliable and simple, but moving a solid metal lever takes ~10 milliseconds (~50 Hz). To jump from 50 operations/sec to 5,000+ (ENIAC) and 4,000,000 Hz (BINAC), engineers needed a switch with ZERO moving parts: the Vacuum Tube!',
    cameraPos: [0.6, 3.2, 5.4],
    cameraTarget: [0.3, 1.2, 0.0],
  },
];
