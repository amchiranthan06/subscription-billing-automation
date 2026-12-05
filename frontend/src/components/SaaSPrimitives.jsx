import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

/**
 * Smoothly animates a numeric KPI value using requestAnimationFrame.
 */
export function AnimatedNumber({ value, prefix = '', suffix = '', decimals = 0 }) {
  const target = Number(value) || 0;
  const [display, setDisplay] = useState(target);

  useEffect(() => {
    let frameId;
    const duration = 650;
    const start = performance.now();

    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(target * eased);
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [target]);

  const formatted = display.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return (
    <span className="tabular-nums">
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

/**
 * Stable Glassmorphic KPI Card with subtle hover glow,
 * animated counter, and smooth entrance transition.
 */
export function KpiCard({
  title,
  value,
  rawNumber,
  prefix = '',
  suffix = '',
  decimals = 0,
  subtitle,
  icon: Icon,
  iconBg = 'bg-violet-500/15 border border-violet-400/20',
  iconColor = 'text-violet-300',
  accentText = 'text-white',
  index = 0,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.05, ease: [0.16, 1, 0.3, 1] }}
      className="group relative overflow-hidden bg-[#11101E]/85 backdrop-blur-xl rounded-2xl border border-white/[0.09] p-5 shadow-lg shadow-black/30 hover:border-violet-400/35 hover:bg-[#141326]/90 transition-all duration-200"
    >
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-violet-400/50 to-transparent opacity-60 group-hover:opacity-100 transition-opacity" />

      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold text-slate-400 tracking-wide">{title}</span>
        {Icon && (
          <div className={`w-9 h-9 rounded-xl ${iconBg} ${iconColor} flex items-center justify-center`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <div className={`text-2xl sm:text-3xl font-bold tracking-tight ${accentText}`}>
        {rawNumber !== undefined ? (
          <AnimatedNumber value={rawNumber} prefix={prefix} suffix={suffix} decimals={decimals} />
        ) : (
          value
        )}
      </div>
      {subtitle && (
        <div className="text-[11px] font-medium text-slate-400 mt-1.5">
          {subtitle}
        </div>
      )}
    </motion.div>
  );
}

/**
 * Glowing Dark-Mode Status Pill Badge.
 */
export function StatusBadge({ status }) {
  const s = (status || '').toLowerCase();
  const styles = {
    active: 'bg-teal-500/15 text-teal-300 ring-1 ring-teal-400/30',
    paid: 'bg-teal-500/15 text-teal-300 ring-1 ring-teal-400/30',
    success: 'bg-teal-500/15 text-teal-300 ring-1 ring-teal-400/30',
    recovered: 'bg-teal-500/15 text-teal-300 ring-1 ring-teal-400/30',
    trial: 'bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/30',
    unpaid: 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/30',
    pending: 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/30',
    past_due: 'bg-orange-500/15 text-orange-300 ring-1 ring-orange-400/30',
    refunded: 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/30',
    paused: 'bg-slate-500/20 text-slate-300 ring-1 ring-slate-400/30',
    draft: 'bg-slate-500/20 text-slate-300 ring-1 ring-slate-400/30',
    failed: 'bg-rose-500/15 text-rose-300 ring-1 ring-rose-400/30',
    cancelled: 'bg-rose-500/15 text-rose-300 ring-1 ring-rose-400/30',
    void: 'bg-slate-500/20 text-slate-400 ring-1 ring-slate-500/30',
  };

  const cls = styles[s] || 'bg-slate-500/20 text-slate-300 ring-1 ring-slate-400/20';

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${cls}`}>
      {s.replace('_', ' ') || 'unknown'}
    </span>
  );
}

/**
 * Animated Page Section Header with subtle reveal.
 */
export function SectionHeader({ title, description, actions }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-1"
    >
      <div>
        <h2 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-white via-violet-100 to-cyan-200 bg-clip-text text-transparent tracking-tight">
          {title}
        </h2>
        {description && (
          <p className="text-xs sm:text-sm text-slate-400 mt-1">{description}</p>
        )}
      </div>
      {actions && <div className="flex items-center flex-wrap gap-2.5">{actions}</div>}
    </motion.div>
  );
}

/**
 * Scroll-Revealed Glassmorphic Dark Surface Card Container.
 */
export function SurfaceCard({ children, className = '' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
      className={`bg-[#11101E]/80 backdrop-blur-2xl rounded-2xl border border-white/[0.09] shadow-xl shadow-black/40 ${className}`}
    >
      {children}
    </motion.div>
  );
}
