import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, CreditCard, FileCheck2, ShieldCheck, Sparkles } from 'lucide-react';

/**
 * Floating 3D Perspective Browser/Dashboard Frame with:
 * - True 3D perspective & multi-layer translateZ depth
 * - Continuous gentle floating + 3D rotation & mouse-following spring tilt
 * - Animated purple/cyan revenue chart bars
 * - Orbiting 3D glowing spheres & micro-particles around the frame
 * - Clear "Illustrative Preview" badge when used on the login screen
 */
export default function Floating3DShowcase({
  mrr = 0,
  activeSubs = 0,
  invoiceCount = 0,
  compact = false,
  illustrative = false,
}) {
  const [tilt, setTilt] = useState({ rx: 7, ry: -12, gx: 50, gy: 50 });

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - y) * 18,
      ry: (x - 0.5) * 22,
      gx: x * 100,
      gy: y * 100,
    });
  };

  const resetTilt = () => setTilt({ rx: 7, ry: -12, gx: 50, gy: 50 });

  const barHeights = [38, 62, 50, 78, 68, 94, 84];

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={resetTilt}
      className={`relative select-none ${compact ? 'py-2' : 'py-8 px-2 sm:px-4'}`}
      style={{ perspective: '1400px' }}
    >
      {/* Glowing Purple & Cyan Ambient Light Rays */}
      <div className="absolute -inset-6 bg-gradient-to-tr from-violet-600/30 via-fuchsia-500/15 to-cyan-400/30 rounded-3xl blur-3xl opacity-80 animate-pulse pointer-events-none" />
      <div className="absolute -top-6 right-8 w-28 h-28 rounded-full bg-cyan-400/25 blur-2xl animate-float-slow pointer-events-none" />
      <div className="absolute -bottom-6 left-6 w-32 h-32 rounded-full bg-violet-600/30 blur-2xl animate-float-slower pointer-events-none" />

      {/* Orbiting 3D Floating Glossy Spheres & Particles (non-compact hero) */}
      {!compact && (
        <>
          <motion.div
            animate={{ y: [0, -14, 0], x: [0, 6, 0], rotate: [0, 360] }}
            transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -top-3 right-6 z-20 w-10 h-10 rounded-full bg-gradient-to-br from-cyan-300 via-teal-400 to-violet-600 shadow-lg shadow-cyan-500/40 border border-white/30"
          />
          <motion.div
            animate={{ y: [0, 12, 0], x: [0, -8, 0] }}
            transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -bottom-2 left-4 z-20 w-7 h-7 rounded-full bg-gradient-to-br from-violet-400 via-purple-600 to-indigo-900 shadow-lg shadow-violet-500/50 border border-white/25"
          />
          {[
            { top: '12%', left: '6%', size: 'w-1.5 h-1.5', color: 'bg-cyan-300', dur: 4 },
            { top: '78%', right: '8%', size: 'w-2 h-2', color: 'bg-violet-400', dur: 5 },
            { top: '42%', right: '2%', size: 'w-1.5 h-1.5', color: 'bg-teal-300', dur: 3.6 },
          ].map((pt, i) => (
            <motion.span
              key={i}
              style={{ top: pt.top, left: pt.left, right: pt.right }}
              animate={{ y: [0, -10, 0], opacity: [0.35, 1, 0.35] }}
              transition={{ duration: pt.dur, repeat: Infinity, ease: 'easeInOut' }}
              className={`pointer-events-none absolute ${pt.size} ${pt.color} rounded-full blur-[0.5px] z-20`}
            />
          ))}
        </>
      )}

      {/* Main Floating 3D Browser Frame */}
      <motion.div
        animate={{
          rotateX: tilt.rx,
          rotateY: tilt.ry,
          y: [0, -10, 0],
        }}
        transition={{
          rotateX: { type: 'spring', stiffness: 150, damping: 18 },
          rotateY: { type: 'spring', stiffness: 150, damping: 18 },
          y: { duration: 5.5, repeat: Infinity, ease: 'easeInOut' },
        }}
        style={{ transformStyle: 'preserve-3d' }}
        className="relative rounded-2xl border border-white/20 bg-[#0D0C1C]/90 backdrop-blur-2xl shadow-[0_25px_70px_-15px_rgba(139,92,246,0.45)] overflow-visible"
      >
        {/* Dynamic cursor-reactive specular reflection */}
        <div
          className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-300"
          style={{
            background: `radial-gradient(360px circle at ${tilt.gx}% ${tilt.gy}%, rgba(34, 211, 238, 0.14), transparent 65%)`,
          }}
        />

        {/* Top Browser Chrome */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-white/[0.05] border-b border-white/[0.09] rounded-t-2xl">
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400/85" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/85" />
            <span className="w-2.5 h-2.5 rounded-full bg-teal-400/85" />
          </div>
          <div className="px-3 py-0.5 rounded-full bg-white/[0.05] border border-white/10 text-[10px] font-mono text-slate-300">
            app.billflow.io/live-engine
          </div>
          {illustrative ? (
            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-violet-500/20 border border-violet-400/30 text-[9px] font-semibold uppercase tracking-wider text-violet-200">
              <Sparkles className="w-2.5 h-2.5 text-cyan-300" />
              <span>Illustrative Preview</span>
            </span>
          ) : (
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
          )}
        </div>

        {/* Inner 3D Telemetry Content */}
        <div className={`relative p-5 ${compact ? 'space-y-3' : 'space-y-5'}`}>
          <div className="flex items-center justify-between" style={{ transform: 'translateZ(20px)' }}>
            <div>
              <div className="text-[10px] uppercase tracking-widest text-cyan-300 font-semibold">
                {illustrative ? 'Illustrative Billing Preview' : 'Recurring Revenue Engine'}
              </div>
              <div className="text-xl font-bold text-white mt-0.5 tabular-nums">
                {illustrative ? (
                  <>
                    Sample MRR
                    <span className="text-xs font-normal text-slate-400 ml-2">Interactive 3D Stage</span>
                  </>
                ) : (
                  <>
                    ${Number(mrr || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    <span className="text-xs font-normal text-slate-400 ml-1.5">MRR</span>
                  </>
                )}
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-violet-500/35 to-cyan-500/35 border border-white/20 flex items-center justify-center text-cyan-300 shadow-lg shadow-cyan-500/15">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>

          {/* Animated Revenue Chart Bars */}
          <div className="grid grid-cols-7 gap-2 items-end h-20 pt-2" style={{ transform: 'translateZ(30px)' }}>
            {barHeights.map((h, i) => (
              <motion.div
                key={i}
                initial={{ scaleY: 0.2 }}
                animate={{ scaleY: [0.65, 1, 0.78, 1] }}
                transition={{ duration: 2.8 + i * 0.35, repeat: Infinity, ease: 'easeInOut' }}
                style={{ height: `${h}%`, transformOrigin: 'bottom' }}
                className={`rounded-t-lg shadow-sm ${
                  i % 2 === 0
                    ? 'bg-gradient-to-t from-violet-600/90 via-purple-500/90 to-fuchsia-400/95 shadow-violet-500/30'
                    : 'bg-gradient-to-t from-cyan-600/90 via-teal-400/90 to-cyan-300/95 shadow-cyan-400/30'
                }`}
              />
            ))}
          </div>

          {/* Floating 3D Sub-Cards with True Z-Depth */}
          <div className="grid grid-cols-3 gap-2.5 pt-1" style={{ transform: 'translateZ(42px)' }}>
            <div className="p-3 rounded-xl bg-white/[0.06] border border-white/15 shadow-lg shadow-black/40 backdrop-blur-md">
              <div className="flex items-center space-x-1.5 text-[10px] text-slate-300">
                <ShieldCheck className="w-3.5 h-3.5 text-violet-400" />
                <span>Lifecycle</span>
              </div>
              <div className="text-xs font-bold text-white font-mono mt-1">
                {illustrative ? 'Auto-Sync' : activeSubs}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white/[0.06] border border-white/15 shadow-lg shadow-black/40 backdrop-blur-md">
              <div className="flex items-center space-x-1.5 text-[10px] text-slate-300">
                <FileCheck2 className="w-3.5 h-3.5 text-cyan-400" />
                <span>Invoices</span>
              </div>
              <div className="text-xs font-bold text-white font-mono mt-1">
                {illustrative ? 'Tax + PDF' : invoiceCount}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white/[0.06] border border-white/15 shadow-lg shadow-black/40 backdrop-blur-md">
              <div className="flex items-center space-x-1.5 text-[10px] text-slate-300">
                <CreditCard className="w-3.5 h-3.5 text-teal-400" />
                <span>Dunning</span>
              </div>
              <div className="text-xs font-bold text-teal-300 mt-1">
                {illustrative ? '1-3-7 Retry' : '80/20 Live'}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
