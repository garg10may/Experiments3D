export const MAG_COMPONENTS_INFO = {
  coil: {
    id: 'coil',
    name: 'Helical Copper Coil & Iron Core',
    subtitle: 'Oersted (1820) & Sturgeon (1825) Discovery',
    badge: 'MAGNET COIL',
    cameraPos: [-0.8, 2.3, 4.4],
    cameraTarget: [-0.5, 1.1, 0.0],
    summary:
      'Hans Christian Oersted discovered in 1820 that electric current in a wire deflects a compass needle. William Sturgeon (1825) wrapped that wire around soft iron—multiplying the magnetic force by 100×!',
    physics:
      'Every turn of current adds its tiny circular magnetic field together down the center of the coil. When current stops, soft iron loses its magnetism instantly—making an on/off magnet you can control with a switch!',
    details: [
      'Reversing battery polarity flips North and South poles—which is how BINAC wrote 1s and 0s onto magnetic tape!',
    ],
  },
  domains: {
    id: 'domains',
    name: 'Magnetic Domains & Flux Loops',
    subtitle: 'Why Soft Iron Amplifies the Coil',
    badge: 'DOMAINS',
    cameraPos: [0.0, 2.6, 4.2],
    cameraTarget: [-0.4, 1.1, 0.0],
    summary:
      'Microscopic compass-like regions inside iron. With power OFF, they point in random directions and cancel out.',
    physics:
      'Turn power ON below and watch all the domain needles snap into parallel alignment along the coil axis—turning an ordinary bar of iron into a strong magnet!',
    details: [
      'Used inside every 1890 Census Counter Dial, Sorting Box latch, Relay, and IBM Card Punch.',
    ],
  },
  plunger: {
    id: 'plunger',
    name: 'Solenoid Plunger & Return Spring',
    subtitle: 'Turning Electricity into Linear Mechanical Force',
    badge: 'ACTUATOR',
    cameraPos: [1.8, 2.2, 4.4],
    cameraTarget: [1.0, 1.1, 0.0],
    summary:
      'A movable iron rod held partway outside the coil by a return spring. When the coil turns on, the magnetic field sucks the iron rod straight into the core!',
    physics:
      'That linear "punch" drove steel dies through IBM punch cards, ticked clock-dial ratchets in the 1890 Census machine, and popped sorting-box trapdoors open.',
    details: [
      'Put a hinged contact switch on this exact electromagnet and you get the Electromechanical Relay!',
    ],
  },
};
