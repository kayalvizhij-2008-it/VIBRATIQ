import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import * as E from '../engine/simulation.js';
import {
  COMPONENT_LIST, findComponent, PAGES, GLOSSARY, LAB_PARAMS,
} from '../data/content.js';

const SimulationContext = createContext(null);
export const useSim = () => useContext(SimulationContext);

const HISTORY_MAX = 600;
const HISTORY_DT = 0.5;
const STEP_H = 0.05;

function snapshotFromLive(live) {
  return {
    t: live.t,
    V: live.V,
    vTerm: live.vTerm,
    ghost: { ...live.ghost },
    harvest: live.harvest,
    load: live.load,
    duty: live.duty,
    aInst: live.aInst,
    aRms: live.aRms,
    aPeak: live.aPeak,
    fDom: live.fDom,
    disp: live.disp,
    dispNorm: live.dispNorm,
    regime: live.regime,
    regimeConf: live.regimeConf,
    regimeProbs: { ...live.regimeProbs },
    brownoutRisk: live.brownoutRisk,
    survival: live.survival,
    shock: live.shock,
    shockCount: live.shockCount,
    impulse: live.impulse,
    burst: live.burst,
    leak: live.leak,
    I: live.I,
    brownoutEvents: live.brownoutEvents,
    energyHarvested: live.energyHarvested,
    energyConsumed: live.energyConsumed,
    wheelPhase: live.wheelPhase,
    roadOffset: live.roadOffset,
    scenario: live.scenario,
  };
}

function historyEntry(live) {
  return {
    t: live.t,
    v: live.V,
    vTerm: live.vTerm,
    harvest: live.harvest,
    load: live.load,
    duty: live.duty,
    aRms: live.aRms,
    aPeak: live.aPeak,
    fDom: live.fDom,
    risk: live.brownoutRisk,
    survival: live.survival,
    regime: live.regime,
    gFixed: live.ghost.fixed,
    gHyst: live.ghost.hysteresis,
    gAdapt: live.ghost.adaptive,
  };
}

const SIGNAL_LABELS = {
  risk: 'Elevated brownout risk',
  lowV: 'Reserve is declining',
  critV: '3.3 V rail near drop-out',
  thermal: 'Temperature warning',
  scheduler: 'Scheduler recommendation',
  quiet: 'Quiet stretch entered',
  energyLow: 'Low energy availability',
};

export function SimulationProvider({ children }) {
  /* ------------------------------ State ------------------------------ */
  const [params, setParams] = useState(E.DEFAULT_PARAMS);
  const [ui, setUi] = useState(E.DEFAULT_UI);
  const [running, setRunning] = useState(true);
  const [rate, setRate] = useState(4);
  const [replaying, setReplaying] = useState(false);
  const [challenge, setChallenge] = useState({ active: false, completed: false, result: null });
  const [snap, setSnap] = useState(() => snapshotFromLive(E.createLive(E.DEFAULT_PARAMS, E.DEFAULT_UI.scenario)));
  const [history, setHistory] = useState([]);
  const [selectedComponent, setSelectedComponent] = useState(null);
  const [camera, setCamera] = useState({ preset: 'full', nonce: 0 });
  const [notifications, setNotifications] = useState([]);
  const [audit, setAudit] = useState([]);
  const [dataset, setDataset] = useState(null);
  const [hil, setHil] = useState({
    status: 'disconnected', mode: 'simulation', message: 'No hardware connected — simulation mode',
    sampleRate: 50, incoming: [], portLabel: null, error: null, bytes: 0, lines: 0,
  });
  const [page, setPageState] = useState('command');

  /* ------------------------------- Refs ------------------------------- */
  const liveRef = useRef(null);
  if (!liveRef.current) liveRef.current = E.createLive(E.DEFAULT_PARAMS, E.DEFAULT_UI.scenario);
  const historyRef = useRef([]);
  const histAccRef = useRef(0);
  const histDirtyRef = useRef(false);
  const paramsRef = useRef(params);
  const uiRef = useRef(ui);
  const runningRef = useRef(running);
  const rateRef = useRef(rate);
  const scenarioRef = useRef(ui.scenario);
  const schedulerRef = useRef(ui.scheduler);
  const replayRef = useRef(false);
  const replayTargetRef = useRef(0);
  const challengeActiveRef = useRef(false);
  const alertRef = useRef({});
  const hilRef = useRef(hil);
  const datasetRef = useRef(dataset);
  const portRef = useRef(null);
  const readerRef = useRef(null);
  const hilActiveRef = useRef(false);
  const hilTimerRef = useRef(null);
  const initRef = useRef(false);

  paramsRef.current = params;
  uiRef.current = ui;
  runningRef.current = running;
  rateRef.current = rate;
  scenarioRef.current = ui.scenario;
  schedulerRef.current = ui.scheduler;
  hilRef.current = hil;
  datasetRef.current = dataset;

  /* --------------------------- Notifications -------------------------- */
  const pushNotification = useCallback((level, title, body, pageId = null) => {
    setNotifications((prev) => {
      const n = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        time: Date.now(), level, title, body, page: pageId, read: false,
      };
      return [n, ...prev].slice(0, 40);
    });
  }, []);

  const markAllRead = useCallback(() => setNotifications((prev) => prev.map((n) => ({ ...n, read: true }))), []);
  const clearNotifications = useCallback(() => setNotifications([]), []);
  const dismissNotification = useCallback((id) => setNotifications((prev) => prev.filter((n) => n.id !== id)), []);

  const addAuditRecord = useCallback((label) => {
    const rec = E.makeAuditRecord({
      params: paramsRef.current,
      scenario: scenarioRef.current,
      scheduler: schedulerRef.current,
      live: liveRef.current,
      label,
    });
    setAudit((prev) => [rec, ...prev].slice(0, 30));
    return rec;
  }, []);

  /* ----------------------------- Actions ------------------------------ */
  const setPage = useCallback((id) => {
    setPageState(id);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }, []);

  const updateUi = useCallback((patch) => {
    setUi((prev) => {
      const next = { ...prev, ...patch };
      if (patch.quality && typeof localStorage !== 'undefined') {
        try { localStorage.setItem('vq_quality', patch.quality); } catch (e) { /* ignore */ }
      }
      return next;
    });
  }, []);

  const setScenario = useCallback((id) => {
    scenarioRef.current = id;
    setUi((prev) => ({ ...prev, scenario: id }));
    const sc = E.SCENARIOS[id];
    if (sc) pushNotification('info', `Scenario: ${sc.label}`, sc.desc, 'simulation');
  }, [pushNotification]);

  const setScheduler = useCallback((policy) => {
    schedulerRef.current = policy;
    setUi((prev) => ({ ...prev, scheduler: policy }));
    pushNotification('gold', `Scheduler policy: ${policy.toUpperCase()}`, policy === 'adaptive'
      ? 'Chance-constrained duty control is now driving the twin.'
      : policy === 'hysteresis' ? 'Threshold-based duty steps are now driving the twin.' : 'Fixed full duty is now driving the twin.', 'simulation');
  }, [pushNotification]);

  const resetSim = useCallback((opts = {}) => {
    const fresh = E.createLive(paramsRef.current, scenarioRef.current);
    fresh.scenario = scenarioRef.current;
    liveRef.current = fresh;
    historyRef.current = [];
    histAccRef.current = 0;
    histDirtyRef.current = false;
    replayRef.current = false;
    setReplaying(false);
    challengeActiveRef.current = false;
    setChallenge({ active: false, completed: false, result: null });
    alertRef.current = {};
    setHistory([]);
    setSnap(snapshotFromLive(fresh));
    setRunning(true);
    if (!opts.silent) {
      pushNotification('info', 'Simulation reset', 'Seeded run restarted from 4.65 V with identical starting conditions.', 'simulation');
    }
  }, [pushNotification]);

  const updateParams = useCallback((patch) => {
    if (patch.seed !== undefined) {
      const nextParams = { ...paramsRef.current, ...patch };
      paramsRef.current = nextParams;
      setParams(nextParams);
      const fresh = E.createLive(nextParams, scenarioRef.current);
      liveRef.current = fresh;
      historyRef.current = [];
      histAccRef.current = 0;
      setHistory([]);
      setSnap(snapshotFromLive(fresh));
      return;
    }
    setParams((prev) => ({ ...prev, ...patch }));
  }, []);

  const toggleRun = useCallback(() => setRunning((r) => !r), []);

  const replay = useCallback(() => {
    const target = liveRef.current.t;
    const fresh = E.createLive(paramsRef.current, scenarioRef.current);
    liveRef.current = fresh;
    historyRef.current = [];
    histAccRef.current = 0;
    histDirtyRef.current = false;
    setHistory([]);
    setSnap(snapshotFromLive(fresh));
    replayTargetRef.current = Math.max(6, target);
    replayRef.current = true;
    setReplaying(true);
    challengeActiveRef.current = false;
    setChallenge((c) => (c.active ? { active: false, completed: false, result: null } : c));
    setRunning(true);
    pushNotification('info', 'Replay started', 'Re-running the seeded simulation with the same seed, parameters and scenario.', 'simulation');
  }, [pushNotification]);

  /* Deterministic scrub: re-run the fixed-step kernel from t = 0 to the target time with the current
     parameters, scheduler and scenario, and rebuild history on the way. Same seed gives the same state. */
  const scrubTo = useCallback((targetT) => {
    const P = paramsRef.current;
    const sc = scenarioRef.current;
    const policy = schedulerRef.current;
    const target = E.clamp(Number(targetT) || 0, 0, 1200);
    const fresh = E.createLive(P, sc);
    fresh.scenario = sc;
    const steps = Math.round(target / STEP_H);
    const rebuild = [];
    let acc = 0;
    for (let i = 0; i < steps; i++) {
      E.stepLive(fresh, P, sc, policy, STEP_H);
      acc += STEP_H;
      if (acc >= HISTORY_DT) { acc = 0; rebuild.push(historyEntry(fresh)); }
    }
    liveRef.current = fresh;
    historyRef.current = rebuild.slice(-HISTORY_MAX);
    histAccRef.current = acc;
    histDirtyRef.current = false;
    replayRef.current = false;
    setReplaying(false);
    setHistory(historyRef.current.slice());
    setSnap(snapshotFromLive(fresh));
  }, []);

  const setCameraPreset = useCallback((preset) => {
    setCamera((c) => ({ preset, nonce: c.nonce + 1 }));
  }, []);

  const selectComponent = useCallback((id) => {
    setSelectedComponent(id);
    const comp = findComponent(id);
    if (comp) setCamera((c) => ({ preset: comp.camera, nonce: c.nonce + 1 }));
  }, []);

  const clearSelection = useCallback(() => setSelectedComponent(null), []);

  /* --------------------------- Trigger burst -------------------------- */
  const triggerBurst = useCallback((current = 0.9, duration = 1.2) => {
    const live = liveRef.current;
    live.burstExtra = (current * 3.3) / E.REG_EFF;
    live.burstTimer = duration;
    live.burstTotal = duration;
    pushNotification('warn', 'Load burst injected', `+${((current * 3.3) / E.REG_EFF).toFixed(2)} W communication burst for ${duration.toFixed(1)} s. Watch terminal voltage sag.`, 'burst');
  }, [pushNotification]);

  /* ------------------------ Quiet-stretch challenge ------------------- */
  const startChallenge = useCallback(() => {
    const fresh = E.createLive(paramsRef.current, 'rough');
    fresh.scenario = 'rough';
    liveRef.current = fresh;
    historyRef.current = [];
    histAccRef.current = 0;
    histDirtyRef.current = false;
    replayRef.current = false;
    setReplaying(false);
    scenarioRef.current = 'rough';
    schedulerRef.current = 'adaptive';
    setUi((prev) => ({ ...prev, scenario: 'rough', scheduler: 'adaptive' }));
    setHistory([]);
    setSnap(snapshotFromLive(fresh));
    challengeActiveRef.current = true;
    setChallenge({ active: true, completed: false, result: null });
    setRate(5);
    setRunning(true);
    alertRef.current = {};
    pushNotification('info', 'Quiet-stretch challenge started', 'Rough road charges the bank, then the truck stops. The scheduler must protect the 3.3 V rail.', 'quiet');
  }, [pushNotification]);

  const exitChallenge = useCallback(() => {
    challengeActiveRef.current = false;
    setChallenge({ active: false, completed: false, result: null });
    scenarioRef.current = 'rough';
    setUi((prev) => ({ ...prev, scenario: 'rough' }));
    setRunning(true);
  }, []);

  /* ------------------------------ Exports ----------------------------- */
  const exportJSON = useCallback(() => {
    const rec = addAuditRecord('JSON EXPORT');
    const payload = {
      ...rec,
      provenance: {
        classification: 'SIMULATED — Tier 2 modelled digital twin',
        engine: 'VIBRATIQ seeded kernel (fixed-step 0.05 s, mulberry32)',
        datasetSource: datasetRef.current ? (datasetRef.current.synthetic ? 'SYNTHETIC DATASET' : 'REAL INPUT DATA (uploaded CSV, not used for calibration)') : 'SIMULATED',
        notice: 'Modelled outputs. Not physical measurements. Not experimentally validated.',
      },
      ghostPolicies: { fixed: rec.outputs.voltage, note: 'See history columns ghost_* for parallel policies' },
      history: historyRef.current,
    };
    E.downloadFile(`vibratiq-${rec.simId}.json`, JSON.stringify(payload, null, 2), 'application/json');
    pushNotification('success', 'JSON export downloaded', `${rec.simId}.json — simulated outputs, parameters, seed and history.`, 'audit');
    return rec;
  }, [addAuditRecord, pushNotification]);

  const exportCSV = useCallback(() => {
    const rec = addAuditRecord('CSV EXPORT');
    const header = 't_s,v_cap_v,v_term_v,harvest_w,load_w,sensor_duty,accel_rms_mps2,accel_peak_mps2,freq_hz,brownout_risk,survival,ghost_fixed_v,ghost_hysteresis_v,ghost_adaptive_v';
    let rows = historyRef.current;
    if (!rows.length) rows = [historyEntry(liveRef.current)];
    const lines = rows.map((h) => [
      h.t.toFixed(2), h.v.toFixed(4), h.vTerm.toFixed(4), h.harvest.toFixed(4), h.load.toFixed(4), h.duty.toFixed(3),
      h.aRms.toFixed(3), h.aPeak.toFixed(3), h.fDom.toFixed(3), h.risk.toFixed(4), h.survival.toFixed(4),
      h.gFixed.toFixed(4), h.gHyst.toFixed(4), h.gAdapt.toFixed(4),
    ].join(','));
    E.downloadFile(`vibratiq-${rec.simId}.csv`, [header, ...lines].join('\n'), 'text/csv');
    pushNotification('success', 'CSV export downloaded', `${rec.simId}.csv — ${lines.length} simulated rows.`, 'audit');
    return rec;
  }, [addAuditRecord, pushNotification]);

  /* ------------------------------ Dataset ----------------------------- */
  const loadDataset = useCallback((name, text) => {
    const parsed = E.parseCSV(text);
    if (!parsed.ok) {
      setDataset({ name, error: parsed.error, parsed: null, mapping: null, analysis: null, synthetic: false, uploadedAt: Date.now(), size: text.length });
      pushNotification('warn', 'Dataset upload failed', `${name}: ${parsed.error}`, 'dataset');
      return false;
    }
    const mapping = E.guessMapping(parsed);
    const analysis = E.analyzeDataset(parsed, mapping);
    setDataset({ name, size: text.length, parsed, mapping, analysis, synthetic: false, uploadedAt: Date.now(), error: null });
    pushNotification('success', 'Dataset loaded — REAL INPUT DATA', `${name}: ${parsed.rowCount} rows · ${parsed.columns.length} columns · ${parsed.totalMissing} missing values.`, 'dataset');
    return true;
  }, [pushNotification]);

  const setMapping = useCallback((patch) => {
    setDataset((ds) => {
      if (!ds || !ds.parsed) return ds;
      const mapping = { ...ds.mapping, ...patch };
      return { ...ds, mapping, analysis: E.analyzeDataset(ds.parsed, mapping) };
    });
  }, []);

  const generateSynthetic = useCallback((scenario = 'rough') => {
    const seed = paramsRef.current.seed;
    const csv = E.generateSyntheticCSV(seed, 480, scenario);
    const parsed = E.parseCSV(csv);
    const mapping = E.guessMapping(parsed);
    setDataset({
      name: `synthetic_${scenario}_seed${seed}.csv`, size: csv.length, parsed, mapping,
      analysis: E.analyzeDataset(parsed, mapping), synthetic: true, uploadedAt: Date.now(), error: null,
    });
    pushNotification('success', 'Synthetic dataset generated', `Seeded with ${seed}. Labelled SYNTHETIC — not real input data.`, 'dataset');
  }, [pushNotification]);

  const clearDataset = useCallback(() => setDataset(null), []);

  /* ------------------------------- HIL -------------------------------- */
  const connectHardware = useCallback(async () => {
    if (hilRef.current.status === 'connected' || hilRef.current.status === 'requesting') return;
    if (typeof navigator === 'undefined' || !('serial' in navigator)) {
      setHil((h) => ({
        ...h, status: 'unsupported', mode: 'hardware', error: 'Web Serial API is not available in this browser (use Chrome or Edge on desktop).',
        message: 'HARDWARE NOT CONNECTED — Web Serial unavailable',
      }));
      pushNotification('warn', 'HIL: Web Serial unavailable', 'This browser has no Web Serial API. CSV replay stays available and is labelled as CSV, not hardware.', 'hil');
      return;
    }
    try {
      if (hilTimerRef.current) { clearInterval(hilTimerRef.current); hilTimerRef.current = null; }
      setHil((h) => ({ ...h, status: 'requesting', error: null, message: 'Select a serial port in the browser dialog…' }));
      const port = await navigator.serial.requestPort();
      await port.open({ baudRate: 115200 });
      portRef.current = port;
      hilActiveRef.current = true;
      setHil((h) => ({
        ...h, status: 'connected', mode: 'hardware', portLabel: 'Serial port · 115200 baud', error: null,
        message: 'HARDWARE CONNECTED — reading serial CSV lines', incoming: [], bytes: 0, lines: 0,
      }));
      pushNotification('success', 'HIL serial port opened', 'Incoming lines are parsed as t,accel,voltage. Status shows CONNECTED only while the port is open.', 'hil');
      // Read loop
      (async () => {
        try {
          const reader = port.readable.getReader();
          readerRef.current = reader;
          const decoder = new TextDecoder();
          let buffer = '';
          while (hilActiveRef.current) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split(/\r?\n/);
            buffer = lines.pop() || '';
            let count = 0;
            const parsedLines = [];
            lines.forEach((line) => {
              const parts = line.split(',');
              if (parts.length >= 2) {
                const a = Number(parts[1]);
                const v = parts[2] !== undefined && parts[2] !== '' ? Number(parts[2]) : null;
                if (!Number.isNaN(a)) { parsedLines.push({ t: performance.now() / 1000, a, v: Number.isNaN(v) ? null : v, src: 'serial' }); count++; }
              }
            });
            if (parsedLines.length) {
              setHil((h) => ({
                ...h,
                incoming: [...h.incoming, ...parsedLines].slice(-90),
                bytes: h.bytes + (value?.byteLength || 0),
                lines: h.lines + count,
              }));
            }
          }
          try { reader.releaseLock(); } catch (e) { /* ignore */ }
          readerRef.current = null;
        } catch (err) {
          if (hilActiveRef.current) {
            setHil((h) => ({ ...h, status: 'error', error: err?.message || 'Serial read error', message: 'Serial link lost — NOT CONNECTED' }));
          }
        }
      })();
    } catch (err) {
      setHil((h) => ({
        ...h, status: 'disconnected', mode: 'simulation', error: err?.message || 'Port request cancelled',
        message: 'NO HARDWARE CONNECTED — SIMULATION MODE',
      }));
      pushNotification('info', 'HIL connection not opened', err?.message || 'No port was selected. The interface stays in simulation mode.', 'hil');
    }
  }, [pushNotification]);

  const disconnectHardware = useCallback(async () => {
    hilActiveRef.current = false;
    try { if (readerRef.current) await readerRef.current.cancel(); } catch (e) { /* ignore */ }
    try { if (readerRef.current) readerRef.current.releaseLock(); } catch (e) { /* ignore */ }
    readerRef.current = null;
    try { if (portRef.current) await portRef.current.close(); } catch (e) { /* ignore */ }
    portRef.current = null;
    if (hilTimerRef.current) { clearInterval(hilTimerRef.current); hilTimerRef.current = null; }
    setHil((h) => ({ ...h, status: 'disconnected', mode: 'simulation', portLabel: null, error: null, message: 'NO HARDWARE CONNECTED — SIMULATION MODE' }));
    pushNotification('info', 'HIL disconnected', 'No hardware is connected. The interface is back in simulation mode.', 'hil');
  }, [pushNotification]);

  const hilReplayCSV = useCallback(() => {
    if (hilRef.current.status === 'connected') {
      pushNotification('warn', 'Disconnect hardware first', 'A serial port is open. Close it before starting a CSV replay.', 'hil');
      return;
    }
    let samples = [];
    const ds = datasetRef.current;
    let sourceName = 'synthetic CSV';
    if (ds?.analysis?.accelValues?.length) {
      const a = ds.analysis.accelValues;
      const v = ds.analysis.voltageValues || [];
      samples = a.slice(0, 140).map((x, i) => ({ a: x, v: v[i] ?? null }));
      sourceName = ds.name;
    } else {
      const csv = E.generateSyntheticCSV(paramsRef.current.seed + 99, 220, scenarioRef.current === 'stop' ? 'city' : scenarioRef.current);
      const parsed = E.parseCSV(csv);
      const mapping = E.guessMapping(parsed);
      const an = E.analyzeDataset(parsed, mapping);
      samples = an.accelValues.slice(0, 140).map((x, i) => ({ a: x, v: an.voltageValues[i] ?? null }));
    }
    if (hilTimerRef.current) clearInterval(hilTimerRef.current);
    hilActiveRef.current = false;
    let i = 0;
    setHil((h) => ({
      ...h, status: 'replaying', mode: 'csv', incoming: [], error: null, portLabel: null,
      message: `CSV replay: ${sourceName} — not hardware`,
    }));
    hilTimerRef.current = setInterval(() => {
      if (i >= samples.length) {
        clearInterval(hilTimerRef.current);
        hilTimerRef.current = null;
        setHil((h) => ({ ...h, status: 'csv-complete', message: 'CSV replay complete — NOT HARDWARE' }));
        return;
      }
      const s = samples[i++];
      setHil((h) => ({ ...h, incoming: [...h.incoming, { t: i / 50, a: s.a, v: s.v, src: 'csv' }].slice(-90), lines: i }));
    }, 40);
  }, [pushNotification]);

  /* ---------------------------- Live engine loop ---------------------- */
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let lastSnap = 0;
    let acc = 0;

    const alertOnce = (key, cond, level, title, body, pageId, cooldown = 60000) => {
      if (!cond) return;
      const now = performance.now();
      if (now - (alertRef.current[key] ?? -1e12) > cooldown) {
        alertRef.current[key] = now;
        pushNotification(level, title, body, pageId);
      }
    };

    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const realDt = Math.min(0.08, (now - last) / 1000);
      last = now;
      const live = liveRef.current;
      if (runningRef.current) {
        acc += realDt * rateRef.current;
        let steps = 0;
        while (acc >= STEP_H && steps < 80) {
          E.stepLive(live, paramsRef.current, scenarioRef.current, schedulerRef.current, STEP_H);
          acc -= STEP_H;
          steps++;
          histAccRef.current += STEP_H;
          if (histAccRef.current >= HISTORY_DT) {
            histAccRef.current = 0;
            historyRef.current.push(historyEntry(live));
            if (historyRef.current.length > HISTORY_MAX) historyRef.current.shift();
            histDirtyRef.current = true;
          }
          if (challengeActiveRef.current) {
            if (scenarioRef.current === 'rough' && live.t >= E.QUIET_SCHEDULE.stopAt) {
              scenarioRef.current = 'stop';
              setUi((u) => (u.scenario === 'stop' ? u : { ...u, scenario: 'stop' }));
              pushNotification('critical', 'Truck stopped — harvesting at zero', 'Road excitation ended. Stored energy now supplies the sensor load.', 'quiet');
            }
            if (live.t >= E.QUIET_SCHEDULE.end) {
              challengeActiveRef.current = false;
              const result = {
                finalV: live.V, survival: live.survival, risk: live.brownoutRisk, duty: live.duty,
                duration: live.t, ghost: { ...live.ghost }, harvest: live.harvest,
              };
              const rec = E.makeAuditRecord({
                params: paramsRef.current, scenario: 'stop', scheduler: 'adaptive', live, label: 'QUIET-STRETCH COMPLETE',
              });
              setAudit((prev) => [rec, ...prev].slice(0, 30));
              setRunning(false);
              setChallenge({ active: false, completed: true, result });
              const g = live.ghost;
              pushNotification('success', 'Quiet-stretch challenge complete',
                `VIBRATIQ policy ${live.V.toFixed(2)} V · hysteresis ${g.hysteresis.toFixed(2)} V · fixed duty ${g.fixed.toFixed(2)} V. Brownout risk ${(live.brownoutRisk * 100).toFixed(0)}%.`, 'quiet');
            }
          }
        }
        if (acc > 1) acc = 0;
        if (replayRef.current && live.t >= replayTargetRef.current) {
          replayRef.current = false;
          setReplaying(false);
          pushNotification('success', 'Replay complete', `Seeded replay reached t = ${live.t.toFixed(1)} s with identical conditions.`, 'simulation');
        }
      }

      if (now - lastSnap > 95) {
        lastSnap = now;
        const p = paramsRef.current;
        setSnap(snapshotFromLive(live));
        if (histDirtyRef.current) {
          histDirtyRef.current = false;
          setHistory(historyRef.current.slice());
        }
        // ---- state-driven notifications ----
        const suffix = `Predicted over a ${Math.round(p.horizon)} s horizon.`;
        alertOnce('risk', live.brownoutRisk >= 0.5, 'warn', SIGNAL_LABELS.risk, `Brownout probability reached ${(live.brownoutRisk * 100).toFixed(0)}%. ${suffix}`, 'risk', 45000);
        alertOnce('lowV', live.vTerm < 3.6, 'warn', SIGNAL_LABELS.lowV, `Terminal voltage ${live.vTerm.toFixed(2)} V. The scheduler is reducing duty as reserve falls.`, 'command', 60000);
        alertOnce('critV', live.vTerm < 3.32, 'critical', SIGNAL_LABELS.critV, `Terminal voltage ${live.vTerm.toFixed(2)} V is near the 3.2 V drop-out.`, 'risk', 30000);
        alertOnce('thermal', p.temperature >= 55, 'warn', SIGNAL_LABELS.thermal, `Ambient ${p.temperature.toFixed(0)} °C: leakage rises and harvesting is derated.`, 'thermal', 90000);
        alertOnce('scheduler', live.duty < 0.5 && live.t > 1, 'info', SIGNAL_LABELS.scheduler, `Sensor duty reduced to ${(live.duty * 100).toFixed(0)}% to keep P(brownout) ≤ ε.`, 'quiet', 60000);
        alertOnce('quiet', live.scenario === 'stop' && live.regime === 'stopped' && live.t > 1, 'info', SIGNAL_LABELS.quiet, 'Harvesting is zero. The supercapacitor is carrying the sensor load alone.', 'quiet', 30000);
        alertOnce('energyLow', live.V < 3.5, 'warn', SIGNAL_LABELS.energyLow, `Stored energy is ${E.storedEnergy(p.capacitance, live.V).toFixed(1)} J (${(live.V / E.V_LIM.MAX * 100).toFixed(0)}% of rated voltage).`, 'command', 60000);
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [pushNotification]);

  /* ------------------------------ Cleanup ----------------------------- */
  useEffect(() => {
    if (!initRef.current) {
      initRef.current = true;
      addAuditRecord('SESSION START');
      try {
        const q = localStorage.getItem('vq_quality');
        if (q === 'low' || q === 'medium' || q === 'high') setUi((u) => ({ ...u, quality: q }));
      } catch (e) { /* ignore */ }
    }
    return () => {
      hilActiveRef.current = false;
      if (hilTimerRef.current) clearInterval(hilTimerRef.current);
      try { if (readerRef.current) readerRef.current.cancel(); } catch (e) { /* ignore */ }
      try { if (portRef.current) portRef.current.close(); } catch (e) { /* ignore */ }
    };
  }, [addAuditRecord]);

  /* ------------------------------ Derived ----------------------------- */
  const energyJ = E.storedEnergy(params.capacitance, snap.V);
  const maxEnergyJ = E.storedEnergy(params.capacitance, E.V_LIM.MAX);
  const sp = E.suspensionParams(params);
  const derived = {
    energyJ,
    maxEnergyJ,
    usableJ: E.usableEnergy(params.capacitance, snap.V),
    energyPct: E.clamp((energyJ / Math.max(maxEnergyJ, 1e-6)) * 100, 0, 100),
    reserve: E.clamp((snap.V - E.V_LIM.CUTOFF) / (E.V_LIM.MAX - E.V_LIM.CUTOFF), 0, 1),
    rail: E.railStatus(snap.vTerm),
    regimeInfo: E.REGIMES[snap.regime] || E.REGIMES.idle,
    scenarioInfo: E.SCENARIOS[ui.scenario] || E.SCENARIOS.city,
    color: E.reserveColor(snap.V, snap.brownoutRisk),
    dispMm: snap.disp * 1000,
    zeta: sp.zeta,
    fn: sp.fn,
    efficiency: E.efficiencyOf(snap.harvest, snap.aRms, params.coupling, params.temperature),
    survivalTime: liveRef.current ? liveRef.current.t : 0,
  };

  const dataSource = dataset && !dataset.error
    ? (dataset.synthetic
      ? { label: 'SYNTHETIC DATASET', color: E.PALETTE.amber, detail: dataset.name }
      : { label: 'REAL INPUT DATA', color: E.PALETTE.emerald, detail: dataset.name })
    : { label: 'SIMULATED', color: E.PALETTE.champagne, detail: 'seeded twin kernel' };

  /* ------------------------------- Search ----------------------------- */
  const search = useCallback((q) => {
    const s = String(q || '').trim().toLowerCase();
    if (!s) return [];
    const out = [];
    PAGES.forEach((p) => {
      if (`${p.title} ${p.short} ${p.num} ${p.group}`.toLowerCase().includes(s)) {
        out.push({ type: 'Page', label: p.title, sub: `Module ${p.num}`, page: p.id, color: p.color });
      }
    });
    COMPONENT_LIST.forEach((c) => {
      if (`${c.name} ${c.group} ${c.fn}`.toLowerCase().includes(s)) {
        out.push({ type: 'Component', label: c.name, sub: c.group, component: c.id, color: '#C9764A' });
      }
    });
    Object.values(E.SCENARIOS).forEach((sc) => {
      if (`${sc.label} ${sc.desc} ${sc.id}`.toLowerCase().includes(s)) {
        out.push({ type: 'Scenario', label: sc.label, sub: 'Switch road scenario', scenario: sc.id, color: sc.color });
      }
    });
    Object.values(E.REGIMES).forEach((r) => {
      if (`${r.label} ${r.id}`.toLowerCase().includes(s)) {
        out.push({ type: 'Regime', label: r.label, sub: 'Road regime (HMM)', page: 'road', color: r.color });
      }
    });
    LAB_PARAMS.forEach((p) => {
      if (`${p.label} ${p.key}`.toLowerCase().includes(s)) {
        out.push({ type: 'Parameter', label: p.label, sub: `Energy Lab · ${p.unit}`, page: 'energy', color: '#CFA98A' });
      }
    });
    Object.values(GLOSSARY).forEach((g) => {
      if (`${g.term} ${g.body}`.toLowerCase().includes(s)) {
        out.push({ type: 'Term', label: g.term, sub: 'Engineering glossary', page: 'energy', color: '#A998A8' });
      }
    });
    audit.forEach((a) => {
      if (`${a.simId} ${a.label} ${a.scenarioLabel} ${a.outputs?.regime}`.toLowerCase().includes(s)) {
        out.push({ type: 'Record', label: `${a.simId} · ${a.label}`, sub: `seed ${a.seed} · ${a.scenarioLabel}`, page: 'audit', color: '#EBCFA6' });
      }
    });
    return out.slice(0, 14);
  }, [audit]);

  const unreadCount = notifications.reduce((n, x) => n + (x.read ? 0 : 1), 0);

  const value = {
    // state
    params, ui, running, rate, replaying, challenge, snapshot: snap, history, liveRef, paramsRef,
    derived, dataSource, selectedComponent, camera, notifications, unreadCount, audit,
    dataset, hil, page,
    // actions
    setPage, updateUi, updateParams, setScenario, setScheduler, resetSim, toggleRun, setRunning, setRate,
    replay, scrubTo, setCameraPreset, selectComponent, clearSelection, triggerBurst,
    startChallenge, exitChallenge, exportJSON, exportCSV, addAuditRecord,
    loadDataset, setMapping, generateSynthetic, clearDataset,
    connectHardware, disconnectHardware, hilReplayCSV,
    pushNotification, markAllRead, clearNotifications, dismissNotification,
    search, setSelectedComponent,
  };

  return <SimulationContext.Provider value={value}>{children}</SimulationContext.Provider>;
}
