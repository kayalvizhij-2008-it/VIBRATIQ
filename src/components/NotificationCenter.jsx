import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, X, AlertTriangle, ShieldAlert, CheckCircle2, Info, Cpu, Trash2, ArrowUpRight, BellOff } from 'lucide-react';
import { useSim } from '../state/SimulationContext.jsx';
import { PALETTE } from '../engine/simulation.js';

const LEVEL = {
  critical: { color: PALETTE.coral, Icon: ShieldAlert },
  warn: { color: PALETTE.amber, Icon: AlertTriangle },
  success: { color: PALETTE.emerald, Icon: CheckCircle2 },
  gold: { color: PALETTE.gold, Icon: Cpu },
  info: { color: PALETTE.electric, Icon: Info },
};

function timeAgo(ts) {
  const s = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (s < 10) return 'just now';
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  return `${Math.floor(m / 60)}h ago`;
}

/* Engineering notification drawer driven by real frontend state and events. */
export default function NotificationCenter({ open, onClose }) {
  const { notifications, markAllRead, clearNotifications, dismissNotification, setPage } = useSim();

  useEffect(() => {
    if (open) markAllRead();
  }, [open, markAllRead]);

  const openModule = (n) => {
    if (n.page) setPage(n.page);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[88]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button type="button" aria-label="Close notifications" className="absolute inset-0 bg-black/55 backdrop-blur-[2px]" onClick={onClose} />
          <motion.aside
            className="absolute right-0 top-0 flex h-full w-full max-w-[400px] flex-col border-l border-champagne/15 bg-obsidian/95 backdrop-blur-xl"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 340, damping: 34 }}
            role="dialog"
            aria-label="Engineering notifications"
          >
            <header className="flex items-center justify-between gap-3 border-b border-champagne/15 px-4 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-champagne/20 bg-champagne/10 text-gold">
                  <Bell size={15} />
                </span>
                <div>
                  <div className="font-display text-sm font-semibold tracking-wide text-offwhite">Engineering notifications</div>
                  <div className="text-[9px] uppercase tracking-[0.18em] text-muted">STATE-DRIVEN · {notifications.length} ITEMS</div>
                </div>
              </div>
              <button type="button" className="btn-icon" onClick={onClose} aria-label="Close notifications">
                <X size={14} />
              </button>
            </header>

            <div className="scroll-thin flex-1 overflow-y-auto p-3">
              {notifications.length === 0 && (
                <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
                  <BellOff size={26} className="text-muted/50" />
                  <div className="text-xs font-medium text-offwhite/80">No notifications</div>
                  <p className="max-w-[240px] text-[11px] leading-relaxed text-muted">
                    Alerts appear from live state: brownout risk, low reserve, temperature, scheduler decisions, dataset uploads and exports.
                  </p>
                </div>
              )}
              {notifications.map((n) => {
                const meta = LEVEL[n.level] || LEVEL.info;
                const Icon = meta.Icon;
                return (
                  <motion.article
                    key={n.id}
                    layout
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="mb-2 rounded-lg border bg-obsidian/60 p-3 transition-colors"
                    style={{ borderColor: n.read ? 'rgba(207,169,138,0.12)' : `${meta.color}55`, borderLeftWidth: 3, borderLeftColor: meta.color }}
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md" style={{ background: `${meta.color}18`, color: meta.color }}>
                        <Icon size={13} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-xs font-semibold tracking-wide" style={{ color: meta.color }}>{n.title}</div>
                          <span className="shrink-0 font-mono text-[9px] text-muted/70">{timeAgo(n.time)}</span>
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-offwhite/70">{n.body}</p>
                        <div className="mt-2 flex items-center gap-2">
                          {n.page && (
                            <button type="button" onClick={() => openModule(n)} className="inline-flex items-center gap-1 rounded border border-champagne/20 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-champagne transition-colors hover:border-champagne/50 hover:text-gold">
                              Open module <ArrowUpRight size={10} />
                            </button>
                          )}
                          <button type="button" onClick={() => dismissNotification(n.id)} className="ml-auto text-[9px] uppercase tracking-[0.12em] text-muted/60 hover:text-coral">
                            Dismiss
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>

            <footer className="flex items-center justify-between border-t border-champagne/10 px-4 py-3">
              <span className="text-[9px] uppercase tracking-[0.16em] text-muted">Modelled state · simulated alerts</span>
              <button type="button" onClick={clearNotifications} disabled={!notifications.length} className="btn px-2.5 py-1.5 text-[10px]">
                <Trash2 size={11} /> CLEAR ALL
              </button>
            </footer>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
