export const DELAY_COMPONENTS_INFO = {
  quartz: {
    id: 'quartz',
    name: 'Quartz Piezoelectric Transducers',
    subtitle: 'Electricity ↔ Mechanical Sound Converters',
    badge: 'TRANSDUCER',
    cameraPos: [-2.2, 2.3, 4.4],
    cameraTarget: [-2.1, 1.4, 0.0],
    summary:
      'Slices of natural quartz crystal mounted at both ends of the mercury tube. Quartz is piezoelectric: applying voltage makes it physically flex, and squeezing it generates voltage!',
    physics:
      'The left crystal turns a 4-MHz electrical `1` pulse into an ultrasonic tap (sound wave). The right crystal catches that tap and squeezes out an electrical pulse again.',
    details: [
      'Originated in WWI sonar and WWII radar timing circuits before Eckert adapted it for computer memory!',
    ],
  },
  mercuryTube: {
    id: 'mercuryTube',
    name: 'Liquid Mercury Acoustic Column',
    subtitle: 'Why Mercury? Slow Sound = Compact Time Storage',
    badge: 'DELAY MEDIUM',
    cameraPos: [0.0, 2.5, 5.4],
    cameraTarget: [0.0, 1.4, 0.0],
    summary:
      'A precision-bored steel tube filled with heavy liquid mercury—storing binary bits mid-flight as traveling pressure waves.',
    physics:
      'Why not store pulses in copper wire? Electricity races at ~200,000,000 m/s (requiring 200 km of wire per millisecond!). Sound in liquid mercury crawls 140,000× slower (~1,450 m/s), packing 32+ bits into a single 1-meter tube—AND mercury’s density matches quartz crystal cleanly so waves don’t bounce off the boundary!',
    details: [
      'A bit is only "stored" while it is physically traveling down the tube—memory in motion!',
      'Click "Inject Bit 1" below and watch a wave pulse slowly travel from left to right.',
    ],
  },
  amplifier: {
    id: 'amplifier',
    name: 'Regeneration Amplifier & Feedback Loop',
    subtitle: 'Reshaping Smeared Waves & Looping Forever',
    badge: 'RECIRCULATION',
    cameraPos: [0.0, 1.6, 4.6],
    cameraTarget: [0.0, 0.6, 0.0],
    summary:
      'A vacuum-tube amplifier and clock-gating circuit connecting the right crystal’s output wire back to the left crystal’s input.',
    physics:
      'As sound waves travel through mercury, they get weaker and smeared out. The amplifier cleans every arriving wave back into a crisp `1` or `0` square pulse and re-launches it into the tube—keeping data alive indefinitely!',
    details: [
      'Try turning "Feedback Loop" OFF below: watch your stored bits disappear the instant they reach the right crystal!',
    ],
  },
};

export const DELAY_TOUR_STEPS = [
  {
    id: 'radar_origin',
    title: '1. From WWII Radar Delay Lines (1943)',
    componentId: 'mercuryTube',
    loopOn: true,
    caption:
      'In 1943, J. Presper Eckert built mercury tubes to delay WWII radar pulses so operators could cancel out stationary ground echoes. He realized: "If we loop the output back to the input, those delayed pulses become COMPUTER MEMORY!"',
    cameraPos: [0.0, 2.5, 5.6],
    cameraTarget: [0.0, 1.35, 0.0],
  },
  {
    id: 'piezo',
    title: '2. Electricity → Sound → Electricity',
    componentId: 'quartz',
    loopOn: true,
    caption:
      'Why use sound at all? Electricity moves too fast to delay in a small box! Quartz crystals squeeze and vibrate when shocked—launching slow ultrasonic pressure waves (~1,450 m/s) through the liquid mercury.',
    cameraPos: [-2.0, 2.2, 4.2],
    cameraTarget: [-1.8, 1.4, 0.0],
  },
  {
    id: 'no_loop',
    title: '3. Without Feedback, Memory Vanishes!',
    componentId: 'amplifier',
    loopOn: false,
    caption:
      'We just switched Feedback Loop OFF! Watch the existing wave pulses hit the right quartz crystal and vanish forever. Memory only survives because a vacuum-tube amplifier catches and re-launches every bit!',
    cameraPos: [0.4, 2.0, 4.8],
    cameraTarget: [0.0, 1.0, 0.0],
  },
  {
    id: 'recirculate',
    title: '4. Recirculating Loop = BINAC’s Stored RAM',
    componentId: 'amplifier',
    loopOn: true,
    caption:
      'Feedback Loop ON again! Click "Inject Byte" below to load an 8-bit binary pattern (`10110100`) and watch BINAC keep all 8 bits alive forever as circling waves of sound!',
    cameraPos: [0.0, 2.5, 5.6],
    cameraTarget: [0.0, 1.35, 0.0],
  },
];
