import React, { useEffect, useState } from 'react';

/**
 * Smoothly animates a numeric KPI value using requestAnimationFrame.
 */
export function AnimatedNumber({ value, prefix = '', suffix = '', decimals = 0 }) {
  const target = Number(value) || 0;
  const [display, setDisplay] = useState(target);

  useEffect(() => {
    let frameId;
    const duration = 550;
    const start = performance.now();
    const initial = 0;

    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(initial + (target - initial) * eased);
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
 * Futuristic Glassmorphic KPI Card with subtle glow and hover lift.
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
}) {
  return (
    <div className="group relative overflow-hidden bg-[#11101E]/85 backdrop-blur-xl rounded-2xl border border-white/[0.08] p-5 shadow-xl shadow-black/30 hover:border-violet-500/40 hover:-translate-y-0.5 transition-all duration-300">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-violet-500/50 to-transparent opacity-60 group-hover:opacity-100 transition-opacity" />
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold text-slate-400 tracking-wide">{title}</span>
        {Icon && (
          <div className={`w-9 h-9 rounded-xl ${iconBg} ${iconColor} flex items-center justify-center shadow-inner`}>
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
    </div>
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
 * Consistent Page Section Header with title, description, and right action slot.
 */
export function SectionHeader({ title, description, actions }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-1">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">{title}</h2>
        {description && (
          <p className="text-xs sm:text-sm text-slate-400 mt-1">{description}</p>
        )}
      </div>
      {actions && <div className="flex items-center flex-wrap gap-2.5">{actions}</div>}
    </div>
  );
}

/**
 * Glassmorphic Dark Surface Card Container.
 */
export function SurfaceCard({ children, className = '' }) {
  return (
    <div className={`bg-[#11101E]/85 backdrop-blur-xl rounded-2xl border border-white/[0.08] shadow-xl shadow-black/30 ${className}`}>
      {children}
    </div>
  );
}
