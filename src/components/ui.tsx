import React from 'react';
import { X, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { getInitials, getStatusBadgeClass } from '../lib/format';

export const Avatar: React.FC<{
  name: string;
  src?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}> = ({ name, src, size = 'md', className = '' }) => {
  const sizeMap = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-16 h-16 text-lg',
  };
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`${sizeMap[size]} rounded-full object-cover bg-[#F4F1EA] border border-[#E6DFD2] shrink-0 ${className}`}
      />
    );
  }
  return (
    <div
      className={`${sizeMap[size]} rounded-full bg-[#141414] text-[#F6E5BE] font-semibold flex items-center justify-center shrink-0 border border-[#2C2A26] ${className}`}
    >
      {getInitials(name || 'FP')}
    </div>
  );
};

export const StatusBadge: React.FC<{ status: string; className?: string }> = ({ status, className = '' }) => (
  <span
    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${getStatusBadgeClass(status)} ${className}`}
  >
    {status}
  </span>
);

export const ProgressBar: React.FC<{
  value: number;
  max?: number;
  color?: 'dark' | 'gold' | 'emerald' | 'crimson';
  height?: string;
  className?: string;
}> = ({ value, max = 100, color = 'dark', height = 'h-1.5', className = '' }) => {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  const barColor =
    color === 'gold'
      ? 'bg-[#B5821A]'
      : color === 'emerald'
      ? 'bg-[#15803D]'
      : color === 'crimson'
      ? 'bg-[#B91C1C]'
      : 'bg-[#141414]';
  return (
    <div className={`w-full ${height} rounded-full bg-[#ECE7DD] overflow-hidden ${className}`}>
      <div
        className={`${height} rounded-full transition-all duration-500 ease-out ${barColor}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
};

export const KpiCard: React.FC<{
  label: string;
  value: string;
  icon: React.ReactNode;
  targetText?: string;
  achievementPct?: number;
  deltaPct?: number;
  deltaUp?: boolean;
  deltaLabel?: string;
  highlight?: boolean;
  onClick?: () => void;
}> = ({
  label,
  value,
  icon,
  targetText,
  achievementPct,
  deltaPct = 0,
  deltaUp = true,
  deltaLabel = 'vs prev',
  highlight = false,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`text-left w-full p-4 sm:p-5 transition-all duration-200 hover:-translate-y-0.5 ${
      highlight ? 'card-parchment' : 'card-surface'
    } ${onClick ? 'cursor-pointer' : 'cursor-default'}`}
  >
    <div className="flex items-start justify-between gap-2 mb-3">
      <div
        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
          highlight ? 'bg-[#FFFFFF] text-[#B5821A] border border-[#EFE0BE]' : 'bg-[#F5F2EC] text-[#141414]'
        }`}
      >
        {icon}
      </div>
      <span
        className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${
          deltaUp ? 'bg-[#ECFDF3] text-[#15803D]' : 'bg-[#FEF2F2] text-[#B91C1C]'
        }`}
      >
        {deltaUp ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
        {deltaPct}% {deltaLabel}
      </span>
    </div>
    <div className="text-[22px] sm:text-[26px] font-bold tracking-tight text-[#141414] tabular-nums leading-none">
      {value}
    </div>
    <div className="text-[12px] font-medium text-[#6E6A63] mt-1.5 flex items-center justify-between gap-2">
      <span className="truncate">{label}</span>
      {achievementPct !== undefined && (
        <span className="text-[11px] font-bold text-[#141414] tabular-nums">{Math.round(achievementPct)}%</span>
      )}
    </div>
    {(achievementPct !== undefined || targetText) && (
      <div className="mt-3 space-y-1.5">
        {achievementPct !== undefined && (
          <ProgressBar
            value={achievementPct}
            color={achievementPct >= 100 ? 'emerald' : achievementPct >= 65 ? 'gold' : 'dark'}
          />
        )}
        {targetText && <div className="text-[11px] text-[#847E75] tabular-nums">{targetText}</div>}
      </div>
    )}
  </button>
);

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, maxWidth = 'max-w-lg', children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/40 backdrop-blur-[2px]">
      <div
        className={`w-full ${maxWidth} bg-[#FFFFFF] rounded-t-[26px] sm:rounded-[26px] border border-[#E8E2D7] shadow-2xl max-h-[92vh] flex flex-col overflow-hidden`}
      >
        <div className="flex items-start justify-between px-5 sm:px-6 py-4 border-b border-[#EFEAE1] shrink-0">
          <div>
            <h3 className="text-lg font-bold text-[#141414] tracking-tight">{title}</h3>
            {subtitle && <p className="text-xs text-[#6E6A63] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F5F2EC] hover:bg-[#EAE4D9] flex items-center justify-center text-[#141414] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 sm:p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="card-surface p-10 text-center flex flex-col items-center justify-center">
    <div className="w-12 h-12 rounded-full bg-[#FDF4E0] text-[#B5821A] flex items-center justify-center mb-3">
      {icon}
    </div>
    <h4 className="text-base font-bold text-[#141414]">{title}</h4>
    <p className="text-sm text-[#6E6A63] mt-1 max-w-sm">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const FieldLabel: React.FC<{ children: React.ReactNode; required?: boolean }> = ({
  children,
  required,
}) => (
  <label className="block text-xs font-semibold text-[#4A463F] mb-1.5">
    {children}
    {required && <span className="text-[#B91C1C] ml-0.5">*</span>}
  </label>
);

export const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] border border-[#E5DFD3] text-sm text-[#141414] placeholder:text-[#9A948A] focus:outline-none focus:ring-2 focus:ring-[#B5821A]/30 focus:border-[#B5821A] transition-colors';

export const selectCls =
  'w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] border border-[#E5DFD3] text-sm text-[#141414] focus:outline-none focus:ring-2 focus:ring-[#B5821A]/30 focus:border-[#B5821A] transition-colors';
