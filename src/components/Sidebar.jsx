import React from 'react';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, Truck, Activity, BookOpen, Radio, SlidersHorizontal, ShieldAlert, LineChart,
  BatteryCharging, Power, Thermometer, Zap, GitCompareArrows, Database, FileCheck2, Usb,
  Presentation, ChevronLeft, ChevronRight, RotateCcw, X,
} from 'lucide-react';
import { PAGES, PAGE_GROUPS } from '../data/content.js';
import { useSim } from '../state/SimulationContext.jsx';

const ICONS = {
  LayoutDashboard, Truck, Activity, BookOpen, Radio, SlidersHorizontal, ShieldAlert, LineChart,
  BatteryCharging, Power, Thermometer, Zap, GitCompareArrows, Database, FileCheck2, Usb, Presentation,
};

export default function Sidebar({ collapsed, onToggle, mobileOpen, onCloseMobile, onReplayIntro }) {
  const { page, setPage } = useSim();
  const go = (id) => {
    setPage(id);
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <button type="button" aria-label="Close navigation overlay" className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden" onClick={onCloseMobile} />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[256px] flex-col border-r border-champagne/15 bg-obsidian/95 backdrop-blur-xl transition-all duration-300 lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'lg:w-[76px]' : 'lg:w-[256px]'}`}
      >
        {/* Brand */}
        <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-champagne/10 px-3.5">
          <button type="button" onClick={() => go('command')} className="flex items-center gap-2.5 text-left" title="VIBRATIQ Command Center">
            <span className="relative flex h-8 w-8 shrink-0 items-center justify-center">
              <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
                <defs>
                  <linearGradient id="vq-logo-grad" x1="0" y1="0" x2="1" y2="1">
                    <stop stopColor="#EBCFA6" />
                    <stop offset="1" stopColor="#C9764A" />
                  </linearGradient>
                </defs>
                <polygon points="16,2 29,9.5 29,22.5 16,30 3,22.5 3,9.5" fill="rgba(207,169,138,0.06)" stroke="url(#vq-logo-grad)" strokeWidth="1.6" />
                <path d="M8.5 20 L12.5 13 L16.5 18 L21 10 L23.5 15" fill="none" stroke="#C9764A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className={collapsed ? 'lg:hidden' : ''}>
              <span className="block font-display text-sm font-bold tracking-[0.22em] text-gold">VIBRATIQ</span>
              <span className="block text-[8.5px] uppercase tracking-[0.2em] text-muted">Energy Twin Studio</span>
            </span>
          </button>
          <button type="button" onClick={onToggle} className="btn-icon hidden lg:inline-flex" title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-label="Toggle sidebar">
            {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          </button>
          <button type="button" onClick={onCloseMobile} className="btn-icon lg:hidden" aria-label="Close sidebar">
            <X size={14} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="scroll-thin flex-1 overflow-y-auto overflow-x-hidden px-2.5 pb-4 pt-3" aria-label="Main navigation">
          {PAGE_GROUPS.map((group) => (
            <div key={group} className="mb-4">
              {collapsed ? (
                <>
                  <div className="mx-auto mb-2 hidden h-px w-6 bg-champagne/20 lg:block" />
                  <div className="label-xs mb-1.5 px-2.5 text-muted/70 lg:hidden">{group}</div>
                </>
              ) : (
                <div className="label-xs mb-1.5 px-2.5 text-muted/70">{group}</div>
              )}
              {PAGES.filter((p) => p.group === group).map((p) => {
                const Icon = ICONS[p.icon] || Activity;
                const active = page === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => go(p.id)}
                    title={p.title}
                    aria-current={active ? 'page' : undefined}
                    className={`group relative mb-0.5 flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${
                      active ? 'text-offwhite' : 'text-muted hover:bg-offwhite/[0.04] hover:text-offwhite'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="nav-active"
                        className="absolute inset-0 rounded-lg border border-emerald/30 bg-gradient-to-r from-emerald/20 via-emerald/[0.06] to-transparent"
                        transition={{ type: 'spring', stiffness: 520, damping: 40 }}
                      />
                    )}
                    {active && <span className="absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-r bg-gradient-to-b from-gold to-emerald" style={{ boxShadow: '0 0 8px #C9764A' }} />}
                    <span
                      className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        active ? 'border-transparent bg-emerald/15' : 'border-champagne/10 bg-offwhite/[0.02] group-hover:border-champagne/30'
                      }`}
                      style={{ color: active ? p.color : undefined }}
                    >
                      <Icon size={15} />
                    </span>
                    <span className={`relative z-10 min-w-0 flex-1 ${collapsed ? 'lg:hidden' : ''}`}>
                      <span className="block truncate font-display text-[12px] font-medium tracking-wide">{p.title}</span>
                    </span>
                    <span className={`relative z-10 font-mono text-[9px] ${collapsed ? 'lg:hidden' : ''} ${active ? 'text-gold' : 'text-muted/50'}`}>{p.num}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="shrink-0 border-t border-champagne/10 p-3">
          <button
            type="button"
            onClick={onReplayIntro}
            className={`flex w-full items-center gap-2 rounded-lg border border-champagne/15 px-2.5 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted transition-colors hover:border-champagne/40 hover:text-gold ${
              collapsed ? 'lg:justify-center' : ''
            }`}
            title="Replay cinematic introduction"
          >
            <RotateCcw size={13} />
            <span className={collapsed ? 'lg:hidden' : ''}>Replay intro</span>
          </button>
          <div className={`mt-2.5 flex items-center gap-2 px-1 ${collapsed ? 'lg:hidden' : ''}`}>
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald" />
            <span className="text-[9px] uppercase tracking-[0.16em] text-muted">Tier 2 modelled twin · v2.0</span>
          </div>
        </div>
      </aside>
    </>
  );
}
