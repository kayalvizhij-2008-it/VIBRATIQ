/* Static frontend content: pages, cameras, components, energy chain, glossary, judge steps */

export const PAGES = [
  { id: 'command', num: '01', title: 'Command Center', short: 'Overview', group: 'OVERVIEW', icon: 'LayoutDashboard', color: '#EBCFA6' },
  { id: 'twin', num: '02', title: '3D Digital Twin', short: 'Digital Twin', group: 'OVERVIEW', icon: 'Truck', color: '#C9764A' },
  { id: 'simulation', num: '03', title: 'Live Simulation', short: 'Simulation', group: 'OVERVIEW', icon: 'Activity', color: '#E6A374' },
  { id: 'story', num: '·', title: 'Follow the Energy', short: 'Energy Story', group: 'OVERVIEW', icon: 'BookOpen', color: '#CFA98A' },
  { id: 'road', num: '04', title: 'Road Intelligence', short: 'Road', group: 'INTELLIGENCE', icon: 'Radio', color: '#E8A04A' },
  { id: 'risk', num: '07', title: 'Risk Intelligence', short: 'Risk', group: 'INTELLIGENCE', icon: 'LineChart', color: '#E85C64' },
  { id: 'compare', num: '12', title: 'Scenario Comparison', short: 'Compare', group: 'INTELLIGENCE', icon: 'GitCompareArrows', color: '#E6A374' },
  { id: 'energy', num: '05', title: 'Energy Laboratory', short: 'Energy Lab', group: 'ENGINEERING LAB', icon: 'SlidersHorizontal', color: '#EBCFA6' },
  { id: 'quiet', num: '06', title: 'Quiet-Stretch Challenge', short: 'Quiet-Stretch', group: 'ENGINEERING LAB', icon: 'ShieldAlert', color: '#E85C64' },
  { id: 'optimizer', num: '08', title: 'Supercapacitor Optimizer', short: 'Optimizer', group: 'ENGINEERING LAB', icon: 'BatteryCharging', color: '#CFA98A' },
  { id: 'coldstart', num: '09', title: 'Cold Start Lab', short: 'Cold Start', group: 'ENGINEERING LAB', icon: 'Power', color: '#EBCFA6' },
  { id: 'thermal', num: '10', title: 'Thermal Intelligence', short: 'Thermal', group: 'ENGINEERING LAB', icon: 'Thermometer', color: '#E8A04A' },
  { id: 'burst', num: '11', title: 'Load Burst Simulator', short: 'Load Burst', group: 'ENGINEERING LAB', icon: 'Zap', color: '#E8A04A' },
  { id: 'dataset', num: '13', title: 'Dataset Studio', short: 'Dataset', group: 'DATA & VALIDATION', icon: 'Database', color: '#CFA98A' },
  { id: 'audit', num: '14', title: 'Engineering Audit', short: 'Audit', group: 'DATA & VALIDATION', icon: 'FileCheck2', color: '#F6EDE5' },
  { id: 'hil', num: '15', title: 'Hardware Interface', short: 'HIL', group: 'DATA & VALIDATION', icon: 'Usb', color: '#A998A8' },
  { id: 'judge', num: '16', title: 'Judge Presentation', short: 'Judge Mode', group: 'PRESENTATION', icon: 'Presentation', color: '#EBCFA6' },
];

export const PAGE_GROUPS = ['OVERVIEW', 'INTELLIGENCE', 'ENGINEERING LAB', 'DATA & VALIDATION', 'PRESENTATION'];

export const getPage = (id) => PAGES.find((p) => p.id === id) || PAGES[0];

/* ---------------------------- Camera presets --------------------------- */
export const CAMERA_PRESETS = {
  full: { label: 'Full Truck', pos: [7.6, 4.1, 7.8], target: [0, 1.35, 0] },
  front: { label: 'Front', pos: [8.8, 2.2, 0.02], target: [1.6, 1.8, 0] },
  rear: { label: 'Rear', pos: [-8.8, 2.5, 0.02], target: [-1.8, 1.4, 0] },
  side: { label: 'Side', pos: [0.3, 2.3, 10.2], target: [0, 1.4, 0] },
  top: { label: 'Top', pos: [0.02, 11.5, 0.6], target: [0, 1.2, 0] },
  suspension: { label: 'Rear Suspension', pos: [-4.7, 1.55, 3.7], target: [-2.05, 0.82, 0.55] },
  harvester: { label: 'Harvester', pos: [-2.2, 1.95, 2.5], target: [-1.2, 1.32, 0] },
  supercap: { label: 'Supercapacitor', pos: [1.1, 2.05, 2.7], target: [0.05, 1.66, 0] },
  electronics: { label: 'Electronics', pos: [2.25, 1.95, 2.5], target: [0.78, 1.36, 0] },
  energy: { label: 'Energy System', pos: [1.3, 2.7, 4.4], target: [-0.2, 1.45, 0] },
  road: { label: 'Road', pos: [3.8, 0.85, 4.8], target: [-1.0, 0.35, 0] },
};

export const CAMERA_ORDER = ['full', 'front', 'rear', 'side', 'top', 'suspension', 'harvester', 'supercap', 'electronics'];

/* ------------------------- Component hierarchy ------------------------- */
export const COMPONENT_TREE = [
  {
    group: 'VEHICLE STRUCTURE',
    color: '#CFA98A',
    items: [
      {
        id: 'cab', name: 'Cab & Glazing', camera: 'front', group: 'VEHICLE STRUCTURE',
        fn: 'Cab-over commercial cab with windshield, side windows, grille, lighting and mirrors. Sits on the chassis rails.',
        params: ['Kerb mass 7.2 t (modelled)', 'Drag coefficient Cd 0.62', 'Cab mounts: 4-point'],
        flow: 'Inertial source for the whole twin', metric: null,
      },
      {
        id: 'chassis', name: 'Chassis Frame', camera: 'side', group: 'VEHICLE STRUCTURE',
        fn: 'Ladder frame of two steel rails with cross members. Carries the cab, axles and all harvesting equipment.',
        params: ['Rails 6.6 m × 0.22 m', 'Cross members 9', 'Frame height 1.02 m'],
        flow: 'Mechanical support path', metric: null,
      },
      {
        id: 'wheels', name: 'Wheels & Tires', camera: 'side', group: 'VEHICLE STRUCTURE',
        fn: 'Rear dual tires transfer road vibration into the axle and suspension. Rubber tread, machined rims.',
        params: ['Tire radius 0.52 m', '6 tires: 2 front, 4 rear dual', 'Tread blocks: instanced'],
        flow: 'ROAD → WHEEL', metric: { label: 'Road accel RMS', key: 'aRms', unit: 'm/s²', digits: 2 },
      },
    ],
  },
  {
    group: 'SUSPENSION',
    color: '#CFA98A',
    items: [
      {
        id: 'suspension', name: 'Leaf Springs & Dampers', camera: 'suspension', group: 'SUSPENSION',
        fn: 'Leaf spring packs, coil springs and hydraulic dampers store and release vibration as relative displacement.',
        params: ['Spring rate k = {stiffness} N/m', 'Damping c = {damping} N·s/m', 'Damping ratio ζ = {zeta}'],
        flow: 'WHEEL → SUSPENSION → HARVESTER', metric: { label: 'Relative displacement', key: 'dispMm', unit: 'mm', digits: 2 },
      },
    ],
  },
  {
    group: 'ENERGY HARVESTING',
    color: '#C9764A',
    items: [
      {
        id: 'harvester', name: 'Mechanical Harvester', camera: 'harvester', group: 'ENERGY HARVESTING',
        fn: 'Moving mass, spring and transducer convert suspension relative motion into electrical power. P = F × v.',
        params: ['Effective mass 0.6 kg', 'Transducer coupling ×{coupling}', 'Type: electromagnetic + piezo'],
        flow: 'SUSPENSION → HARVESTER', metric: { label: 'Harvested power', key: 'harvest', unit: 'W', digits: 3 },
      },
      {
        id: 'rectifier', name: 'Rectifier', camera: 'harvester', group: 'ENERGY HARVESTING',
        fn: 'Full-wave rectifier and DC link convert the alternating transducer output into usable DC power.',
        params: ['Rectifier efficiency 82%', 'DC-link clamp 5.0 V', 'Schottky bridge (modelled)'],
        flow: 'HARVESTER → RECTIFIER → SUPERCAPACITOR', metric: { label: 'Rectified power', key: 'harvest', unit: 'W', digits: 3, scale: 0.82 },
      },
      {
        id: 'supercap', name: 'Supercapacitor Bank', camera: 'supercap', group: 'ENERGY HARVESTING',
        fn: 'Transparent cylindrical bank stores harvested charge. Its voltage and stored energy feed the 3.3 V rail.',
        params: ['Capacitance C = {capacitance} F', 'ESR = {esr} mΩ', 'Rated voltage 5.0 V'],
        flow: 'RECTIFIER → SUPERCAPACITOR → REGULATOR', metric: { label: 'Stored energy', key: 'energyJ', unit: 'J', digits: 2 },
      },
      {
        id: 'regulator', name: 'Voltage Regulator', camera: 'electronics', group: 'ENERGY HARVESTING',
        fn: 'Buck-boost regulator holds the 3.3 V rail while the bank voltage moves between 3.4 V and 5.0 V.',
        params: ['Output 3.3 V', 'Efficiency 88%', 'Drop-out threshold 3.2 V'],
        flow: 'SUPERCAPACITOR → REGULATOR → 3.3 V', metric: { label: 'Terminal voltage', key: 'vTerm', unit: 'V', digits: 2 },
      },
      {
        id: 'electronics', name: 'Sensor Electronics', camera: 'electronics', group: 'ENERGY HARVESTING',
        fn: 'Vibration sensor node and radio. The chance-constrained scheduler sets its duty cycle.',
        params: ['Rail 3.3 V', 'Full-duty current {loadCurrentMA} mA', 'Scheduler: {scheduler}'],
        flow: 'REGULATOR → 3.3 V SENSOR', metric: { label: 'Sensor duty cycle', key: 'duty', unit: '×', digits: 2 },
      },
      {
        id: 'cabling', name: 'Energy Cabling', camera: 'energy', group: 'ENERGY HARVESTING',
        fn: 'Shielded harness and connectors carrying rectified power to the bank and the 3.3 V rail.',
        params: ['Shielded twisted pair', 'Connector IP67', 'Cable resistance 18 mΩ'],
        flow: 'Every conversion stage', metric: { label: 'Load power', key: 'load', unit: 'W', digits: 3 },
      },
    ],
  },
];

export const COMPONENT_LIST = COMPONENT_TREE.flatMap((g) => g.items.map((c) => ({ ...c, groupColor: g.color })));
export const findComponent = (id) => COMPONENT_LIST.find((c) => c.id === id) || null;

/* ---------------------------- Energy chain ----------------------------- */
export const ENERGY_CHAIN = [
  {
    id: 'road', label: 'ROAD', color: '#E8A04A',
    fn: 'Road surface irregularity excites the tires. Acceleration RMS and dominant frequency define the available input.',
    state: 'Scenario profile + amplitude scale', metric: { label: 'Acceleration RMS', key: 'aRms', unit: 'm/s²', digits: 2 },
  },
  {
    id: 'suspension', label: 'SUSPENSION', color: '#CFA98A',
    fn: 'Springs and dampers create relative displacement between axle and chassis. This motion is the mechanical input.',
    state: 'Relative displacement from suspension model', metric: { label: 'Rel. displacement', key: 'dispMm', unit: 'mm', digits: 2 },
  },
  {
    id: 'harvester', label: 'HARVESTER', color: '#EBCFA6',
    fn: 'Moving mass and transducer convert vibration into alternating electrical power. P = F × v.',
    state: 'Mechanical → electrical conversion, coupling ×{coupling}', metric: { label: 'Harvested power', key: 'harvest', unit: 'W', digits: 3 },
  },
  {
    id: 'rectifier', label: 'RECTIFIER', color: '#EBCFA6',
    fn: 'Full-wave bridge rectifies the alternating output and clamps the DC link at 5.0 V.',
    state: 'Rectifier efficiency 82% (modelled)', metric: { label: 'DC link power', key: 'harvest', unit: 'W', digits: 3, scale: 0.82 },
  },
  {
    id: 'supercap', label: 'SUPERCAPACITOR', color: '#C9764A',
    fn: 'Stores charge as ½CV². Voltage rises while harvesting exceeds load and falls during quiet stretches.',
    state: 'C = {capacitance} F, ESR = {esr} mΩ', metric: { label: 'Stored energy', key: 'energyJ', unit: 'J', digits: 2 },
  },
  {
    id: 'regulator', label: 'REGULATOR', color: '#E6A374',
    fn: 'Holds the 3.3 V rail while the bank stays above the 3.2 V drop-out threshold.',
    state: 'Buck-boost, 88% efficiency', metric: { label: 'Terminal voltage', key: 'vTerm', unit: 'V', digits: 2 },
  },
  {
    id: 'sensor', label: '3.3 V SENSOR', color: '#F6EDE5',
    fn: 'Low-energy vibration sensor node and radio. Duty cycle is scheduled to protect the rail.',
    state: 'Duty set by the {scheduler} scheduler', metric: { label: 'Sensor duty', key: 'duty', unit: '×', digits: 2 },
  },
];

/* ------------------------------ Glossary ------------------------------- */
export const GLOSSARY = {
  esr: {
    term: 'ESR — Equivalent Series Resistance',
    body: 'Internal resistance of the supercapacitor (mΩ). Current through it causes I²R loss and a voltage sag at the terminals.',
  },
  rms: {
    term: 'RMS acceleration',
    body: 'Root-mean-square acceleration (m/s²). It describes the energy content of vibration better than the peak value.',
  },
  supercap: {
    term: 'Supercapacitor',
    body: 'Electrochemical capacitor with high capacitance (farads). Stores energy as E = ½CV² and accepts fast charge pulses.',
  },
  efficiency: {
    term: 'Harvesting efficiency',
    body: 'Share of mechanical vibration power converted into usable DC power. Modelled here for a piezo/electromagnetic transducer.',
  },
  brownout: {
    term: 'Brownout',
    body: 'Condition where the supercapacitor terminal voltage falls below the regulator drop-out (3.2 V). The 3.3 V rail can no longer be held.',
  },
  conformal: {
    term: 'Conformal prediction',
    body: 'A distribution-free method that turns model residuals into calibrated prediction intervals. Here it is illustrative and driven by seeded rollouts.',
  },
  chance: {
    term: 'Chance constraint',
    body: 'A reliability requirement written as a probability: P(brownout) ≤ ε. The scheduler limits sensor duty so that risk stays below ε.',
  },
  hysteresis: {
    term: 'Hysteresis policy',
    body: 'A simple rule-based scheduler with fixed duty steps (for example 100% / 55% / 25%) triggered by voltage thresholds.',
  },
  duty: {
    term: 'Duty cycle',
    body: 'Fraction of time the sensor node is active. Lower duty means lower average load and longer survival.',
  },
  regime: {
    term: 'Road regime',
    body: 'Discrete road class (stopped, idle, city, highway, rough). Inferred here with a hidden-Markov-style classifier over vibration features.',
  },
  modelled: {
    term: 'Tier 2 modelled twin',
    body: 'A simulation built from engineering relationships and seeded random inputs. It is not a physical measurement or a validated field result.',
  },
  disp: {
    term: 'Relative displacement',
    body: 'Motion between the axle and chassis. Shown in 3D with an illustrative motion multiplier; it is exaggerated for visibility.',
  },
  pareto: {
    term: 'Pareto frontier',
    body: 'Set of candidate designs where no other design is both cheaper and more reliable. Used to trade supercapacitor cost against survival.',
  },
  leakage: {
    term: 'Leakage',
    body: 'Self-discharge current that grows with temperature. It slowly removes stored energy even when no load is connected.',
  },
};

/* ---------------------------- Judge steps ------------------------------ */
export const JUDGE_STEPS = [
  {
    step: 1, id: 'overview', kicker: '01 · SYSTEM OVERVIEW', title: 'A Chance-Constrained Energy Twin',
    body: 'VIBRATIQ pairs a seeded physics twin of a heavy-duty truck with a predictive scheduler. Vibration from the road charges a supercapacitor. When the road goes quiet, the scheduler keeps the 3.3 V sensor rail alive.',
    page: 'command', camera: 'full', xray: false, exploded: false, scenario: 'rough', duration: 16,
    focus: ['Scenario', 'Supercap voltage', 'Harvested power', 'Survival probability'],
  },
  {
    step: 2, id: 'twin', kicker: '02 · 3D DIGITAL TWIN', title: 'Follow the energy through the truck',
    body: 'The truck is a procedural 3D model with PBR materials. Enable X-ray to see the harvesting chain inside: wheel, suspension, harvester, rectifier, supercapacitor, regulator and sensor electronics.',
    page: 'twin', camera: 'supercap', xray: true, exploded: false, scenario: 'rough', duration: 16,
    focus: ['X-ray cutaway', 'Energy rivers', 'Supercapacitor core', 'Component inspector'],
  },
  {
    step: 3, id: 'road', kicker: '03 · ROAD INTELLIGENCE', title: 'From vibration to road regime',
    body: 'A hidden-Markov-style classifier reads acceleration RMS, dominant frequency and speed. It outputs a road regime with a confidence score and a probability for every state.',
    page: 'road', camera: 'suspension', xray: false, exploded: false, scenario: 'rough', duration: 14,
    focus: ['HMM probabilities', 'RMS / peak acceleration', 'Dominant frequency', 'Transition timeline'],
  },
  {
    step: 4, id: 'harvest', kicker: '04 · ENERGY HARVESTING', title: 'From suspension motion to usable power',
    body: 'Road excitation moves the suspension. The harvester converts relative motion into power (P = F × v). The rectifier makes DC, and the supercapacitor stores it as ½CV².',
    page: 'simulation', camera: 'harvester', xray: true, exploded: false, scenario: 'rough', duration: 16,
    focus: ['Harvested power', 'Efficiency', 'Energy rivers', 'Charging curve'],
  },
  {
    step: 5, id: 'quiet', kicker: '05 · QUIET-STRETCH CHALLENGE', title: 'Surviving the stop',
    body: 'The truck stops. Harvesting falls to zero and stored energy declines. The chance-constrained scheduler reduces sensor duty. Compare the result with fixed-duty and hysteresis policies from the same starting point.',
    page: 'quiet', camera: 'rear', xray: true, exploded: false, scenario: 'stop', duration: 18,
    focus: ['Ghost core: fixed duty', 'Ghost core: VIBRATIQ', 'Brownout risk', 'Duty cycle'],
  },
  {
    step: 6, id: 'scheduler', kicker: '06 · CHANCE-CONSTRAINED CONTROL', title: 'Duty control with a risk budget',
    body: 'The scheduler allows P(brownout) ≤ ε. It lowers sensor duty only when the prediction says the reserve cannot cover the horizon. The Energy Laboratory exposes every parameter.',
    page: 'energy', camera: 'supercap', xray: true, exploded: false, scenario: 'city', duration: 14,
    focus: ['Policy comparison', 'ε constraint', 'Duty cycle', 'Energy balance'],
  },
  {
    step: 7, id: 'risk', kicker: '07 · RISK INTELLIGENCE', title: 'Monte Carlo and conformal bands',
    body: 'Seeded Monte Carlo rollouts sample road regimes and harvesting variance. They produce brownout probability, survival probability and a conformal-style uncertainty band. All numbers are modelled.',
    page: 'risk', camera: 'full', xray: false, exploded: false, scenario: 'rough', duration: 16,
    focus: ['Monte Carlo distribution', 'Conformal band', 'ε tolerance', 'Risk timeline'],
  },
  {
    step: 8, id: 'optimizer', kicker: '08 · SUPERCAPACITOR OPTIMIZER', title: 'Cost versus reliability',
    body: 'Candidate capacitances are evaluated on cost, ESR, stored energy and survival. The Pareto frontier shows which designs are not dominated. C = 3.5 F is the cheapest point that reaches full modelled survival here.',
    page: 'optimizer', camera: 'supercap', xray: false, exploded: false, scenario: 'rough', duration: 14,
    focus: ['Pareto frontier', 'Cost vs survival', 'Selected candidate', 'Reliability target'],
  },
  {
    step: 9, id: 'labs', kicker: '09 · LABS', title: 'Cold start, heat and load bursts',
    body: 'The labs test the edges: charging from 0 V to the 3.4 V startup threshold, leakage growth from 0 °C to 70 °C, and voltage sag under communication bursts.',
    page: 'coldstart', camera: 'electronics', xray: false, exploded: false, scenario: 'city', duration: 14,
    focus: ['Cold-start threshold', 'Thermal leakage', 'Load burst sag', 'Brownout margin'],
  },
  {
    step: 10, id: 'audit', kicker: '10 · TRUST & AUDIT', title: 'Seeded, labelled and exportable',
    body: 'Every run has a simulation ID derived from its seed and parameters. JSON and CSV exports include the modelled outputs. Real CSV input is labelled separately from simulated data, and HIL never claims a connection that does not exist.',
    page: 'audit', camera: 'full', xray: false, exploded: false, scenario: 'rough', duration: 16,
    focus: ['Simulation ID', 'Seed and parameters', 'JSON / CSV export', 'Audit history'],
  },
];

/* --------------------------- Storytelling ------------------------------ */
export const STORY_STAGES = [
  {
    id: 'road', num: '01', title: 'Road', tag: 'INPUT', color: '#E8A04A',
    text: 'Irregular asphalt excites the tires with a spectrum of vibration. Every bump is a packet of mechanical energy.',
    camera: { pos: [2.6, 0.85, 3.6], target: [-0.4, 0.3, 0] },
    caption: ['Broad-band road excitation', 'Amplitude and frequency set the available power'],
  },
  {
    id: 'wheel', num: '02', title: 'Wheel & Axle', tag: 'TRANSFER', color: '#CFA98A',
    text: 'The rear axle transfers road motion through the dual tires and hub into the suspension pick-up points.',
    camera: { pos: [-3.9, 1.0, 2.9], target: [-2.05, 0.55, 0.55] },
    caption: ['Rear dual wheels: 2 × 2 tires', 'Axle displacement becomes the suspension input'],
  },
  {
    id: 'suspension', num: '03', title: 'Suspension', tag: 'RESONANCE', color: '#CFA98A',
    text: 'Leaf springs and dampers turn axle movement into relative displacement. This relative motion drives the harvester.',
    camera: { pos: [-4.6, 1.5, 3.3], target: [-1.9, 0.82, 0.5] },
    caption: ['Spring compression and damper stroke', 'Visual motion is scaled — see MOTION multiplier'],
  },
  {
    id: 'harvester', num: '04', title: 'Harvester', tag: 'CONVERSION', color: '#EBCFA6',
    text: 'Inside the module, a moving mass and transducer convert vibration into alternating electrical power: P = F × v.',
    camera: { pos: [-2.15, 1.85, 2.2], target: [-1.2, 1.32, 0] },
    caption: ['Mechanical → electrical conversion', 'Emission density follows harvested power'],
  },
  {
    id: 'rectifier', num: '05', title: 'Rectifier', tag: 'CONDITIONING', color: '#EBCFA6',
    text: 'The rectifier turns alternating transducer output into DC and clamps the link at 5.0 V.',
    camera: { pos: [-1.35, 1.75, 1.9], target: [-0.55, 1.32, 0] },
    caption: ['Full-wave rectification', 'Modelled rectifier efficiency 82%'],
  },
  {
    id: 'supercap', num: '06', title: 'Supercapacitor', tag: 'STORAGE', color: '#C9764A',
    text: 'Charge collects in the supercapacitor bank. Its voltage is the state of health of the whole energy system.',
    camera: { pos: [1.05, 2.0, 2.4], target: [0.05, 1.62, 0] },
    caption: ['Stored energy E = ½CV²', 'Fill colour tracks reserve and brownout risk'],
  },
  {
    id: 'regulator', num: '07', title: 'Regulator', tag: 'REGULATION', color: '#E6A374',
    text: 'The buck-boost regulator holds a stable 3.3 V rail while the bank voltage rises and falls.',
    camera: { pos: [1.65, 1.85, 2.1], target: [0.62, 1.36, 0] },
    caption: ['3.3 V rail from a 3.4–5.0 V bank', 'Drop-out at 3.2 V terminal voltage'],
  },
  {
    id: 'sensor', num: '08', title: '3.3 V Sensor', tag: 'LOAD', color: '#F6EDE5',
    text: 'The vibration sensor and radio draw power. When the reserve falls, the scheduler lowers their duty cycle to survive the quiet stretch.',
    camera: { pos: [2.35, 1.8, 2.1], target: [1.0, 1.4, 0] },
    caption: ['Chance-constrained duty control', 'P(brownout) ≤ ε'],
  },
];

/* ------------------------- Visualization modes ------------------------- */
export const VIEW_MODES = [
  { id: 'cinematic', label: 'Cinematic' },
  { id: 'engineering', label: 'Engineering' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'presentation', label: 'Presentation' },
];

export const QUALITY_LEVELS = [
  { id: 'low', label: 'LOW' },
  { id: 'medium', label: 'MEDIUM' },
  { id: 'high', label: 'HIGH' },
];

/* ------------------------- Param definitions (Lab) --------------------- */
export const LAB_PARAMS = [
  { key: 'amplitudeScale', label: 'Vibration amplitude', min: 0.3, max: 2.0, step: 0.05, unit: '×', digits: 2, group: 'mechanical' },
  { key: 'freqScale', label: 'Frequency scale', min: 0.5, max: 1.8, step: 0.05, unit: '×', digits: 2, group: 'mechanical' },
  { key: 'speedScale', label: 'Vehicle speed', min: 0.4, max: 1.6, step: 0.05, unit: '×', digits: 2, group: 'mechanical' },
  { key: 'stiffness', label: 'Spring stiffness', min: 15000, max: 90000, step: 1000, unit: 'N/m', digits: 0, group: 'mechanical' },
  { key: 'damping', label: 'Damping coefficient', min: 500, max: 4000, step: 50, unit: 'N·s/m', digits: 0, group: 'mechanical' },
  { key: 'coupling', label: 'Transducer coupling', min: 0.3, max: 1.6, step: 0.05, unit: '×', digits: 2, group: 'electrical' },
  { key: 'capacitance', label: 'Capacitance', min: 0.5, max: 20, step: 0.5, unit: 'F', digits: 1, group: 'electrical' },
  { key: 'esr', label: 'ESR', min: 0.01, max: 0.15, step: 0.005, unit: 'Ω', digits: 3, group: 'electrical' },
  { key: 'temperature', label: 'Temperature', min: 0, max: 70, step: 1, unit: '°C', digits: 0, group: 'thermal' },
  { key: 'loadCurrent', label: 'Load current (full duty)', min: 0.03, max: 0.2, step: 0.005, unit: 'A', digits: 3, group: 'electrical' },
];

/* ----------------------------- Tiny helpers ---------------------------- */
export const levelColor = (level) => {
  switch (level) {
    case 'critical': return '#E85C64';
    case 'warn': return '#E8A04A';
    case 'success': return '#C9764A';
    case 'gold': return '#CFA98A';
    default: return '#E6A374';
  }
};
