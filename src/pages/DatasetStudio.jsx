import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Database, Upload, Sparkles, Trash2, FileSpreadsheet, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useSim } from '../state/SimulationContext.jsx';
import { Panel, SectionHeader, DataTag, Badge, MiniStat, Segmented, EmptyState } from '../components/ui.jsx';
import { LineChart, SpectrumChart } from '../components/charts.jsx';
import { PALETTE, datasetSpectrum } from '../engine/simulation.js';

const MAPPING_FIELDS = [
  { key: 'time', label: 'Time column' },
  { key: 'accel', label: 'Acceleration column (m/s²)' },
  { key: 'voltage', label: 'Voltage column (V)' },
  { key: 'temperature', label: 'Temperature column (°C)' },
];

const SYNTH_OPTIONS = [
  { id: 'rough', label: 'Rough' },
  { id: 'city', label: 'City' },
  { id: 'highway', label: 'Highway' },
];

export default function DatasetStudio() {
  const sim = useSim();
  const { dataset } = sim;
  const inputRef = useRef(null);
  const [drag, setDrag] = useState(false);
  const [synthScenario, setSynthScenario] = useState('rough');
  const [uploadError, setUploadError] = useState(null);

  const readFile = async (file) => {
    if (!file) return;
    setUploadError(null);
    try {
      if (file.size > 8 * 1024 * 1024) { setUploadError('File is larger than 8 MB.'); return; }
      const text = await file.text();
      sim.loadDataset(file.name, text);
    } catch (e) {
      setUploadError(e?.message || 'Could not read file.');
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDrag(false);
    const f = e.dataTransfer?.files?.[0];
    if (f) readFile(f);
  };

  const ds = dataset && !dataset.error ? dataset : null;
  const an = ds?.analysis;
  const parsed = ds?.parsed;

  const waveform = useMemo(() => {
    if (!an || !an.accelValues?.length) return [];
    const fs = an.fs && an.fs > 0 ? an.fs : 50;
    return [{ name: 'Acceleration', color: PALETTE.emerald, data: an.accelValues.map((y, i) => ({ x: i / fs, y })), width: 1.5, glow: true }];
  }, [an]);

  const voltageTrace = useMemo(() => {
    if (!an || !an.voltageValues?.length) return [];
    return [{ name: 'Voltage', color: PALETTE.gold, data: an.voltageValues.map((y, i) => ({ x: i, y })), width: 1.5, area: true }];
  }, [an]);

  const spectrum = useMemo(
    () => (an?.accelValues?.length ? datasetSpectrum(an.accelValues, an.fs || 50, 24, 25) : []),
    [an]
  );

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <SectionHeader
        eyebrow="13 · DATASET STUDIO"
        title="Bring your own vibration trace"
        desc="Load a CSV of measured or synthetic vibration data, map its columns and inspect RMS, peak, duration and dominant frequency. Uploaded files are labelled REAL INPUT DATA and never mixed with the seeded simulation kernel."
        right={(
          <>
            {ds ? (ds.synthetic ? <Badge color={PALETTE.amber} dot>SYNTHETIC DATASET</Badge> : <Badge color={PALETTE.emerald} dot>REAL INPUT DATA</Badge>) : <DataTag kind="SIMULATED" />}
          </>
        )}
      />

      <div className="grid gap-4 xl:grid-cols-[340px_1fr]">
        {/* Left: upload + synthetic + mapping */}
        <div className="space-y-4">
          <Panel title="Load a dataset" eyebrow="CSV · COMMA, SEMICOLON OR TAB" ticks right={<Upload size={14} className="text-gold" />}>
            <div
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={onDrop}
              className={`flex flex-col items-center justify-center rounded-xl border border-dashed px-4 py-7 text-center transition-colors ${drag ? 'border-emerald bg-emerald/10' : 'border-champagne/25 bg-obsidian/40'}`}
            >
              <Database size={22} className="mb-2 text-champagne/80" />
              <div className="font-display text-xs font-semibold tracking-wide text-offwhite">DROP A CSV FILE HERE</div>
              <p className="mt-1 text-[10px] leading-relaxed text-muted">First row can be a header. Missing cells are counted. Up to 8 MB.</p>
              <button type="button" className="btn btn-primary mt-3" onClick={() => inputRef.current && inputRef.current.click()}>
                <Upload size={12} /> CHOOSE FILE
              </button>
              <input ref={inputRef} type="file" accept=".csv,.txt,.tsv,text/csv" className="hidden"
                onChange={(e) => { readFile(e.target.files?.[0]); e.target.value = ''; }} />
            </div>
            {(uploadError || dataset?.error) && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-coral/35 bg-coral/10 px-3 py-2 text-[10.5px] text-coral">
                <AlertTriangle size={13} className="mt-0.5 shrink-0" />
                <span>{uploadError || `Upload failed: ${dataset.error}`}</span>
              </div>
            )}
            <div className="mt-3 rounded-lg border border-champagne/12 bg-obsidian/45 px-3 py-2 text-[10px] leading-relaxed text-muted">
              Expected columns (names are only hints, you map them below): <span className="font-mono text-offwhite/80">time_s, accel_mps2, voltage_v, temp_c</span>. Time in seconds; millisecond timestamps are detected.
            </div>
          </Panel>

          <Panel title="Generate synthetic data" eyebrow="SEEDED · NOT REAL INPUT" ticks right={<Sparkles size={14} className="text-amber" />}>
            <p className="text-[11px] leading-relaxed text-muted">Create a labelled synthetic CSV from the current seed so you can try the mapping and waveform view without a file.</p>
            <div className="mt-3">
              <Segmented options={SYNTH_OPTIONS} value={synthScenario} onChange={setSynthScenario} full />
            </div>
            <button type="button" className="btn mt-3 w-full" onClick={() => sim.generateSynthetic(synthScenario)}>
              <FileSpreadsheet size={13} /> GENERATE {synthScenario.toUpperCase()} CSV · 480 ROWS
            </button>
          </Panel>

          {ds && parsed && (
            <Panel title="Column mapping" eyebrow="TELL THE TOOL WHAT EACH COLUMN MEANS" ticks right={<Badge color={ds.synthetic ? PALETTE.amber : PALETTE.emerald}>{ds.synthetic ? 'SYNTHETIC' : 'REAL INPUT'}</Badge>}>
              <div className="space-y-2.5">
                {MAPPING_FIELDS.map((f) => (
                  <label key={f.key} className="block">
                    <span className="label-xs mb-1 block">{f.label}</span>
                    <select
                      value={ds.mapping?.[f.key] ?? -1}
                      onChange={(e) => sim.setMapping({ [f.key]: Number(e.target.value) })}
                      className="w-full rounded-lg border border-champagne/20 bg-obsidian px-2.5 py-2 text-[11px] text-offwhite outline-none focus:border-emerald/60"
                    >
                      <option value={-1}>— Not used —</option>
                      {parsed.columns.map((c) => (
                        <option key={c.index} value={c.index}>{c.name} · {(c.numericFraction * 100).toFixed(0)}% numeric · {c.missing} missing</option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
              <button type="button" className="btn mt-3 w-full border-coral/30 text-coral hover:border-coral/60" onClick={() => sim.clearDataset()}>
                <Trash2 size={12} /> REMOVE DATASET
              </button>
            </Panel>
          )}
        </div>

        {/* Right: analysis */}
        <div className="space-y-4">
          {!ds ? (
            <Panel title="No dataset loaded" eyebrow="WAITING FOR A CSV FILE" ticks>
              <EmptyState icon={<Database size={26} />} title="Upload a CSV or generate synthetic data"
                body="The dataset view shows a preview table, column quality, sampling rate, RMS and peak acceleration, dominant frequency and the acceleration waveform. Uploaded data is treated as real input data and is not used to calibrate the simulation.">
                <button type="button" className="btn btn-primary mt-1" onClick={() => inputRef.current && inputRef.current.click()}>
                  <Upload size={12} /> CHOOSE CSV FILE
                </button>
              </EmptyState>
            </Panel>
          ) : (
            <>
              <Panel title={ds.name} eyebrow={`${parsed.rowCount} ROWS · ${parsed.columns.length} COLUMNS · DELIMITER "${parsed.delimiter}"`} ticks
                right={(
                  <>
                    <Badge color={ds.synthetic ? PALETTE.amber : PALETTE.emerald}>{ds.synthetic ? 'SYNTHETIC DATASET' : 'REAL INPUT DATA'}</Badge>
                    <DataTag kind={ds.synthetic ? 'SYNTHETIC' : 'REAL INPUT DATA'} />
                  </>
                )}>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                  <MiniStat label="Rows" value={an.rows} color={PALETTE.offwhite} />
                  <MiniStat label="Columns" value={an.columns} color={PALETTE.champagne} />
                  <MiniStat label="Missing cells" value={an.missing} color={an.missing > 0 ? PALETTE.amber : PALETTE.emerald} />
                  <MiniStat label="Sample rate" value={an.fs ? an.fs.toFixed(1) : '—'} unit={an.fs ? 'Hz' : ''} color={PALETTE.gold} info="Median time step of the mapped time column. Millisecond timestamps are converted to seconds." />
                  <MiniStat label="Duration" value={an.duration !== null && an.duration !== undefined ? an.duration.toFixed(1) : '—'} unit={an.duration !== null && an.duration !== undefined ? 's' : ''} color={PALETTE.champagne} />
                  <MiniStat label="Size" value={(ds.size / 1024).toFixed(1)} unit="kB" color={PALETTE.muted} />
                  <MiniStat label="Acceleration RMS" value={an.rms.toFixed(3)} unit="m/s²" color={PALETTE.electric} term="rms" />
                  <MiniStat label="Peak |accel|" value={an.peak.toFixed(3)} unit="m/s²" color={PALETTE.amber} />
                  <MiniStat label="Dominant frequency" value={an.fDom !== null && an.fDom !== undefined ? an.fDom.toFixed(2) : '—'} unit={an.fDom !== null && an.fDom !== undefined ? 'Hz' : ''} color={PALETTE.gold} info="Largest DFT bin of up to 256 acceleration samples. Needs a valid time column and at least 17 samples." />
                </div>
                <div className={`mt-3 flex items-start gap-2 rounded-lg border px-3 py-2.5 text-[10.5px] leading-relaxed ${ds.synthetic ? 'border-amber/30 bg-amber/[0.06] text-offwhite/80' : 'border-emerald/30 bg-emerald/[0.06] text-offwhite/80'}`}>
                  <CheckCircle2 size={13} className={`mt-0.5 shrink-0 ${ds.synthetic ? 'text-amber' : 'text-emerald'}`} />
                  <span>
                    {ds.synthetic
                      ? 'This dataset was generated by the seeded synthetic generator. It is labelled SYNTHETIC and is not real input data.'
                      : 'This file was uploaded by the user and is labelled REAL INPUT DATA. Its values are shown as provided; the tool does not claim they are calibrated or validated.'}
                  </span>
                </div>
              </Panel>

              <div className="grid gap-4 lg:grid-cols-2">
                <Panel title="Acceleration waveform" eyebrow="MAPPED ACCELERATION COLUMN · FIRST 600 SAMPLES" ticks>
                  {waveform.length ? (
                    <LineChart
                      series={waveform}
                      height={220}
                      xLabel="Time (s, from mapped time column)"
                      yLabel="Acceleration (m/s²)"
                      unit="m/s²"
                      zoomable={false}
                    />
                  ) : (
                    <div className="flex h-[220px] items-center justify-center text-xs text-muted">Map an acceleration column to see the waveform.</div>
                  )}
                </Panel>
                <Panel title="Mapped voltage trace" eyebrow="MAPPED VOLTAGE COLUMN · SAMPLE INDEX" ticks>
                  {voltageTrace.length ? (
                    <LineChart
                      series={voltageTrace}
                      height={220}
                      xLabel="Sample index"
                      yLabel="Voltage (V)"
                      unit="V"
                      zoomable={false}
                    />
                  ) : (
                    <div className="flex h-[220px] items-center justify-center text-xs text-muted">Map a voltage column to see the trace.</div>
                  )}
                </Panel>
              </div>

              {spectrum.length > 0 && (
                <Panel title="Frequency spectrum" eyebrow="AMPLITUDE vs FREQUENCY · MAPPED ACCELERATION · FIRST 128 SAMPLES" ticks
                  right={<Badge color={PALETTE.gold}>FROM INPUT DATA</Badge>}>
                  <SpectrumChart data={spectrum} fDom={an.fDom} />
                  <div className="mt-1 text-[10px] text-muted">
                    Direct DFT of the mapped acceleration column at {an.fs ? `${an.fs.toFixed(1)} Hz` : 'the assumed 50 Hz'} sampling rate. Peak marker: {an.fDom !== null && an.fDom !== undefined ? `${an.fDom.toFixed(2)} Hz` : 'not enough samples'}.
                  </div>
                </Panel>
              )}

              <Panel title="Data preview" eyebrow="FIRST 8 ROWS · RAW VALUES" ticks>
                <div className="scroll-thin -mx-1 overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-champagne/15 text-[9px] uppercase tracking-[0.12em] text-muted">
                        {parsed.headers.map((h, i) => {
                          const mapped = Object.entries(ds.mapping || {}).filter(([, v]) => v === i).map(([k]) => k);
                          return (
                            <th key={`${h}-${i}`} className="whitespace-nowrap px-2 py-2 font-semibold">
                              <span className="text-offwhite/85">{h}</span>
                              {mapped.length > 0 && <span className="ml-1.5 rounded border border-emerald/40 bg-emerald/10 px-1 py-0.5 text-[8px] text-electric">{mapped.join('+')}</span>}
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {parsed.preview.map((row, ri) => (
                        <tr key={ri} className="border-b border-offwhite/5 font-mono text-[10.5px] text-offwhite/75">
                          {parsed.headers.map((_, ci) => (
                            <td key={ci} className="whitespace-nowrap px-2 py-1.5">{row[ci] === undefined || row[ci] === '' ? <span className="text-muted/60">—</span> : row[ci]}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Panel>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
}
