import {
  startOfDay,
  endOfDay,
  subDays,
  startOfWeek,
  endOfWeek,
  subWeeks,
  startOfMonth,
  endOfMonth,
  subMonths,
  startOfQuarter,
  endOfQuarter,
  subQuarters,
  differenceInMilliseconds,
  format,
  isWithinInterval,
  parseISO,
} from 'date-fns';
import type { DatePreset, DateRange, LeadStatus } from '../types/crm';

export function formatINR(amount: number | string | null | undefined, compact = false): string {
  const num = Number(amount ?? 0);
  if (Number.isNaN(num)) return '₹0';
  if (compact) {
    const abs = Math.abs(num);
    if (abs >= 10000000) return `₹${(num / 10000000).toFixed(2)}Cr`;
    if (abs >= 100000) return `₹${(num / 100000).toFixed(2)}L`;
    if (abs >= 1000) return `₹${(num / 1000).toFixed(1)}k`;
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat('en-IN').format(Math.round(n));
}

export function formatPercent(n: number, decimals = 0): string {
  if (!Number.isFinite(n)) return '0%';
  return `${n.toFixed(decimals)}%`;
}

export function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return '0s';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
}

export function formatDateShort(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  try {
    return format(parseISO(dateStr), 'dd MMM yyyy');
  } catch {
    return dateStr;
  }
}

export function formatDateTime(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  try {
    return format(parseISO(dateStr), 'dd MMM, h:mm a');
  } catch {
    return dateStr;
  }
}

export function getDateRange(preset: DatePreset, customStart?: string, customEnd?: string): DateRange {
  const now = new Date();
  let start = startOfMonth(now);
  let end = endOfDay(now);
  let prevStart = startOfMonth(subMonths(now, 1));
  let prevEnd = endOfMonth(subMonths(now, 1));

  switch (preset) {
    case 'today':
      start = startOfDay(now);
      end = endOfDay(now);
      prevStart = startOfDay(subDays(now, 1));
      prevEnd = endOfDay(subDays(now, 1));
      break;
    case 'yesterday':
      start = startOfDay(subDays(now, 1));
      end = endOfDay(subDays(now, 1));
      prevStart = startOfDay(subDays(now, 2));
      prevEnd = endOfDay(subDays(now, 2));
      break;
    case 'this_week':
      start = startOfWeek(now, { weekStartsOn: 1 });
      end = endOfWeek(now, { weekStartsOn: 1 });
      prevStart = startOfWeek(subWeeks(now, 1), { weekStartsOn: 1 });
      prevEnd = endOfWeek(subWeeks(now, 1), { weekStartsOn: 1 });
      break;
    case 'last_week':
      start = startOfWeek(subWeeks(now, 1), { weekStartsOn: 1 });
      end = endOfWeek(subWeeks(now, 1), { weekStartsOn: 1 });
      prevStart = startOfWeek(subWeeks(now, 2), { weekStartsOn: 1 });
      prevEnd = endOfWeek(subWeeks(now, 2), { weekStartsOn: 1 });
      break;
    case 'this_month':
      start = startOfMonth(now);
      end = endOfMonth(now);
      prevStart = startOfMonth(subMonths(now, 1));
      prevEnd = endOfMonth(subMonths(now, 1));
      break;
    case 'last_month':
      start = startOfMonth(subMonths(now, 1));
      end = endOfMonth(subMonths(now, 1));
      prevStart = startOfMonth(subMonths(now, 2));
      prevEnd = endOfMonth(subMonths(now, 2));
      break;
    case 'this_quarter':
      start = startOfQuarter(now);
      end = endOfQuarter(now);
      prevStart = startOfQuarter(subQuarters(now, 1));
      prevEnd = endOfQuarter(subQuarters(now, 1));
      break;
    case 'custom':
      if (customStart && customEnd) {
        start = startOfDay(parseISO(customStart));
        end = endOfDay(parseISO(customEnd));
        const span = Math.max(differenceInMilliseconds(end, start), 86400000);
        prevEnd = new Date(start.getTime() - 1);
        prevStart = new Date(prevEnd.getTime() - span);
      }
      break;
  }

  return { preset, start, end, prevStart, prevEnd };
}

export function inDateRange(dateStr: string | null | undefined, start: Date, end: Date): boolean {
  if (!dateStr) return false;
  try {
    const d = parseISO(dateStr);
    return isWithinInterval(d, { start, end });
  } catch {
    return false;
  }
}

export function calcDelta(current: number, previous: number): { pct: number; isUp: boolean } {
  if (previous === 0) {
    return { pct: current > 0 ? 100 : 0, isUp: current >= 0 };
  }
  const pct = ((current - previous) / previous) * 100;
  return { pct: Math.round(Math.abs(pct)), isUp: pct >= 0 };
}

export function getStatusBadgeClass(status: LeadStatus | string): string {
  switch (status) {
    case 'Won':
    case 'Paid':
    case 'Completed':
    case 'Reviewed':
      return 'bg-[#ECFDF3] text-[#15803D] border-[#BBF7D0]';
    case 'Lost':
    case 'Cancelled':
    case 'Overdue':
    case 'Urgent':
      return 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]';
    case 'Negotiation':
    case 'Proposal Sent':
    case 'Partial':
    case 'High':
      return 'bg-[#FDF4E0] text-[#976B12] border-[#EFE0BE]';
    case 'Meeting Booked':
    case 'Demo Presented':
    case 'Booked':
      return 'bg-[#EEF2FF] text-[#3730A3] border-[#C7D2FE]';
    case 'Interested':
    case 'Connected':
      return 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]';
    default:
      return 'bg-[#F5F2EC] text-[#5C574F] border-[#E4DDD0]';
  }
}

export function getGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good Morning';
  if (hr < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('');
}
