/* =====================================================================
   VIBRATIQ — Unified Seeded Physics & Predictive Simulation Engine
   Tier 2 modelled digital twin. All outputs are SIMULATED / MODELLED.
   No backend. No physical measurements are claimed.
   ===================================================================== */

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const round = (v, d = 2) => Number(v.toFixed(d));

/* ------------------------------- Palette ------------------------------ */
export const PALETTE = {
  obsidian: '#0E0912',
  forest: '#221126',
  emerald: '#C9764A',
  electric: '#E6A374',
  champagne: '#CFA98A',
  gold: '#EBCFA6',
  amber: '#E8A04A',
  coral: '#E85C64',
  offwhite: '#F6EDE5',
  muted: '#A998A8',
};

/* ------------------------------- Storage ------------------------------ */
export const V_LIM = {
  MAX: 5.0, // supercapacitor rated voltage
  INITIAL: 4.65,
  STARTUP: 3.4, // cold-start threshold for 3.3 V rail regulator
  WARN: 3.75,
  CUTOFF: 3.2, // brownout threshold (regulator drop-out)
  RAIL: 3.3,
};
export const REG_EFF = 0.88;

/* ------------------------------ Scenarios ----------------------------- */
export const SCENARIOS = {
  highway: {
    id: 'highway', label: 'Highway', short: 'HWY', speedKmh: 82, amp: 0.46, freq: 3.6,
    impulseRate: 0, impulseMag: 0, bumpiness: 0.12, color: PALETTE.electric,
    road: 'smooth highway asphalt, expansion joints', desc: 'High speed, low amplitude, sustained suspension ripple.',
  },
  city: {
    id: 'city', label: 'City', short: 'CITY', speedKmh: 38, amp: 0.88, freq: 4.7,
    impulseRate: 0, impulseMag: 0, bumpiness: 0.45, color: PALETTE.champagne,
    road: 'urban asphalt, patched surface', desc: 'Moderate vibration from urban road texture and stops.',
  },
  rough: {
    id: 'rough', label: 'Rough road', short: 'ROUGH', speedKmh: 24, amp: 3.4, freq: 6.2,
    impulseRate: 0, impulseMag: 0, bumpiness: 1.0, color: PALETTE.amber,
    road: 'broken tarmac, gravel and washboard ruts', desc: 'High amplitude broad-band excitation. Primary harvesting regime.',
  },
  idle: {
    id: 'idle', label: 'Engine idle', short: 'IDLE', speedKmh: 0, amp: 0.15, freq: 24,
    impulseRate: 0, impulseMag: 0, bumpiness: 0.04, color: PALETTE.muted,
    road: 'stationary, engine vibration only', desc: 'Vehicle stationary. Engine order vibration at high frequency, very low energy.',
  },
  stop: {
    id: 'stop', label: 'Complete stop', short: 'STOP', speedKmh: 0, amp: 0.0, freq: 0,
    impulseRate: 0, impulseMag: 0, bumpiness: 0.0, color: PALETTE.coral,
    road: 'engine off, stationary', desc: 'Quiet stretch. No road excitation, harvesting falls to zero.',
  },
  pothole: {
    id: 'pothole', label: 'Pothole road', short: 'POTHOLE', speedKmh: 34, amp: 1.0, freq: 4.4,
    impulseRate: 0.5, impulseMag: 8.0, bumpiness: 0.8, color: PALETTE.coral,
    road: 'urban road with repeated pothole impacts', desc: 'Base road vibration plus periodic pothole impact transients.',
  },
  speedbreaker: {
    id: 'speedbreaker', label: 'Speed breakers', short: 'BREAKER', speedKmh: 28, amp: 1.05, freq: 4.2,
    impulseRate: 0.28, impulseMag: 5.5, bumpiness: 0.65, color: PALETTE.gold,
    road: 'campus road with speed breaker humps', desc: 'Low frequency suspension heave from speed breaker crossings.',
  },
};

export const SCENARIO_ORDER = ['highway', 'city', 'rough', 'idle', 'stop', 'pothole', 'speedbreaker'];

/* --------------------------- Regime / HMM ----------------------------- */
export const REGIMES = {
  stopped: { id: 'stopped', label: 'COMPLETE STOP', color: PALETTE.coral },
  idle: { id: 'idle', label: 'ENGINE IDLE', color: PALETTE.muted },
  city: { id: 'city', label: 'URBAN / CITY', color: PALETTE.champagne },
  highway: { id: 'highway', label: 'HIGHWAY CRUISE', color: PALETTE.electric },
  rough: { id: 'rough', label: 'ROUGH ROAD', color: PALETTE.amber },
};
export const REGIME_ORDER = ['stopped', 'idle', 'city', 'highway', 'rough'];

const HMM = [
  { id: 'stopped', rms: 0.02, f: 1.0, speed: 0 },
  { id: 'idle', rms: 0.07, f: 22, speed: 0 },
  { id: 'city', rms: 0.44, f: 4.7, speed: 36 },
  { id: 'highway', rms: 0.23, f: 3.6, speed: 82 },
  { id: 'rough', rms: 1.62, f: 6.2, speed: 24 },
];

/** Mean acceleration RMS produced by a scenario (modelled approximation). */
export function scenarioAccelRms(scenarioId, params) {
  const sc = SCENARIOS[scenarioId] || SCENARIOS.city;
  return sc.amp * 0.5 * params.amplitudeScale;
}

export function scenarioHarvestPower(scenarioId, params) {
  const sc = SCENARIOS[scenarioId] || SCENARIOS.city;
  return harvestedPower({
    aRms: scenarioAccelRms(scenarioId, params),
    freq: (sc.freq || 1) * params.freqScale,
    coupling: params.coupling,
    temperature: params.temperature,
    stiffness: params.stiffness,
    damping: params.damping,
  });
}

export function classifyRoad(aRms, fDom, speedKmh, prev = null, blend = 0.16) {
  const scores = HMM.map((s) => {
    const eRms = -Math.pow(aRms - s.rms, 2) / (2 * 0.3 * 0.3);
    const eF = -0.5 * Math.pow((Math.log(fDom + 1) - Math.log(s.f + 1)) / 0.62, 2);
    const eS = -0.4 * Math.pow((speedKmh - s.speed) / 46, 2);
    return eRms + eF + eS;
  });
  const mx = Math.max(...scores);
  const ex = scores.map((s) => Math.exp(s - mx));
  const sum = ex.reduce((a, b) => a + b, 0);
  let probs = {};
  HMM.forEach((s, i) => (probs[s.id] = ex[i] / sum));
  if (prev) {
    const mixed = {};
    let tot = 0;
    HMM.forEach((s) => {
      mixed[s.id] = (1 - blend) * (prev[s.id] ?? 0) + blend * probs[s.id];
      tot += mixed[s.id];
    });
    HMM.forEach((s) => (mixed[s.id] /= tot));
    probs = mixed;
  }
  const sorted = HMM.map((s) => ({ id: s.id, p: probs[s.id] })).sort((a, b) => b.p - a.p);
  return { regime: sorted[0].id, confidence: sorted[0].p, probs };
}

/* ----------------------------- Defaults ------------------------------- */
export const DEFAULT_PARAMS = {
  seed: 20260417,
  amplitudeScale: 1.0,
  freqScale: 1.0,
  speedScale: 1.0,
  stiffness: 38000, // N/m
  damping: 1750, // N·s/m
  coupling: 1.0,
  capacitance: 2.5, // F
  esr: 0.045, // Ω
  temperature: 35, // °C
  loadCurrent: 0.075, // A @ 3.3 V, full sensor duty
  epsilon: 0.05, // chance constraint
  horizon: 300, // s
  rollouts: 400,
};

export const DEFAULT_UI = {
  scenario: 'rough',
  scheduler: 'adaptive',
  quality: 'medium', // low | medium | high
  viewMode: 'cinematic', // cinematic | engineering | minimal | presentation
  performanceMode: false,
  xray: false,
  exploded: false,
  showLabels: true,
  autoRotate: true,
  activePolicy: 'adaptive',
};

/* ---------------------------- Seeded RNG ------------------------------ */
export function hashSeed(str) {
  let h = 2166136261 >>> 0;
  const s = String(str);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gauss(rng) {
  let u = 0;
  let v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/* --------------------------- Physical models -------------------------- */
const M_SUSP = 320; // modelled effective suspension mass (kg)

export function suspensionParams(params) {
  const wn = Math.sqrt(params.stiffness / M_SUSP);
  const zeta = clamp(params.damping / (2 * Math.sqrt(params.stiffness * M_SUSP)), 0.08, 1.4);
  return { wn, zeta, fn: wn / (2 * Math.PI) };
}

export const HARVEST_LEVER = 60; // modelled suspension lever / gearing gain

export function harvestedPower({ aRms, freq, coupling, temperature, stiffness, damping }) {
  if (aRms < 0.03) return 0;
  const f = Math.max(0.8, freq);
  const mech = ((0.6 * aRms * aRms) / (2 * Math.PI * f)) * HARVEST_LEVER * coupling; // W (modelled)
  const springGain = clamp(Math.pow(38000 / stiffness, 0.3), 0.7, 1.4);
  const dampingGain = clamp(Math.pow(1700 / damping, 0.22), 0.75, 1.3);
  const thermal = clamp(1 - 0.0035 * Math.max(0, temperature - 25) - 0.0022 * Math.max(0, 25 - temperature), 0.45, 1);
  return Math.max(0, mech * springGain * dampingGain * 0.82 * thermal);
}

export function leakagePower(V, T) {
  const iLeak = 0.00045 * Math.exp((T - 25) / 13) * (V / 4.5);
  return iLeak * V;
}

export function storedEnergy(C, V) {
  return 0.5 * C * V * V;
}

export function usableEnergy(C, V) {
  return 0.5 * C * Math.max(0, V * V - V_LIM.CUTOFF * V_LIM.CUTOFF);
}

export function policyDuty(policy, V, P_harvest, params) {
  if (policy === 'fixed') return 1;
  if (policy === 'hysteresis') {
    if (V >= 3.85) return 1;
    if (V >= 3.55) return 0.55;
    return 0.25;
  }
  // VIBRATIQ chance-constrained scheduler (modelled)
  const reserve = clamp((V - V_LIM.CUTOFF) / (V_LIM.MAX - V_LIM.CUTOFF), 0, 1);
  const eps = clamp(params.epsilon, 0.005, 0.3);
  const fullLoad = params.loadCurrent * 3.3;
  const support = clamp(P_harvest / Math.max(fullLoad, 1e-6), 0, 1);
  const buffer = clamp(0.3 - eps, 0.06, 0.34);
  const alloc = (reserve - buffer) / (1 - buffer);
  return clamp(alloc + 0.14 * support + 0.08, 0.1, 1.0);
}

export function loadPowerFor(duty, params) {
  return (duty * params.loadCurrent * 3.3) / REG_EFF;
}

export function stepVoltage(V, P_harvest, duty, params, h) {
  const C = Math.max(0.2, params.capacitance);
  const load = loadPowerFor(duty, params);
  const I = load / Math.max(REG_EFF, 0.5) / Math.max(V, 1.2); // current from capacitor
  const esrLoss = I * I * params.esr;
  const leak = leakagePower(V, params.temperature);
  const net = P_harvest - load - esrLoss - leak;
  let Vn = V + (net / (C * Math.max(V, 0.6))) * h;
  if (Vn > V_LIM.MAX) Vn = V_LIM.MAX;
  if (Vn < 0.04) Vn = 0.04;
  return Vn;
}

export function terminalVoltage(V, duty, params) {
  const load = loadPowerFor(duty, params);
  const I = load / REG_EFF / Math.max(V, 1.2);
  return V - I * params.esr;
}

export function railStatus(vTerm) {
  if (vTerm >= 3.5) return { id: 'nominal', label: 'NOMINAL', color: PALETTE.emerald };
  if (vTerm >= 3.25) return { id: 'warn', label: 'MARGINAL', color: PALETTE.amber };
  return { id: 'critical', label: 'BROWNOUT', color: PALETTE.coral };
}

export function reserveColor(V, risk = 0) {
  if (V < 3.3 || risk > 0.6) return PALETTE.coral;
  if (V < 3.6 || risk > 0.35) return PALETTE.amber;
  if (V < 4.05 || risk > 0.15) return PALETTE.champagne;
  return PALETTE.emerald;
}

export function efficiencyOf(P_harvest, aRms, coupling, temperature = 35) {
  if (aRms < 0.03 || P_harvest <= 0) return 0;
  const thermal = clamp(1 - 0.0035 * Math.max(0, temperature - 25) - 0.002 * Math.max(0, 25 - temperature), 0.5, 1);
  return clamp(82 * Math.pow(clamp(coupling, 0.3, 1.6), 0.35) * thermal * (1 - clamp(P_harvest * 0.05, 0, 0.15)), 0, 92);
}

/* --------------------------- Live simulation -------------------------- */
export function createLive(params, scenarioId) {
  const sc = SCENARIOS[scenarioId] || SCENARIOS.city;
  const probs = {};
  REGIME_ORDER.forEach((r) => (probs[r] = r === 'idle' ? 0.2 : 0.05));
  if (scenarioId in probs) probs[scenarioId] = 0.7;
  const live = {
    t: 0,
    rng: mulberry32(params.seed),
    scenario: scenarioId,
    V: V_LIM.INITIAL,
    ghost: { fixed: V_LIM.INITIAL, hysteresis: V_LIM.INITIAL, adaptive: V_LIM.INITIAL },
    aInst: 0,
    aRms: 0.35,
    aPeak: 0,
    fDom: sc.freq || 3.0,
    phase: 0,
    impulseAmp: 0,
    impulseT: 0,
    impulseTimer: 1.2,
    impulse: 0,
    impulseAge: 99,
    disp: 0, // modelled relative suspension displacement (m)
    dispNorm: 0,
    harvest: 0,
    load: 0,
    duty: 1,
    leak: 0,
    I: 0,
    vTerm: V_LIM.INITIAL,
    regime: 'idle',
    regimeProbs: probs,
    regimeConf: 0.4,
    brownoutRisk: 0.04,
    survival: 0.96,
    riskAt: 0,
    wheelPhase: 0,
    roadOffset: 0,
    shock: -1, // 0..1 shockwave progress
    shockCount: 0,
    burst: 0,
    burstTimer: 0,
    brownoutEvents: 0,
    energyHarvested: 0,
    energyConsumed: 0,
    burstExtra: 0,
    prevVTerm: V_LIM.INITIAL,
    lastHarvest: 0,
  };
  // initial derived values
  live.harvest = harvestedPower({
    aRms: live.aRms, freq: live.fDom, coupling: params.coupling, temperature: params.temperature,
    stiffness: params.stiffness, damping: params.damping,
  });
  live.duty = policyDuty('adaptive', live.V, live.harvest, params);
  return live;
}

/** Mini Monte Carlo risk estimate used by the live loop (seeded, cheap). */
export function miniRisk({ seed, initialV, pHarvest, params, rollouts = 28, steps = 14, stepDt }) {
  const rng = mulberry32(seed);
  let brown = 0;
  const base = Math.max(0, pHarvest);
  const horizon = clamp(params.horizon || 300, 60, 900);
  const dt = stepDt ?? horizon / steps;
  for (let r = 0; r < rollouts; r++) {
    let V = initialV;
    let dead = false;
    let stopped = base < 0.02; // quiet stretch active -> traffic may resume later
    for (let s = 0; s < steps; s++) {
      if (stopped && rng() < 0.14) stopped = false; // road vibration resumes
      let P = 0;
      if (!stopped) {
        P = Math.max(base, 0.4) * (0.55 + 0.8 * rng());
        if (rng() < 0.06) P *= 0.1;
      }
      const duty = policyDuty('adaptive', V, P, params);
      V = stepVoltage(V, P, duty, params, dt);
      if (V < V_LIM.CUTOFF) {
        dead = true;
        break;
      }
    }
    if (dead) brown++;
  }
  return brown / rollouts;
}

/** Fixed-step live simulation tick. Deterministic for a given seed + step count. */
export function stepLive(live, params, scenarioId, scheduler, h = 0.05) {
  const sc = SCENARIOS[scenarioId] || SCENARIOS.city;
  const rng = live.rng;
  live.scenario = scenarioId;
  live.t += h;

  const amp = sc.amp * params.amplitudeScale * (0.82 + 0.18 * clamp((sc.speedKmh * params.speedScale) / 60, 0, 1.4));
  const freq = (sc.freq || 0.5) * params.freqScale;
  const w = 2 * Math.PI * freq;
  live.phase += w * h;

  // Road excitation: fundamental + harmonic + noise
  let a = 0;
  if (amp > 0) {
    a = amp * (0.72 * Math.sin(live.phase) + 0.18 * Math.sin(2.31 * live.phase + 1.3) + 0.16 * gauss(rng));
  }

  // Pothole / speed breaker impulses
  if (sc.impulseRate > 0) {
    live.impulseTimer -= h;
    if (live.impulseTimer <= 0) {
      live.impulseTimer = (1 / sc.impulseRate) * (0.75 + 0.4 * rng()) + 0.6;
      live.impulseAmp = sc.impulseMag * (0.72 + 0.5 * rng());
      live.impulseT = 0;
      live.impulseAge = 0;
      live.shock = 0;
      live.shockCount++;
    }
  }

  const { wn, zeta } = suspensionParams(params);
  const wd = wn * Math.sqrt(Math.max(0.05, 1 - zeta * zeta));
  let impulseDisp = 0;
  if (live.impulseAmp > 0.02) {
    live.impulseT += h;
    const env = Math.exp(-zeta * wn * live.impulseT);
    const osc = Math.sin(wd * live.impulseT);
    live.impulse = live.impulseAmp * env * osc;
    impulseDisp = -(live.impulseAmp / (wn * wn)) * env * osc * 0.55;
    if (env < 0.012) live.impulseAmp = 0;
  } else {
    live.impulse *= Math.exp(-5 * h);
  }
  live.impulseAge += h;
  if (live.shock >= 0) {
    live.shock += h * 1.15;
    if (live.shock > 1) live.shock = -1;
  }
  a += live.impulse;
  live.aInst = a;

  // RMS + peak envelope
  const rmsInst = Math.abs(a) * 1.1 + (amp > 0 ? 0.015 : 0);
  const kRms = 1 - Math.exp(-h / 1.1);
  live.aRms += (rmsInst - live.aRms) * kRms;
  if (live.aRms < 0.012) live.aRms = 0;
  live.aPeak = Math.max(Math.abs(a), live.aPeak * Math.exp(-h * 0.35));

  // Dominant frequency (excitation vs suspension natural frequency during impact)
  const fTarget = amp <= 0.001 ? 0.6 : freq;
  if (live.impulseAmp > 0.05) {
    live.fDom += ((wn / (2 * Math.PI)) * 0.5 + fTarget * 0.5 - live.fDom) * clamp(h * 3, 0, 0.4);
  } else {
    live.fDom += (fTarget - live.fDom) * clamp(h * 2.2, 0, 0.3);
  }

  // Relative suspension displacement (modelled, metres). Base-excitation transmissibility.
  let disp = 0;
  if (amp > 0 && freq > 0.05) {
    const r = w / wn;
    const denom = Math.sqrt(Math.pow(1 - r * r, 2) + Math.pow(2 * zeta * r, 2)) + 1e-6;
    const Z = (amp / (w * w)) * (r * r) / denom;
    const phi = Math.atan2(2 * zeta * r, 1 - r * r);
    disp = -Z * Math.sin(live.phase - phi) * (sc.speedKmh > 0 ? 1 : 0.3);
  }
  live.disp = disp + impulseDisp;
  live.dispNorm = clamp(live.disp / 0.03, -1.4, 1.4);

  // ------------------------------------------------------------------
  // HMM road classification (smoothed every step)
  // ------------------------------------------------------------------
  const speed = sc.speedKmh * params.speedScale;
  const cls = classifyRoad(live.aRms, live.fDom, speed, live.regimeProbs, 0.14);
  live.regime = cls.regime;
  live.regimeConf = cls.confidence;
  live.regimeProbs = cls.probs;

  // ------------------------------------------------------------------
  // Energy harvesting + storage
  // ------------------------------------------------------------------
  const P_h = harvestedPower({
    aRms: live.aRms, freq: live.fDom, coupling: params.coupling, temperature: params.temperature,
    stiffness: params.stiffness, damping: params.damping,
  });
  live.harvest = P_h;

  // Optional comms / load burst transient (triggered from Load Burst lab)
  let burstP = 0;
  if (live.burstTimer > 0) {
    live.burstTimer -= h;
    live.burst = clamp(live.burstTimer / 0.6, 0, 1);
    burstP = live.burstExtra;
  } else {
    live.burst = 0;
  }

  // Ghost policies (fixed / hysteresis / adaptive) from identical conditions
  live.ghost.fixed = stepVoltage(live.ghost.fixed, P_h, 1 + burstP / Math.max(loadPowerFor(1, params), 1e-6), params, h);
  const dutyH = policyDuty('hysteresis', live.ghost.hysteresis, P_h, params);
  live.ghost.hysteresis = stepVoltage(live.ghost.hysteresis, P_h, dutyH + burstP / Math.max(loadPowerFor(1, params), 1e-6), params, h);
  const dutyA = policyDuty('adaptive', live.ghost.adaptive, P_h, params);
  live.ghost.adaptive = stepVoltage(live.ghost.adaptive, P_h, dutyA + burstP / Math.max(loadPowerFor(1, params), 1e-6), params, h);

  // Real twin storage follows the selected scheduler
  live.duty = policyDuty(scheduler, live.V, P_h, params);
  const dutyWithBurst = live.duty + burstP / Math.max(loadPowerFor(1, params), 1e-6);
  const Vnew = stepVoltage(live.V, P_h, dutyWithBurst, params, h);
  const loadP = loadPowerFor(dutyWithBurst, params);
  live.V = Vnew;
  live.load = loadP;
  live.I = loadP / REG_EFF / Math.max(live.V, 1.2);
  live.vTerm = terminalVoltage(live.V, live.duty, params);
  live.leak = leakagePower(live.V, params.temperature);

  if (live.vTerm < V_LIM.CUTOFF && live.prevVTerm >= V_LIM.CUTOFF) live.brownoutEvents++;
  live.prevVTerm = live.vTerm;

  live.energyHarvested += P_h * h;
  live.energyConsumed += loadP * h;

  // Road / wheel kinematics for visuals
  live.wheelPhase += (speed / 3.6 / 0.52) * h; // rad
  live.roadOffset += (speed / 3.6) * h; // metres travelled

  // Risk / survival (seeded mini Monte Carlo, ~2 Hz sim time)
  if (live.t >= live.riskAt) {
    live.riskAt = live.t + 1.0;
    const avgH = P_h;
    const risk = miniRisk({
      seed: (params.seed + Math.floor(live.t * 2) * 7919) >>> 0,
      initialV: live.V,
      pHarvest: avgH,
      params,
      rollouts: 40,
      steps: 14,
    });
    live.brownoutRisk += (clamp(risk, 0, 1) - live.brownoutRisk) * 0.3;
    live.survival = 1 - live.brownoutRisk;
  }
  live.lastHarvest = P_h;
  return live;
}

/* ------------------------- Monte Carlo engine ------------------------- */
const MC_REGIMES = [
  { id: 'highway', w: 0.3 },
  { id: 'city', w: 0.3 },
  { id: 'rough', w: 0.2 },
  { id: 'stop', w: 0.2 },
];

export function mcHarvestPower(regimeId, params) {
  return scenarioHarvestPower(regimeId, params);
}

export function runMonteCarlo({ seed, rollouts = 400, horizon = 300, initialV = V_LIM.INITIAL, params, epsilon }) {
  const P = epsilon ? { ...params, epsilon } : params;
  const rng = mulberry32((seed >>> 0) || 1);
  const steps = 60;
  const dt = horizon / steps;
  const N = clamp(Math.round(rollouts), 20, 4000);
  const matrix = []; // matrix[step][rollout]
  for (let s = 0; s <= steps; s++) matrix.push(new Float32Array(N));
  const finalVs = new Float32Array(N);
  const minVs = new Float32Array(N);
  const prefixes = [];
  const cum = [0];
  MC_REGIMES.forEach((r) => {
    cum.push(cum[cum.length - 1] + r.w);
  });
  const pickRegime = () => {
    const x = rng() * cum[cum.length - 1];
    for (let i = 0; i < MC_REGIMES.length; i++) if (x <= cum[i + 1]) return MC_REGIMES[i].id;
    return 'city';
  };
  let brownouts = 0;

  for (let r = 0; r < N; r++) {
    let V = initialV;
    let minV = V;
    let reg = pickRegime();
    matrix[0][r] = V;
    for (let s = 1; s <= steps; s++) {
      if (rng() < 0.09) reg = pickRegime();
      const base = mcHarvestPower(reg, P);
      const mult = reg === 'stop' ? 0 : 0.45 + 1.35 * rng();
      const duty = policyDuty('adaptive', V, base * mult, P);
      V = stepVoltage(V, base * mult, duty, P, dt);
      if (V < minV) minV = V;
      matrix[s][r] = V;
    }
    finalVs[r] = V;
    minVs[r] = minV;
    if (minV < V_LIM.CUTOFF) brownouts++;
  }

  // Quantiles per time step (with conformal finite-sample correction at 90%)
  const band = { t: [], p5: [], p50: [], p95: [], conf: [] };
  for (let s = 0; s <= steps; s++) {
    const arr = Array.from(matrix[s]).sort((a, b) => a - b);
    band.t.push(s * dt);
    band.p5.push(arr[Math.floor(0.05 * (N - 1))]);
    band.p50.push(arr[Math.floor(0.5 * (N - 1))]);
    band.p95.push(arr[Math.ceil(0.95 * (N - 1))]);
    // conformal 90% interval index (finite sample correction)
    const rank = Math.min(N, Math.ceil((N + 1) * 0.95));
    band.conf.push(arr[rank - 1]);
  }

  // Histogram of final voltages
  const bins = 26;
  const lo = Math.min(V_LIM.CUTOFF - 0.3, Math.min(...finalVs));
  const hi = Math.max(V_LIM.MAX, Math.max(...finalVs)) + 0.02;
  const counts = new Array(bins).fill(0);
  for (let r = 0; r < N; r++) {
    const idx = clamp(Math.floor(((finalVs[r] - lo) / (hi - lo)) * bins), 0, bins - 1);
    counts[idx]++;
  }
  const hist = {
    lo, hi, counts,
    centers: counts.map((_, i) => lo + ((i + 0.5) / bins) * (hi - lo)),
  };

  const brownoutProb = brownouts / N;
  const sortedMin = Array.from(minVs).sort((a, b) => a - b);
  const sortedFinal = Array.from(finalVs).sort((a, b) => a - b);

  return {
    rollouts: N,
    horizon,
    brownoutProb,
    survivalProb: 1 - brownoutProb,
    meanFinal: sortedFinal.reduce((a, b) => a + b, 0) / N,
    p5Final: sortedFinal[Math.floor(0.05 * (N - 1))],
    p50Final: sortedFinal[Math.floor(0.5 * (N - 1))],
    p95Final: sortedFinal[Math.floor(0.95 * (N - 1))],
    worstMin: sortedMin[0],
    band,
    hist,
    epsilon: P.epsilon,
  };
}

/* --------------------------- Pareto optimizer ------------------------- */
export function capCost(C) {
  // Modelled component + enclosure cost (USD equivalent), illustrative only.
  return 3.2 + 2.65 * Math.pow(C, 0.78) + 0.4 * C * 0.05;
}
export function esrForCap(C) {
  return 0.018 + 0.1 / Math.pow(C, 0.85);
}

export function computePareto({ seed, params, candidates = [0.5, 1, 1.5, 2, 2.5, 3.5, 5, 7, 10, 14, 20], rollouts = 96 }) {
  const pts = candidates.map((C) => {
    const p = { ...params, capacitance: C, esr: esrForCap(C) };
    const mc = runMonteCarlo({ seed: seed + Math.round(C * 1000), rollouts, horizon: 240, params: p });
    const stored = storedEnergy(C, V_LIM.MAX);
    const usable = usableEnergy(C, V_LIM.MAX);
    return {
      C,
      cost: capCost(C),
      esr: p.esr,
      stored,
      usable,
      survival: mc.survivalProb,
      brownout: mc.brownoutProb,
      p5: mc.p5Final,
      selected: Math.abs(C - params.capacitance) < 0.01,
    };
  });
  // Pareto frontier: cost minimised, survival maximised
  pts.forEach((p) => {
    p.pareto = !pts.some((q) => q !== p && q.cost <= p.cost && q.survival >= p.survival && (q.cost < p.cost || q.survival > p.survival));
  });
  const frontier = pts.filter((p) => p.pareto).sort((a, b) => a.cost - b.cost);
  return { points: pts, frontier };
}

/* --------------------------- Cold start lab --------------------------- */
export function simulateColdStart({ params, horizon = 300 }) {
  const dt = 0.5;
  const rng = mulberry32(params.seed + 31337);
  const samples = [];
  let V = 0;
  let started = false;
  let startupTime = null;
  let energyIn = 0;
  let energyOut = 0;
  let duty = 0;
  const C = params.capacitance;
  for (let t = 0; t <= horizon; t += dt) {
    // Cold-start harvest profile: engine idle -> city pull-away -> rough patch
    let base;
    if (t < 25) base = 0.04;
    else if (t < 90) base = 0.2;
    else base = 0.42;
    const P_h = base * params.coupling * clamp(38000 / params.stiffness, 0.7, 1.3) * (0.82 + 0.36 * rng());
    const leak = leakagePower(V, params.temperature);
    if (!started && V >= V_LIM.STARTUP) {
      started = true;
      startupTime = t;
    }
    duty = started ? policyDuty('adaptive', V, P_h, params) : 0;
    const P_load = started ? loadPowerFor(duty, params) : 0;
    const pre = V;
    V = stepVoltage(V, P_h, duty, params, dt);
    if (pre <= V) V = Math.min(V_LIM.MAX, pre + ((P_h - leak) / (C * Math.max(pre, 0.4))) * dt);
    energyIn += P_h * dt;
    energyOut += P_load * dt;
    samples.push({ t, v: V, harvest: P_h, load: P_load, duty, e: storedEnergy(C, V), started });
  }
  return {
    samples,
    startupTime,
    finalV: V,
    energyIn,
    energyOut,
    threshold: V_LIM.STARTUP,
    riseTime: samples.find((s) => s.v >= 1.0)?.t ?? null,
  };
}

/* ------------------------- Thermal intelligence ----------------------- */
export function simulateThermal({ params, temp, horizon = 600, duty = 0.6 }) {
  const dt = 1;
  const P = { ...params, temperature: temp };
  const samples = [];
  let V = V_LIM.MAX;
  const startEnergy = storedEnergy(P.capacitance, V);
  let brownoutAt = null;
  for (let t = 0; t <= horizon; t += dt) {
    V = stepVoltage(V, 0, duty, P, dt);
    samples.push({ t, v: V, leak: leakagePower(V, temp), e: storedEnergy(P.capacitance, V) });
    if (brownoutAt === null && V < V_LIM.CUTOFF) brownoutAt = t;
  }
  const finalE = storedEnergy(P.capacitance, V);
  return {
    samples,
    brownoutAt,
    retention: finalE / startEnergy,
    finalV: V,
    leakAtFull: leakagePower(V_LIM.MAX, temp),
    harvestDerate: harvestedPower({ aRms: 1.0, freq: 5, coupling: 1, temperature: temp, stiffness: params.stiffness, damping: params.damping }) /
      Math.max(1e-6, harvestedPower({ aRms: 1.0, freq: 5, coupling: 1, temperature: 25, stiffness: params.stiffness, damping: params.damping })),
  };
}

export const THERMAL_POINTS = [0, 15, 25, 35, 45, 55, 70];
export function thermalCurve(temp, C) {
  const ks = [
    { T: 0, color: PALETTE.gold },
    { T: 15, color: PALETTE.champagne },
    { T: 25, color: PALETTE.champagne },
    { T: 35, color: PALETTE.amber },
    { T: 50, color: PALETTE.amber },
    { T: 70, color: PALETTE.coral },
  ];
  for (let i = 0; i < ks.length - 1; i++) {
    if (temp <= ks[i + 1].T) {
      const t = (temp - ks[i].T) / (ks[i + 1].T - ks[i].T);
      return mixHex(ks[i].color, ks[i + 1].color, t);
    }
  }
  return PALETTE.coral;
}

export function mixHex(a, b, t) {
  const pa = hexToRgb(a);
  const pb = hexToRgb(b);
  const c = pa.map((v, i) => Math.round(lerp(v, pb[i], clamp(t, 0, 1))));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}
export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function hexToRgbF(hex) {
  const [r, g, b] = hexToRgb(hex);
  return [r / 255, g / 255, b / 255];
}

/* --------------------------- Load burst lab --------------------------- */
export function simulateLoadBurst({ params, scenario = 'city', horizon = 60, baseDuty = 1, burstCurrent = 0.6, burstDuration = 1.2, burstInterval = 10, startV = V_LIM.INITIAL }) {
  const dt = 0.05;
  const samples = [];
  let V = startV;
  let minV = V;
  let brownout = false;
  const burstTimes = [];
  for (let t = burstInterval; t < horizon; t += burstInterval) burstTimes.push(t);
  for (let t = 0; t <= horizon + 1e-9; t += dt) {
    const reg = scenario;
    const P_h = scenarioHarvestPower(reg, params);
    const inBurst = burstTimes.some((bt) => t >= bt && t < bt + burstDuration);
    const duty = policyDuty('adaptive', V, P_h, params);
    const baseP = loadPowerFor(duty * baseDuty, params);
    const burstP = inBurst ? (burstCurrent * 3.3) / REG_EFF : 0;
    const loadP = baseP + burstP;
    const I = loadP / REG_EFF / Math.max(V, 1.2);
    const vTerm = V - I * params.esr;
    const leak = leakagePower(V, params.temperature);
    const net = P_h - loadP - I * I * params.esr - leak;
    V = clamp(V + (net / (params.capacitance * Math.max(V, 0.6))) * dt, 0.04, V_LIM.MAX);
    if (vTerm < minV) minV = vTerm;
    if (vTerm < V_LIM.CUTOFF) brownout = true;
    samples.push({ t, v: V, vTerm, current: I, loadP, harvest: P_h, burst: inBurst ? 1 : 0, duty });
  }
  return {
    samples, minV, brownout, burstTimes,
    peakCurrent: Math.max(...samples.map((s) => s.current)),
    peakPower: Math.max(...samples.map((s) => s.loadP)),
    finalV: V,
    brownoutProb: clamp(1 - (minV - V_LIM.CUTOFF + 0.25) / 0.6, 0, 1),
  };
}

/* ------------------------- Scenario comparison ------------------------ */
export const COMPARE_CONDITIONS = [
  { id: 'highway', label: 'Highway', scenario: 'highway', temp: null, burst: false, color: PALETTE.electric },
  { id: 'city', label: 'City', scenario: 'city', temp: null, burst: false, color: PALETTE.champagne },
  { id: 'rough', label: 'Rough road', scenario: 'rough', temp: null, burst: false, color: PALETTE.amber },
  { id: 'idle', label: 'Engine idle', scenario: 'idle', temp: null, burst: false, color: PALETTE.muted },
  { id: 'stop', label: 'Complete stop', scenario: 'stop', temp: null, burst: false, color: PALETTE.coral },
  { id: 'hot', label: 'High temp 65 °C', scenario: 'city', temp: 65, burst: false, color: PALETTE.coral },
  { id: 'cold', label: 'Low temp 5 °C', scenario: 'city', temp: 5, burst: false, color: PALETTE.gold },
  { id: 'burst', label: 'Sudden load burst', scenario: 'city', temp: null, burst: true, color: PALETTE.amber },
];

export function compareScenarios(params, horizon = 180) {
  return COMPARE_CONDITIONS.map((cond) => {
    const P = { ...params, ...(cond.temp !== null ? { temperature: cond.temp } : {}) };
    const sc = SCENARIOS[cond.scenario];
    const dt = 1;
    let V = V_LIM.INITIAL;
    let minV = V;
    let harvestE = 0;
    let consumedE = 0;
    let dutySum = 0;
    const traj = [];
    let stuck = 0;
    let dusk = 0;
    for (let t = 0; t <= horizon; t += dt) {
      let P_h = scenarioHarvestPower(cond.scenario, P);
      if (cond.temp !== null) P_h *= 0.9; // hot/cold ambient affects auxiliary and coupling
      let burstFactor = 0;
      if (cond.burst) {
        dusk += dt;
        if (dusk >= 14) {
          dusk = 0;
          stuck = 1.4;
        }
        if (stuck > 0) {
          burstFactor = 0.95 / Math.max(loadPowerFor(1, P), 1e-6);
          stuck -= dt;
        }
      }
      const duty = policyDuty('adaptive', V, P_h, P);
      burstFactor = burstFactor ? 0.95 / Math.max(loadPowerFor(1, P), 1e-6) : 0;
      V = stepVoltage(V, P_h, duty + burstFactor, P, dt);
      if (V < minV) minV = V;
      harvestE += P_h * dt;
      consumedE += loadPowerFor(duty + burstFactor, P) * dt;
      dutySum += duty;
      if (t % 3 === 0) traj.push({ t, v: V });
    }
    const survived = minV >= V_LIM.CUTOFF;
    return {
      ...cond,
      traj,
      minV,
      finalV: V,
      harvestE,
      consumedE,
      avgDuty: dutySum / (horizon / dt + 1),
      brownout: !survived,
      survival: clamp((minV - V_LIM.CUTOFF + 0.35) / 0.8, 0, 1),
    };
  });
}

/* ------------------------ Spectrum & waveform ------------------------- */
export function computeSpectrum({ seed = 1, aRms = 1, fDom = 5, bins = 48, fMax = 26 }) {
  const rng = mulberry32(seed);
  const out = [];
  const peak = clamp(aRms * 0.5, 0.05, 1.4);
  const harmonics = [
    { f: fDom, a: peak, w: 0.42 },
    { f: fDom * 2.02, a: peak * 0.42, w: 0.3 },
    { f: fDom * 0.5, a: peak * 0.32, w: 0.34 },
    { f: 2.1, a: peak * 0.18, w: 0.7 },
    { f: 11.5, a: peak * 0.12, w: 0.9 },
  ];
  for (let i = 0; i < bins; i++) {
    const f = ((i + 0.5) / bins) * fMax;
    let a = 0.025 + rng() * 0.035;
    harmonics.forEach((h) => {
      a += h.a * Math.exp(-Math.pow((f - h.f) / h.w, 2) / 2);
    });
    out.push({ f, a: clamp(a, 0.01, 1.6) });
  }
  return out;
}

export function generateWaveform({ seed = 1, n = 160, aRms = 1, fDom = 5, dt = 0.05 }) {
  const rng = mulberry32(seed);
  const amp = aRms * 1.414 * 1.6;
  const arr = [];
  for (let i = 0; i < n; i++) {
    const t = i * dt;
    const y = amp * (0.62 * Math.sin(2 * Math.PI * fDom * t) + 0.2 * Math.sin(2 * Math.PI * fDom * 2.1 * t + 0.7) + 0.22 * gauss(rng));
    arr.push({ t, y });
  }
  return arr;
}

/* Frequency spectrum of an uploaded dataset's acceleration samples (amplitude vs frequency). */
export function datasetSpectrum(values, fs = 50, bins = 24, fMax = 25) {
  const arr = (values || []).filter((v) => Number.isFinite(v));
  if (arr.length < 8) return [];
  const n = Math.min(128, arr.length);
  const seg = arr.slice(0, n);
  const mean = seg.reduce((s, x) => s + x, 0) / n;
  const rate = fs && fs > 0 ? fs : 50;
  const out = [];
  for (let b = 0; b < bins; b++) {
    const f = ((b + 0.5) / bins) * fMax;
    let re = 0;
    let im = 0;
    for (let i = 0; i < n; i++) {
      const ang = (2 * Math.PI * f * i) / rate;
      const x = seg[i] - mean;
      re += x * Math.cos(ang);
      im -= x * Math.sin(ang);
    }
    out.push({ f, a: (2 * Math.sqrt(re * re + im * im)) / n });
  }
  return out;
}

/* ------------------------------ CSV tools ----------------------------- */
export function parseCSV(text) {
  const clean = String(text || '').replace(/^\uFEFF/, '').trim();
  if (!clean) return { ok: false, error: 'Empty file' };
  const lines = clean.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return { ok: false, error: 'Need a header and at least one data row' };
  const first = lines[0];
  const counts = [
    { d: ',', n: (first.match(/,/g) || []).length },
    { d: ';', n: (first.match(/;/g) || []).length },
    { d: '\t', n: (first.match(/\t/g) || []).length },
  ].sort((a, b) => b.n - a.n);
  const delim = counts[0].n > 0 ? counts[0].d : ',';
  const splitLine = (line) => line.split(delim).map((c) => c.trim().replace(/^"|"$/g, ''));
  const raw = lines.map(splitLine);
  const firstRowNumeric = raw[0].every((c) => c !== '' && !Number.isNaN(Number(c)));
  const headers = firstRowNumeric ? raw[0].map((_, i) => `col_${i + 1}`) : raw[0];
  const rows = firstRowNumeric ? raw : raw.slice(1);
  const colCount = Math.max(...rows.map((r) => r.length));
  while (headers.length < colCount) headers.push(`col_${headers.length + 1}`);
  const columns = headers.map((name, idx) => {
    let numeric = 0;
    let missing = 0;
    const values = [];
    rows.forEach((r) => {
      const cell = r[idx];
      if (cell === undefined || cell === '' || cell.toLowerCase() === 'nan' || cell.toLowerCase() === 'null') {
        missing++;
        values.push(null);
      } else if (!Number.isNaN(Number(cell))) {
        numeric++;
        values.push(Number(cell));
      } else {
        values.push(null);
      }
    });
    return { name, index: idx, numericFraction: numeric / Math.max(1, rows.length), missing, values };
  });
  const totalMissing = columns.reduce((a, c) => a + c.missing, 0);
  return {
    ok: true,
    delimiter: delim === '\t' ? 'TAB' : delim,
    headers,
    columns,
    rowCount: rows.length,
    preview: rows.slice(0, 8),
    totalMissing,
    rawRows: rows,
  };
}

export function guessMapping(parsed) {
  const pick = (words, numericOnly = true) => {
    const c = parsed.columns.find((col) => numericOnly && col.numericFraction > 0.6 && words.some((w) => col.name.toLowerCase().includes(w)));
    return c ? c.index : -1;
  };
  let timeIdx = pick(['time', 'timestamp', 't_', 'sec', 'ms'], true);
  if (timeIdx < 0 && parsed.columns[0]?.numericFraction > 0.7) timeIdx = 0;
  let accelIdx = pick(['acc', 'ax', 'vib', 'rms', 'a_'], true);
  if (accelIdx < 0) accelIdx = parsed.columns.find((c) => c.numericFraction > 0.7 && c.index !== timeIdx)?.index ?? -1;
  let voltIdx = pick(['volt', 'vcap', 'v_', 'v'], true);
  if (voltIdx === accelIdx) voltIdx = -1;
  const tempIdx = pick(['temp', 'deg'], true);
  return { time: timeIdx, accel: accelIdx, voltage: voltIdx, temperature: tempIdx };
}

export function analyzeDataset(parsed, mapping) {
  const col = (i) => (i >= 0 ? parsed.columns[i] : null);
  const tCol = col(mapping.time);
  const aCol = col(mapping.accel);
  const vCol = col(mapping.voltage);
  let fs = null;
  if (tCol) {
    const diffs = [];
    for (let i = 1; i < Math.min(tCol.values.length, 400); i++) {
      const a = tCol.values[i];
      const b = tCol.values[i - 1];
      if (a !== null && b !== null && a > b) diffs.push(a - b);
    }
    if (diffs.length) {
      diffs.sort((a, b) => a - b);
      let med = diffs[Math.floor(diffs.length / 2)];
      if (med > 5) med = med / 1000; // assume ms timestamps
      fs = med > 0 ? 1 / med : null;
    }
  }
  const accel = aCol ? aCol.values.filter((v) => v !== null) : [];
  const volt = vCol ? vCol.values.filter((v) => v !== null) : [];
  const rms = accel.length ? Math.sqrt(accel.reduce((s, x) => s + x * x, 0) / accel.length) : 0;
  const peak = accel.length ? Math.max(...accel.map((x) => Math.abs(x))) : 0;

  // Dominant frequency via DFT on up to 256 samples
  let fDom = null;
  if (accel.length > 16 && fs) {
    const n = Math.min(256, accel.length);
    const start = Math.max(0, Math.floor((accel.length - n) / 2));
    const seg = accel.slice(start, start + n);
    const mean = seg.reduce((s, x) => s + x, 0) / n;
    let best = 0;
    let bestK = 0;
    const maxK = Math.min(64, Math.floor(n / 2));
    for (let k = 1; k <= maxK; k++) {
      let re = 0;
      let im = 0;
      for (let i = 0; i < n; i++) {
        const ang = (2 * Math.PI * k * i) / n;
        re += (seg[i] - mean) * Math.cos(ang);
        im -= (seg[i] - mean) * Math.sin(ang);
      }
      const mag = re * re + im * im;
      if (mag > best) {
        best = mag;
        bestK = k;
      }
    }
    fDom = (bestK * fs) / n;
  }

  return {
    fs,
    duration: tCol ? (tCol.values[tCol.values.length - 1] ?? 0) - (tCol.values[0] ?? 0) : null,
    rms,
    peak,
    fDom,
    accelValues: accel.slice(0, 600),
    voltageValues: volt.slice(0, 600),
    missing: parsed.totalMissing,
    rows: parsed.rowCount,
    columns: parsed.columns.length,
  };
}

export function generateSyntheticCSV(seed = 20260417, rows = 420, scenario = 'rough') {
  const rng = mulberry32(seed);
  const sc = SCENARIOS[scenario] || SCENARIOS.rough;
  const fs = 50;
  const lines = ['time_s,accel_mps2,voltage_v,temp_c'];
  let v = 4.2;
  for (let i = 0; i < rows; i++) {
    const t = i / fs;
    const a = sc.amp * 0.72 * Math.sin(2 * Math.PI * sc.freq * t) + 0.3 * sc.amp * gauss(rng) * 0.4 + 0.25 * Math.sin(2 * Math.PI * sc.freq * 2 * t);
    v = clamp(v + (harvestedPower({ aRms: Math.abs(a), freq: sc.freq, coupling: 1, temperature: 35, stiffness: 38000, damping: 1750 }) - 0.22) * 0.03, 2.5, 5);
    lines.push(`${t.toFixed(3)},${a.toFixed(4)},${v.toFixed(3)},${(35 + 2 * Math.sin(t / 8)).toFixed(2)}`);
  }
  return lines.join('\n');
}

/* --------------------------- Quiet stretch ---------------------------- */
export const QUIET_PHASES = [
  { id: 1, title: 'ROUGH ROAD', caption: 'Truck travels on a rough road. Broad-band excitation reaches the suspension.', color: PALETTE.amber, icon: 'road' },
  { id: 2, title: 'SUSPENSION RESPONSE', caption: 'Springs compress and dampers move. Relative displacement drives the harvester.', color: PALETTE.champagne, icon: 'wave' },
  { id: 3, title: 'ENERGY HARVESTED', caption: 'Mechanical power P = F × v is converted by the transducer.', color: PALETTE.gold, icon: 'bolt' },
  { id: 4, title: 'SUPERCAPACITOR CHARGES', caption: 'Rectified current raises the supercapacitor voltage toward 5.0 V.', color: PALETTE.emerald, icon: 'battery' },
  { id: 5, title: 'COMPLETE STOP', caption: 'The truck stops. Road excitation ends.', color: PALETTE.coral, icon: 'stop' },
  { id: 6, title: 'HARVESTING = ZERO', caption: 'Incoming energy flow stops. Incoming particles freeze.', color: PALETTE.coral, icon: 'zero' },
  { id: 7, title: 'ENERGY DECLINES', caption: 'Stored energy falls under sensor load, ESR loss and leakage.', color: PALETTE.amber, icon: 'down' },
  { id: 8, title: 'BROWNOUT RISK RISES', caption: 'Predicted chance of crossing 3.2 V increases.', color: PALETTE.amber, icon: 'alert' },
  { id: 9, title: 'SCHEDULER ACTIVATES', caption: 'Chance-constrained scheduler allocates a safe sensor duty cycle.', color: PALETTE.gold, icon: 'cpu' },
  { id: 10, title: 'DUTY CYCLE REDUCED', caption: 'Sensor duty is cut to protect the 3.3 V rail.', color: PALETTE.electric, icon: 'gauge' },
  { id: 11, title: 'SURVIVAL UPDATED', caption: 'Survival prediction stabilises. The core holds its reserve.', color: PALETTE.emerald, icon: 'shield' },
];

/** Phase thresholds for the quiet-stretch challenge (sim seconds since start). */
export const QUIET_SCHEDULE = {
  driveUntil: 46,
  stopAt: 46,
  phases: [0, 12, 22, 30, 46, 52, 62, 76, 96, 112, 132],
  end: 150,
};

export function quietPhaseAt(elapsed, V, duty) {
  const p = QUIET_SCHEDULE.phases;
  let idx = 0;
  for (let i = 0; i < p.length; i++) if (elapsed >= p[i]) idx = i;
  return Math.min(11, idx + 1);
}

/* --------------------------- Export helpers --------------------------- */
export function makeAuditRecord({ params, scenario, scheduler, live, label = 'SNAPSHOT' }) {
  const idBase = `${params.seed}|${scenario}|${scheduler}|${params.capacitance}|${params.coupling}|${params.temperature}`;
  const simId = `VQ-${(hashSeed(idBase) >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
  return {
    simId,
    label,
    createdAt: new Date().toISOString(),
    seed: params.seed,
    scenario,
    scenarioLabel: SCENARIOS[scenario]?.label ?? scenario,
    scheduler,
    dataSource: 'SIMULATED (seeded twin kernel)',
    modelTier: 'Tier 2 modelled digital twin',
    params: { ...params },
    outputs: {
      voltage: round(live.V, 3),
      terminalVoltage: round(live.vTerm, 3),
      storedEnergyJ: round(storedEnergy(params.capacitance, live.V), 2),
      harvestedPowerW: round(live.harvest, 4),
      loadPowerW: round(live.load, 4),
      harvestEfficiencyPct: round(efficiencyOf(live.harvest, live.aRms, params.coupling), 1),
      accelRms: round(live.aRms, 3),
      dominantFreqHz: round(live.fDom, 2),
      regime: live.regime,
      regimeConfidence: round(live.regimeConf, 3),
      sensorDuty: round(live.duty, 3),
      survivalProbability: round(live.survival, 4),
      brownoutRisk: round(live.brownoutRisk, 4),
      simTimeS: round(live.t, 1),
    },
  };
}

export function downloadFile(name, content, type = 'application/json') {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/* ------------------------------ Formatting ---------------------------- */
export function fmt(v, d = 2) {
  if (v === null || v === undefined || Number.isNaN(v)) return '—';
  return Number(v).toFixed(d);
}
export function fmtClock(t) {
  const s = Math.max(0, Math.floor(t));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}
export function normalize(arr) {
  if (!arr.length) return arr;
  const lo = Math.min(...arr);
  const hi = Math.max(...arr);
  const r = hi - lo || 1;
  return arr.map((x) => (x - lo) / r);
}
