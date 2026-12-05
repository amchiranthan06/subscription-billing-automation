import React from 'react';

/**
 * Reusable KPI Stat Card for the Overview Dashboard.
 */
export function KpiCard({ title, value, subtitle, icon: Icon, iconBg = 'bg-indigo-50', iconColor = 'text-indigo-600', accentText = 'text-slate-900' }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-shadow duration-200">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold text-slate-500 tracking-wide">{title}</span>
        {Icon && (
          <div className={`w-9 h-9 rounded-xl ${iconBg} ${iconColor} flex items-center justify-center`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <div className={`text-2xl sm:text-3xl font-bold tracking-tight tabular-nums ${accentText}`}>
        {value}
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
 * Unified Status Pill Badge across Invoices, Subscriptions, Payments & Refunds.
 */
export function StatusBadge({ status }) {
  const s = (status || '').toLowerCase();
  const styles = {
    active: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20',
    paid: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20',
    success: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20',
    recovered: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20',
    trial: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600/20',
    unpaid: 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/20',
    pending: 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/20',
    past_due: 'bg-orange-50 text-orange-700 ring-1 ring-orange-600/20',
    refunded: 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/20',
    paused: 'bg-slate-100 text-slate-600 ring-1 ring-slate-500/20',
    draft: 'bg-slate-100 text-slate-600 ring-1 ring-slate-500/20',
    failed: 'bg-rose-50 text-rose-700 ring-1 ring-rose-600/20',
    cancelled: 'bg-rose-50 text-rose-700 ring-1 ring-rose-600/20',
    void: 'bg-slate-100 text-slate-500 ring-1 ring-slate-400/20',
  };

  const cls = styles[s] || 'bg-slate-100 text-slate-600 ring-1 ring-slate-400/20';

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
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">{title}</h2>
        {description && (
          <p className="text-xs sm:text-sm text-slate-500 mt-1">{description}</p>
        )}
      </div>
      {actions && <div className="flex items-center flex-wrap gap-2.5">{actions}</div>}
    </div>
  );
}

/**
 * Clean White Card Container.
 */
export function SurfaceCard({ children, className = '' }) {
  return (
    <div className={`bg-white rounded-2xl border border-slate-200/80 shadow-sm ${className}`}>
      {children}
    </div>
  );
}
