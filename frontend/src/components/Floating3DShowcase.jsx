import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, CreditCard, FileCheck2, ShieldCheck } from 'lucide-react';

/**
 * Floating 3D Perspective Browser/Dashboard Frame with live mouse-reactive tilt
 * and layered 3D floating fintech badges. Used on Landing & Overview Hero.
 */
export default function Floating3DShowcase({
  mrr = 0,
  activeSubs = 0,
  invoiceCount = 0,
  compact = false,
}) {
  const [tilt, setTilt] = useState({ rx: 6, ry: -10 });

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 14, ry: px * 16 });
  };

  const resetTilt = () => setTilt({ rx: 6, ry: -10 });

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={resetTilt}
      className={`relative select-none ${compact ? 'py-2' : 'py-6'}`}
      style={{ perspective: '1400px' }}
    >
      {/* Animated glowing light ray behind 3D frame */}
      <div className="absolute -inset-4 bg-gradient-to-tr from-violet-600/25 via-fuchsia-500/10 to-cyan-400/25 rounded-3xl blur-2xl opacity-75 animate-pulse pointer-events-none" />

      <motion.div
        animate={{
          rotateX: tilt.rx,
          rotateY: tilt.ry,
          y: [0, -8, 0],
        }}
        transition={{
          rotateX: { type: 'spring', stiffness: 160, damping: 20 },
          rotateY: { type: 'spring', stiffness: 160, damping: 20 },
          y: { duration: 5, repeat: Infinity, ease: 'easeInOut' },
        }}
        style={{ transformStyle: 'preserve-3d' }}
        className="relative rounded-2xl border border-white/15 bg-[#0D0C1A]/90 backdrop-blur-2xl shadow-2xl shadow-violet-950/60 overflow-hidden"
      >
        {/* Top Browser Chrome */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-white/[0.04] border-b border-white/[0.08]">
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-teal-400/80" />
          </div>
          <div className="px-3 py-0.5 rounded-full bg-white/[0.05] border border-white/10 text-[10px] font-mono text-slate-300">
            app.billflow.io/live-engine
          </div>
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
        </div>

        {/* Inner 3D Telemetry Content */}
        <div className={`p-5 ${compact ? 'space-y-3' : 'space-y-4'}`}>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[10px] uppercase tracking-widest text-cyan-300 font-semibold">
                Recurring Revenue Engine
              </div>
              <div className="text-lg font-bold text-white mt-0.5">
                ${Number(mrr || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                <span className="text-xs font-normal text-slate-400 ml-1.5">MRR</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500/30 to-cyan-500/30 border border-white/15 flex items-center justify-center text-cyan-300">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>

          {/* Animated 3D Mini Bars */}
          <div className="grid grid-cols-6 gap-1.5 items-end h-14 pt-2">
            {[42, 65, 54, 82, 74, 96].map((h, i) => (
              <motion.div
                key={i}
                initial={{ scaleY: 0.3 }}
                animate={{ scaleY: [0.75, 1, 0.82, 1] }}
                transition={{ duration: 3 + i * 0.4, repeat: Infinity, ease: 'easeInOut' }}
                style={{ height: `${h}%`, transformOrigin: 'bottom' }}
                className={`rounded-t-md bg-gradient-to-t ${
                  i % 2 === 0
                    ? 'from-violet-600/80 to-fuchsia-400/90'
                    : 'from-cyan-500/80 to-teal-300/90'
                }`}
              />
            ))}
          </div>

          {/* Floating 3D Sub-Cards */}
          <div className="grid grid-cols-3 gap-2 pt-1" style={{ transform: 'translateZ(26px)' }}>
            <div className="p-2.5 rounded-xl bg-white/[0.05] border border-white/10">
              <div className="flex items-center space-x-1.5 text-[10px] text-slate-400">
                <ShieldCheck className="w-3 h-3 text-violet-400" />
                <span>Active</span>
              </div>
              <div className="text-sm font-bold text-white font-mono mt-0.5">{activeSubs}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-white/[0.05] border border-white/10">
              <div className="flex items-center space-x-1.5 text-[10px] text-slate-400">
                <FileCheck2 className="w-3 h-3 text-cyan-400" />
                <span>Invoices</span>
              </div>
              <div className="text-sm font-bold text-white font-mono mt-0.5">{invoiceCount}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-white/[0.05] border border-white/10">
              <div className="flex items-center space-x-1.5 text-[10px] text-slate-400">
                <CreditCard className="w-3 h-3 text-teal-400" />
                <span>Gateway</span>
              </div>
              <div className="text-[11px] font-bold text-teal-300 mt-1">80/20 Live</div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
