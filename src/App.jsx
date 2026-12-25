import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Search, Bell, Command, Sparkles, X, Minimize2, Settings, Check } from 'lucide-react';
import { SimulationProvider, useSim } from './state/SimulationContext.jsx';
import { PAGES, PAGE_GROUPS, QUALITY_LEVELS, VIEW_MODES, getPage } from './data/content.js';
import { PALETTE } from './engine/simulation.js';

import LoadingScreen from './components/LoadingScreen.jsx';
import CinematicIntro from './components/CinematicIntro.jsx';
import GlobalParticleBackground from './components/GlobalParticleBackground.jsx';
import Sidebar from './components/Sidebar.jsx';
import GlobalStatusBar from './components/GlobalStatusBar.jsx';
import CommandPalette from './components/CommandPalette.jsx';
import NotificationCenter from './components/NotificationCenter.jsx';

/* Pages are split into separate chunks. Three.js loads only when a 3D page opens. */
const CommandCenter = lazy(() => import('./pages/CommandCenter.jsx'));
const DigitalTwin = lazy(() => import('./pages/DigitalTwin.jsx'));
const LiveSimulation = lazy(() => import('./pages/LiveSimulation.jsx'));
const RoadIntelligence = lazy(() => import('./pages/RoadIntelligence.jsx'));
const EnergyLab = lazy(() => import('./pages/EnergyLab.jsx'));
const QuietStretch = lazy(() => import('./pages/QuietStretch.jsx'));
const RiskIntelligence = lazy(() => import('./pages/RiskIntelligence.jsx'));
const Optimizer = lazy(() => import('./pages/Optimizer.jsx'));
const ColdStart = lazy(() => import('./pages/ColdStart.jsx'));
const Thermal = lazy(() => import('./pages/Thermal.jsx'));
const LoadBurst = lazy(() => import('./pages/LoadBurst.jsx'));
const ScenarioComparison = lazy(() => import('./pages/ScenarioComparison.jsx'));
const DatasetStudio = lazy(() => import('./pages/DatasetStudio.jsx'));
const EngineeringAudit = lazy(() => import('./pages/EngineeringAudit.jsx'));
const HardwareInterface = lazy(() => import('./pages/HardwareInterface.jsx'));
const JudgeMode = lazy(() => import('./pages/JudgeMode.jsx'));
const Story = lazy(() => import('./pages/Story.jsx'));

const PAGE_COMPONENTS = {
  command: CommandCenter,
  twin: DigitalTwin,
  simulation: LiveSimulation,
  story: Story,
  road: RoadIntelligence,
  energy: EnergyLab,
  quiet: QuietStretch,
  risk: RiskIntelligence,
  optimizer: Optimizer,
  coldstart: ColdStart,
  thermal: Thermal,
  burst: LoadBurst,
  compare: ScenarioComparison,
  dataset: DatasetStudio,
  audit: EngineeringAudit,
  hil: HardwareInterface,
  judge: JudgeMode,
};

function PageFallback() {
  return (
    <div className="panel corner-ticks flex min-h-[320px] flex-col items-center justify-center gap-3 p-8 text-center">
      <div className="font-display text-xs font-semibold tracking-[0.22em] text-gold">LOADING MODULE</div>
      <div className="h-1 w-44 overflow-hidden rounded-full bg-offwhite/10">
        <div className="h-full w-1/2 animate-pulse rounded-full bg-emerald" />
      </div>
      <div className="text-[10px] uppercase tracking-[0.14em] text-muted">Preparing charts and 3D scene</div>
    </div>
  );
}

function TopBar({ onMenu, onPalette, onNotif, onReplayIntro }) {
  const sim = useSim();
  const { page, ui, unreadCount, updateUi, setPage, snapshot: s, derived: d, dataSource, running, replaying, challenge } = sim;
  const info = getPage(page);
  const [q, setQ] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const inputRef = useRef(null);
  const results = useMemo(() => (q.trim() ? sim.search(q) : []), [q, sim.search]);
  const open = q.trim().length > 0;

  const simState = challenge.active ? 'CHALLENGE' : replaying ? 'REPLAY' : running ? 'RUNNING' : 'PAUSED';
  const simStateColor = challenge.active ? PALETTE.coral : replaying ? PALETTE.champagne : running ? PALETTE.emerald : PALETTE.amber;

  const runResult = (r) => {
    if (r.component) { setPage('twin'); sim.selectComponent(r.component); }
    else if (r.scenario) sim.setScenario(r.scenario);
    else if (r.page) setPage(r.page);
    setQ('');
  };

  const chip = (color) => ({ color, borderColor: `${color}55`, background: `${color}14` });
  const toggleRow = (label, active, onClick) => (
    <button type="button" onClick={onClick} className="flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-[11px] text-offwhite/85 transition-colors hover:bg-emerald/10">
      <span>{label}</span>
      <span className={`flex h-4 w-4 items-center justify-center rounded border ${active ? 'border-emerald bg-emerald/20 text-electric' : 'border-champagne/25 text-transparent'}`}>
        <Check size={11} />
      </span>
    </button>
  );

  return (
    <header className="sticky top-0 z-30 border-b border-champagne/12 bg-obsidian/82 backdrop-blur-xl">
      <div className="flex h-14 items-center gap-2 px-3 sm:gap-3 sm:px-5">
        <button type="button" className="btn-icon lg:hidden" onClick={onMenu} aria-label="Open navigation"><Menu size={16} /></button>

        {/* Breadcrumb + title */}
        <div className="min-w-0 flex-1">
          <div className="hidden truncate font-mono text-[8.5px] uppercase tracking-[0.16em] text-muted/70 sm:block">
            VIBRATIQ <span className="text-muted/40">›</span> {info.group} <span className="text-muted/40">›</span> <span className="text-champagne/80">{info.title}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: info.color, boxShadow: `0 0 8px ${info.color}` }} />
            <span className="truncate font-display text-[13px] font-semibold tracking-wide text-offwhite">{info.title}</span>
            <span className="hidden shrink-0 font-mono text-[9px] text-muted md:inline">{info.num}</span>
          </div>
        </div>

        {/* Simulation status chips */}
        <div className="hidden items-center gap-1.5 2xl:flex">
          <span className="chip" style={chip(simStateColor)}>{simState}</span>
          <span className="chip" style={chip(d.regimeInfo.color)}>{d.regimeInfo.label}</span>
          <span className="chip font-mono" style={chip(d.color)}>{s.V.toFixed(2)} V</span>
          <span className="chip" style={chip(d.rail.color)}>RAIL {d.rail.label}</span>
          <span className="chip" style={chip(dataSource.color)}>{dataSource.label}</span>
        </div>

        {/* Global search */}
        <div className="relative w-full max-w-[140px] sm:max-w-[210px] lg:max-w-[260px]">
          <div className="flex items-center gap-2 rounded-lg border border-champagne/15 bg-obsidian/60 px-2.5 py-1.5 focus-within:border-emerald/50">
            <Search size={13} className="shrink-0 text-muted" />
            <input
              ref={inputRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') { setQ(''); inputRef.current && inputRef.current.blur(); }
                if (e.key === 'Enter' && results[0]) runResult(results[0]);
              }}
              placeholder="Search…"
              aria-label="Global search"
              className="w-full bg-transparent text-[11px] text-offwhite outline-none placeholder:text-muted/60"
            />
            {q && <button type="button" onClick={() => setQ('')} aria-label="Clear search"><X size={11} className="text-muted" /></button>}
          </div>
          {open && (
            <>
              <button type="button" tabIndex={-1} aria-label="Close search results" className="fixed inset-0 z-10 cursor-default" onClick={() => setQ('')} />
              <div className="panel corner-ticks absolute right-0 top-[calc(100%+8px)] z-20 max-h-[60vh] w-[min(88vw,360px)] overflow-y-auto p-1.5">
                {results.length === 0 && <div className="px-3 py-4 text-center text-[11px] text-muted">No matches. Try “supercap”, “rough”, “X-ray”, or a simulation ID.</div>}
                {results.map((r, i) => (
                  <button key={`${r.type}-${r.label}-${i}`} type="button" onClick={() => runResult(r)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-emerald/10">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: r.color || PALETTE.gold }} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11px] font-medium text-offwhite/90">{r.label}</span>
                      <span className="block truncate text-[9px] uppercase tracking-[0.1em] text-muted">{r.type} · {r.sub}</span>
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        <button type="button" className="btn hidden items-center gap-1.5 xl:inline-flex" onClick={onPalette} title="Open command palette (Ctrl + K)">
          <Command size={12} /> <span className="font-mono text-[10px]">Ctrl K</span>
        </button>

        {/* Quality */}
        <select
          value={ui.quality}
          onChange={(e) => updateUi({ quality: e.target.value })}
          aria-label="Render quality"
          title="3D render quality"
          className="hidden rounded-lg border border-champagne/15 bg-obsidian/70 px-2 py-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-champagne outline-none sm:block"
        >
          {QUALITY_LEVELS.map((q) => <option key={q.id} value={q.id}>3D {q.label}</option>)}
        </select>

        {/* View mode */}
        <select
          value={ui.viewMode}
          onChange={(e) => updateUi({ viewMode: e.target.value })}
          aria-label="View mode"
          title="Visualization mode"
          className="hidden rounded-lg border border-champagne/15 bg-obsidian/70 px-2 py-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-champagne outline-none md:block"
        >
          {VIEW_MODES.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
        </select>

        <button type="button" className="btn-icon hidden sm:inline-flex" onClick={onReplayIntro} title="Replay the cinematic intro" aria-label="Replay cinematic intro">
          <Sparkles size={14} />
        </button>

        {/* Settings */}
        <div className="relative">
          <button type="button" className={`btn-icon ${settingsOpen ? 'border-champagne/50 text-gold' : ''}`} onClick={() => setSettingsOpen((v) => !v)} title="Settings" aria-label="Open settings" aria-expanded={settingsOpen}>
            <Settings size={15} />
          </button>
          {settingsOpen && (
            <>
              <button type="button" tabIndex={-1} aria-label="Close settings" className="fixed inset-0 z-10 cursor-default" onClick={() => setSettingsOpen(false)} />
              <div className="panel corner-ticks absolute right-0 top-[calc(100%+8px)] z-20 w-64 p-2">
                <div className="label-xs px-2.5 pb-1.5 pt-1">DISPLAY SETTINGS</div>
                {toggleRow('X-ray cutaway', ui.xray, () => updateUi({ xray: !ui.xray }))}
                {toggleRow('Exploded harvester', ui.exploded, () => updateUi({ exploded: !ui.exploded, xray: !ui.exploded ? true : ui.xray }))}
                {toggleRow('Auto-orbit camera', ui.autoRotate, () => updateUi({ autoRotate: !ui.autoRotate }))}
                {toggleRow('3D labels and HUD', ui.showLabels, () => updateUi({ showLabels: !ui.showLabels }))}
                {toggleRow('Performance mode (fewer particles)', ui.performanceMode, () => updateUi({ performanceMode: !ui.performanceMode }))}
                <div className="my-1.5 h-px bg-champagne/10" />
                <button type="button" className="btn w-full" onClick={() => { setSettingsOpen(false); onReplayIntro(); }}>
                  <Sparkles size={12} /> REPLAY CINEMATIC INTRO
                </button>
                <div className="mt-2 px-2 text-[9px] leading-relaxed text-muted">These settings change how the twin is shown. They do not change the simulation.</div>
              </div>
            </>
          )}
        </div>

        <button type="button" className="btn-icon relative" onClick={onNotif} aria-label="Open notifications" title="Notifications">
          <Bell size={15} />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-coral px-1 font-mono text-[8px] font-bold text-obsidian">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}

function Shell() {
  const sim = useSim();
  const { page, ui, updateUi } = sim;
  const [booted, setBooted] = useState(false);
  const [intro, setIntro] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  // Loading completes, then the intro plays once per browser session.
  const onLoaded = useCallback(() => {
    setBooted(true);
    // Warm the home page chunk so the truck is ready when the intro fades.
    import('./pages/CommandCenter.jsx').catch(() => {});
    let seen = false;
    try { seen = sessionStorage.getItem('vq_intro_seen') === '1'; } catch (e) { seen = false; }
    if (!seen) setIntro(true);
  }, []);

  const closeIntro = useCallback(() => {
    setIntro(false);
    try { sessionStorage.setItem('vq_intro_seen', '1'); } catch (e) { /* ignore */ }
  }, []);

  const replayIntro = useCallback(() => {
    setPaletteOpen(false);
    setNotifOpen(false);
    setIntro(true);
  }, []);

  // Ctrl + K opens the command palette.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const presentation = ui.viewMode === 'presentation';
  const PageComponent = PAGE_COMPONENTS[page] || CommandCenter;
  const isStory = page === 'story';

  return (
    <div data-viewmode={ui.viewMode} className="relative min-h-screen bg-obsidian text-offwhite">
      <GlobalParticleBackground
        quality={ui.quality}
        performanceMode={!!ui.performanceMode}
        dim={presentation || page === 'judge' || isStory}
      />

      {/* Sidebar */}
      {!presentation && (
        <Sidebar
          collapsed={collapsed}
          onToggle={() => setCollapsed((c) => !c)}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          onReplayIntro={replayIntro}
        />
      )}

      {/* Main column */}
      <div className={`relative flex min-h-screen flex-col transition-[padding] duration-300 ${presentation ? '' : collapsed ? 'lg:pl-[76px]' : 'lg:pl-[256px]'}`}>
        {!presentation && (
          <TopBar
            onMenu={() => setMobileOpen(true)}
            onPalette={() => setPaletteOpen(true)}
            onNotif={() => setNotifOpen(true)}
            onReplayIntro={replayIntro}
          />
        )}

        {presentation && (
          <div className="fixed right-4 top-4 z-[70] flex items-center gap-2">
            <span className="chip border-gold/40 bg-obsidian/80 text-gold">PRESENTATION MODE</span>
            <button type="button" className="btn btn-gold" onClick={() => updateUi({ viewMode: 'cinematic' })}>
              <Minimize2 size={13} /> EXIT
            </button>
          </div>
        )}

        <main className={`relative z-10 flex-1 ${isStory ? 'w-full' : 'mx-auto w-full max-w-[1560px] px-4 py-5 sm:px-6 lg:px-8'}`}>
          <AnimatePresence mode="wait">
            <motion.div
              key={page}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.65, ease: [0.22, 0.61, 0.36, 1] }}
              className={isStory ? '' : 'min-w-0'}
            >
              <Suspense fallback={<PageFallback />}>
                <PageComponent />
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </main>

        <GlobalStatusBar />
      </div>

      {/* Overlays */}
      <AnimatePresence>
        {!booted && <LoadingScreen onDone={onLoaded} />}
      </AnimatePresence>
      <AnimatePresence>
        {booted && intro && <CinematicIntro onDone={closeIntro} />}
      </AnimatePresence>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} onReplayIntro={replayIntro} />
      <NotificationCenter open={notifOpen} onClose={() => setNotifOpen(false)} />

      {/* Hidden accessible page list for screen readers */}
      <div className="sr-only" aria-hidden="true">
        {PAGE_GROUPS.map((g) => (
          <span key={g}>{PAGES.filter((p) => p.group === g).map((p) => p.title).join(', ')}</span>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <SimulationProvider>
      <Shell />
    </SimulationProvider>
  );
}
