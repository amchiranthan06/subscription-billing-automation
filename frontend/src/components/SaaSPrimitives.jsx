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
 * Interactive 3D Tilt KPI Card with cursor-following perspective,
 * spotlight glare, animated counter, and Framer Motion entrance.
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
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const handleMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - y) * 10,
      ry: (x - 0.5) * 12,
      gx: x * 100,
      gy: y * 100,
      active: true,
    });
  };

  const handleLeave = () => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.07, ease: [0.16, 1, 0.3, 1] }}
      style={{ perspective: '900px' }}
    >
      <motion.div
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        animate={{ rotateX: tilt.rx, rotateY: tilt.ry }}
        transition={{ type: 'spring', stiffness: 240, damping: 20 }}
        style={{ transformStyle: 'preserve-3d' }}
        className="group relative overflow-hidden bg-[#11101E]/80 backdrop-blur-2xl rounded-2xl border border-white/[0.10] p-5 shadow-xl shadow-black/40 hover:border-cyan-400/40 transition-colors duration-300"
      >
        {/* Dynamic cursor-following spotlight */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: tilt.active ? 1 : 0,
            background: `radial-gradient(240px circle at ${tilt.gx}% ${tilt.gy}%, rgba(34, 211, 238, 0.12), transparent 60%)`,
          }}
        />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-violet-400/60 to-transparent opacity-60 group-hover:opacity-100 transition-opacity" />

        <div className="relative flex items-center justify-between mb-3" style={{ transform: 'translateZ(14px)' }}>
          <span className="text-xs font-semibold text-slate-400 tracking-wide">{title}</span>
          {Icon && (
            <div className={`w-9 h-9 rounded-xl ${iconBg} ${iconColor} flex items-center justify-center shadow-inner`}>
              <Icon className="w-4 h-4" />
            </div>
          )}
        </div>
        <div className={`relative text-2xl sm:text-3xl font-bold tracking-tight ${accentText}`} style={{ transform: 'translateZ(20px)' }}>
          {rawNumber !== undefined ? (
            <AnimatedNumber value={rawNumber} prefix={prefix} suffix={suffix} decimals={decimals} />
          ) : (
            value
          )}
        </div>
        {subtitle && (
          <div className="relative text-[11px] font-medium text-slate-400 mt-1.5" style={{ transform: 'translateZ(10px)' }}>
            {subtitle}
          </div>
        )}
      </motion.div>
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
