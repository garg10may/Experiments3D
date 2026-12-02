# Experiments3D — Connected 3D History of Computing Machines

An interactive Three.js museum tracing how physical holes, electromagnetic relays, vacuum tubes, acoustic sound waves, and solid-state silicon evolved from mechanical looms into modern computers.

Only major conceptual/physical paradigm shifts are split into separate 3D exhibits.

## Connected Timeline & Exhibits

0. **1642–1820 — Mechanical Calculator** (`/mechanical-calculator/`)  
   Blaise Pascal’s 1642 gravity Carry Pawl (`sautoir`) and Gottfried Leibniz’s 1673 9-tooth Stepped Drum (`Staffelwalze`), with interactive digit pinion, hand crank, and ripple-carry `0999 + 1 → 1000` test.
1. **1804 — Jacquard Loom** (`/jacquard/`)  
   Laced pasteboard card chain, 4-sided perforated prism, 16 spring-loaded sensing needles, vertical hooks & Griffe knife frame, shuttle, and live 3D woven cloth.
2. **1890 — U.S. Census Hollerith Tabulator** (`/census/`)  
   Dollar-bill-sized demographic cards, 18 spring-loaded brass pins dipping into liquid mercury cups, wet-cell battery & bell, 12 analog counter dials, and electromagnetic sorting box.
3. **1928–1960s — IBM 80-Column Punch Card Reader** (`/punch-card/`)  
   Dual-mode 3D reader comparing phosphor-bronze wire brushes + brass contact roller against collimated light beams + photodiodes, plus timing wheel & 12-row decoder.
4. **1945 — ENIAC** (`/eniac/`)  
   100 kHz Cycling Unit oscilloscope, base-10 vacuum-tube decade ring-counter accumulators, portable Function Table switches, plugboard patch cables, and IBM punch-card I/O.
5. **1949 — BINAC** (`/binac/`)  
   First U.S. stored-program binary computer with liquid mercury acoustic delay-line RAM, twin lockstep binary CPUs with fault comparator, 4-MHz CRT console, magnetic tape I/O, and nested links to foundational 3D labs.
6. **1951 — UNIVAC I** (`/univac/`)  
   First commercial alphanumeric computer: 5,400 vacuum tubes, 1,000-word mercury delay-line tank, UNISERVO metallic tape drives with vacuum buffer columns, and Supervisory Electric Typewriter running the 1952 CBS Election, 1950 Census, and GE Payroll.

### Foundational Switching Physics, Memory & Origins (3D Wikipedia Drill-Down)
- **Mercury Delay-Line Memory 3D** (`/mercury-delay-line/`) — WWII radar acoustic delay lines adapted for BINAC RAM: quartz transducers, liquid mercury wave propagation, and regeneration feedback amplifier.
- **Flip-Flop & Decade Ring Counter 3D** (`/flip-flop/`) — Eccles–Jordan cross-coupled triodes storing 1 bit (`SET`/`RESET`/`TOGGLE`) plus ENIAC’s 10-stage Base-10 Decade Ring Counter.
- **CRT Oscilloscope 3D** (`/crt/`) — Electron gun, X/Y deflection plates, and glowing phosphor screen behind ENIAC & BINAC’s waveform monitors.
- **Electromagnet & Solenoid 3D** (`/electromagnet/`) — Aligning magnetic domains in soft iron to create linear force for Census dials, card punches, and Relays.
- **Incandescent Light Bulb & Edison Effect 3D** (`/light-bulb/`) — 2,500°C filament inside an airless bulb; inserting a metal plate demonstrates the 1883 Edison Effect / 1904 Diode that directly birthed the Triode Vacuum Tube.
- **Electromechanical Relay 3D** (`/relay/`) — Copper electromagnet coil pulling an iron armature across NO/NC contacts (why mechanical mass capped speed at ~50 Hz).
- **Triode Vacuum Tube 3D** (`/vacuum-tube/`) — 800°C heated cathode boiling electrons into a vacuum bulb, gated at 4 MHz by a wire Control Grid.
- **MOSFET Transistor 3D** (`/transistor/`) — Post-BINAC solid-state leap: electric field on an insulated Gate opens an electron channel inside doped silicon.

## Running Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```
