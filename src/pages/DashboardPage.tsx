import React, { useMemo, useState } from 'react';
import {
  Phone,
  PhoneCall,
  UserCheck,
  Sparkles,
  Users,
  CalendarCheck,
  CalendarCheck2,
  FileText,
  Trophy,
  IndianRupee,
  TrendingUp,
  Target,
  ArrowRight,
  Clock,
  AlertCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { format, subDays, startOfDay, endOfDay, parseISO, isWithinInterval } from 'date-fns';
import { useAuth } from '../context/AuthContext';
import { useCRM } from '../context/CRMDataContext';
import { Avatar, KpiCard, ProgressBar, StatusBadge } from '../components/ui';
import {
  formatINR,
  formatNumber,
  formatPercent,
  getDateRange,
  inDateRange,
  calcDelta,
  getGreeting,
  formatDateTime,
} from '../lib/format';
import type { DatePreset, Lead, PageKey } from '../types/crm';

const DATE_PRESETS: { key: DatePreset; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'this_week', label: 'This Week' },
  { key: 'last_week', label: 'Last Week' },
  { key: 'this_month', label: 'This Month' },
  { key: 'last_month', label: 'Last Month' },
  { key: 'this_quarter', label: 'Quarter' },
  { key: 'custom', label: 'Custom' },
];

export const DashboardPage: React.FC<{
  onNavigate: (p: PageKey) => void;
  onSelectLead: (lead: Lead) => void;
  onQuickLogCall: (lead?: Lead) => void;
}> = ({ onNavigate, onSelectLead, onQuickLogCall }) => {
  const { employee } = useAuth();
  const { leads, calls, meetings, deals, activities, followUps, targets, employees } = useCRM();

  const [preset, setPreset] = useState<DatePreset>('this_month');
  const [customStart, setCustomStart] = useState(format(subDays(new Date(), 14), 'yyyy-MM-dd'));
  const [customEnd, setCustomEnd] = useState(format(new Date(), 'yyyy-MM-dd'));

  const range = useMemo(
    () => getDateRange(preset, customStart, customEnd),
    [preset, customStart, customEnd]
  );

  // Scoped target sum for current user role / current month
  const currentMonth = format(new Date(), 'yyyy-MM');
  const activeTargets = useMemo(() => {
    const monthTargets = targets.filter((t) => t.period_month === currentMonth);
    if (employee?.role === 'executive') {
      return monthTargets.filter((t) => t.employee_id === employee.id);
    }
    return monthTargets;
  }, [targets, employee, currentMonth]);

  const targetTotals = useMemo(() => {
    return activeTargets.reduce(
      (acc, t) => ({
        dailyCalls: acc.dailyCalls + t.daily_call_target,
        monthlyCalls: acc.monthlyCalls + t.monthly_call_target,
        monthlyMeetings: acc.monthlyMeetings + t.monthly_meeting_target,
        monthlyDeals: acc.monthlyDeals + t.monthly_deal_target,
        monthlyRevenue: acc.monthlyRevenue + Number(t.monthly_revenue_target),
        dailyLeads: acc.dailyLeads + t.daily_lead_target,
      }),
      {
        dailyCalls: 0,
        monthlyCalls: 0,
        monthlyMeetings: 0,
        monthlyDeals: 0,
        monthlyRevenue: 0,
        dailyLeads: 0,
      }
    );
  }, [activeTargets]);

  const metrics = useMemo(() => {
    const todayStart = startOfDay(new Date());
    const todayEnd = endOfDay(new Date());
    const monthRange = getDateRange('this_month');

    const callsToday = calls.filter((c) => inDateRange(c.call_date, todayStart, todayEnd)).length;
    const callsYesterday = calls.filter((c) =>
      inDateRange(c.call_date, startOfDay(subDays(new Date(), 1)), endOfDay(subDays(new Date(), 1)))
    ).length;

    const callsThisMonth = calls.filter((c) =>
      inDateRange(c.call_date, monthRange.start, monthRange.end)
    ).length;
    const callsLastMonth = calls.filter((c) =>
      inDateRange(c.call_date, monthRange.prevStart, monthRange.prevEnd)
    ).length;

    const rangeCalls = calls.filter((c) => inDateRange(c.call_date, range.start, range.end));
    const prevCalls = calls.filter((c) => inDateRange(c.call_date, range.prevStart, range.prevEnd));

    const connectedDispositions = ['Connected', 'Interested', 'Callback Requested'];
    const connected = rangeCalls.filter((c) => connectedDispositions.includes(c.disposition)).length;
    const prevConnected = prevCalls.filter((c) => connectedDispositions.includes(c.disposition)).length;

    const interested = rangeCalls.filter((c) => c.disposition === 'Interested').length;
    const prevInterested = prevCalls.filter((c) => c.disposition === 'Interested').length;

    const newLeads = leads.filter((l) => inDateRange(l.date_added, range.start, range.end)).length;
    const prevNewLeads = leads.filter((l) => inDateRange(l.date_added, range.prevStart, range.prevEnd)).length;

    const rangeMeetings = meetings.filter((m) => inDateRange(m.scheduled_at, range.start, range.end));
    const prevMeetings = meetings.filter((m) => inDateRange(m.scheduled_at, range.prevStart, range.prevEnd));
    const meetingsBooked = rangeMeetings.filter((m) => m.status !== 'Cancelled').length;
    const prevMeetingsBooked = prevMeetings.filter((m) => m.status !== 'Cancelled').length;
    const meetingsCompleted = rangeMeetings.filter((m) => m.status === 'Completed').length;
    const prevMeetingsCompleted = prevMeetings.filter((m) => m.status === 'Completed').length;

    const proposalsSent = activities.filter(
      (a) => a.activity_type === 'proposal' && inDateRange(a.activity_at, range.start, range.end)
    ).length;
    const prevProposalsSent = activities.filter(
      (a) => a.activity_type === 'proposal' && inDateRange(a.activity_at, range.prevStart, range.prevEnd)
    ).length;

    const wonDeals = deals.filter(
      (d) => d.status === 'Won' && inDateRange(d.closing_date, range.start, range.end)
    );
    const prevWonDeals = deals.filter(
      (d) => d.status === 'Won' && inDateRange(d.closing_date, range.prevStart, range.prevEnd)
    );

    const dealsClosed = wonDeals.length;
    const prevDealsClosed = prevWonDeals.length;

    const revenue = wonDeals.reduce((sum, d) => sum + Number(d.amount || 0), 0);
    const prevRevenue = prevWonDeals.reduce((sum, d) => sum + Number(d.amount || 0), 0);

    const convRate = newLeads > 0 ? (dealsClosed / newLeads) * 100 : 0;
    const prevConvRate = prevNewLeads > 0 ? (prevDealsClosed / prevNewLeads) * 100 : 0;

    const targetAch =
      targetTotals.monthlyRevenue > 0 ? (revenue / targetTotals.monthlyRevenue) * 100 : 0;

    return {
      callsToday,
      callsTodayDelta: calcDelta(callsToday, callsYesterday),
      callsThisMonth,
      callsMonthDelta: calcDelta(callsThisMonth, callsLastMonth),
      connected,
      connectedDelta: calcDelta(connected, prevConnected),
      interested,
      interestedDelta: calcDelta(interested, prevInterested),
      newLeads,
      newLeadsDelta: calcDelta(newLeads, prevNewLeads),
      meetingsBooked,
      meetingsBookedDelta: calcDelta(meetingsBooked, prevMeetingsBooked),
      meetingsCompleted,
      meetingsCompletedDelta: calcDelta(meetingsCompleted, prevMeetingsCompleted),
      proposalsSent,
      proposalsDelta: calcDelta(proposalsSent, prevProposalsSent),
      dealsClosed,
      dealsDelta: calcDelta(dealsClosed, prevDealsClosed),
      revenue,
      revenueDelta: calcDelta(revenue, prevRevenue),
      convRate,
      convDelta: calcDelta(convRate, prevConvRate),
      targetAch,
    };
  }, [calls, leads, meetings, activities, deals, range, targetTotals]);

  // Featured AI/Smart Insight lead (highest potential value in Negotiation / Proposal Sent)
  const featuredLead = useMemo(() => {
    const candidates = leads
      .filter((l) => ['Negotiation', 'Proposal Sent', 'Demo Presented', 'Interested'].includes(l.status))
      .sort((a, b) => b.win_probability * b.potential_value - a.win_probability * a.potential_value);
    return candidates[0] || leads[0] || null;
  }, [leads]);

  // 7-day activity trend chart
  const trendData = useMemo(() => {
    return Array.from({ length: 7 }).map((_, idx) => {
      const day = subDays(new Date(), 6 - idx);
      const s = startOfDay(day);
      const e = endOfDay(day);
      const dayCalls = calls.filter((c) => {
        try {
          return isWithinInterval(parseISO(c.call_date), { start: s, end: e });
        } catch {
          return false;
        }
      }).length;
      const dayLeads = leads.filter((l) => {
        try {
          return isWithinInterval(parseISO(l.date_added), { start: s, end: e });
        } catch {
          return false;
        }
      }).length;
      const dayRev = deals
        .filter((d) => {
          if (d.status !== 'Won') return false;
          try {
            return isWithinInterval(parseISO(d.closing_date), { start: s, end: e });
          } catch {
            return false;
          }
        })
        .reduce((acc, d) => acc + Number(d.amount || 0), 0);
      return {
        label: format(day, 'EEE'),
        calls: dayCalls,
        leads: dayLeads,
        revenue: Math.round(dayRev / 1000),
      };
    });
  }, [calls, leads, deals]);

  // Top pending & overdue follow-ups
  const urgentFollowUps = useMemo(
    () =>
      followUps
        .filter((f) => f.status === 'Pending')
        .sort((a, b) => new Date(a.due_at).getTime() - new Date(b.due_at).getTime())
        .slice(0, 4),
    [followUps]
  );

  // Quick leaderboard snapshot
  const leaderboard = useMemo(() => {
    const execs = employees.filter((e) => e.role !== 'admin');
    return execs
      .map((emp) => {
        const rev = deals
          .filter((d) => d.status === 'Won' && d.employee_id === emp.id)
          .reduce((s, d) => s + Number(d.amount || 0), 0);
        const empDeals = deals.filter((d) => d.status === 'Won' && d.employee_id === emp.id).length;
        const empCalls = calls.filter((c) => c.employee_id === emp.id).length;
        return { emp, rev, empDeals, empCalls };
      })
      .sort((a, b) => b.rev - a.rev)
      .slice(0, 4);
  }, [employees, deals, calls]);

  const firstName = employee?.full_name.split(' ')[0] || 'Founder';

  return (
    <div className="space-y-6">
      {/* Header Greeting + Date Filters */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#7A746A] mb-1">
            {getGreeting()}, {firstName}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#141414]">
            Ready to seal some{' '}
            <span className="text-[#8C857B] font-semibold">deals today?</span>
          </h1>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {DATE_PRESETS.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => setPreset(p.key)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  preset === p.key
                    ? 'bg-[#141414] text-white shadow-sm'
                    : 'bg-white text-[#5E5950] border border-[#E6DFD2] hover:bg-[#FAF8F4]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          {preset === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="px-2.5 py-1.5 rounded-full bg-white border border-[#E6DFD2] text-xs"
              />
              <span className="text-xs text-[#6E6A63]">to</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="px-2.5 py-1.5 rounded-full bg-white border border-[#E6DFD2] text-xs"
              />
            </div>
          )}
        </div>
      </div>

      {/* Featured Smart Insight Card (mirrors reference screenshot hero card) */}
      {featuredLead && (
        <div className="card-parchment p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white border border-[#EADBB7] text-[11px] font-bold text-[#976B12]">
                <Sparkles className="w-3 h-3" /> Smart Insight
              </span>
              <span className="text-[11px] font-medium text-[#7A6A49]">Highest closing priority</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[#141414]">
              Contact {featuredLead.contact_person} today
            </h2>
            <p className="text-xs sm:text-sm text-[#5C5343]">
              <span className="font-semibold text-[#141414]">{featuredLead.business_name}</span> —{' '}
              <span className="font-bold tabular-nums">{formatINR(featuredLead.potential_value)}</span> deal in{' '}
              <span className="font-semibold">{featuredLead.status}</span> has a{' '}
              <span className="font-bold text-[#976B12]">{featuredLead.win_probability}%</span> win probability.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onQuickLogCall(featuredLead)}
              className="px-5 py-2.5 rounded-full bg-[#B5821A] hover:bg-[#976B12] text-white text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors shadow-sm cursor-pointer"
            >
              <Phone className="w-4 h-4" /> Call {featuredLead.contact_person.split(' ')[0]}
            </button>
            <button
              type="button"
              onClick={() => onSelectLead(featuredLead)}
              className="px-5 py-2.5 rounded-full bg-white hover:bg-[#FAF8F4] text-[#141414] border border-[#E6D6B0] text-xs sm:text-sm font-bold transition-colors cursor-pointer"
            >
              View Lead
            </button>
          </div>
        </div>
      )}

      {/* 12 Dynamic KPI Cards Grid */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-[#141414]">Performance Overview</h3>
          <span className="text-[11px] font-medium text-[#6E6A63]">
            {format(range.start, 'dd MMM')} – {format(range.end, 'dd MMM yyyy')}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4">
          <KpiCard
            label="Total Calls Today"
            value={formatNumber(metrics.callsToday)}
            icon={<PhoneCall className="w-4 h-4" />}
            deltaPct={metrics.callsTodayDelta.pct}
            deltaUp={metrics.callsTodayDelta.isUp}
            deltaLabel="vs yest"
            achievementPct={targetTotals.dailyCalls > 0 ? (metrics.callsToday / targetTotals.dailyCalls) * 100 : undefined}
            targetText={`Target: ${formatNumber(targetTotals.dailyCalls || 50)} calls/day`}
            onClick={() => onNavigate('activities')}
          />
          <KpiCard
            label="Total Calls This Month"
            value={formatNumber(metrics.callsThisMonth)}
            icon={<Phone className="w-4 h-4" />}
            deltaPct={metrics.callsMonthDelta.pct}
            deltaUp={metrics.callsMonthDelta.isUp}
            deltaLabel="vs last mo"
            achievementPct={targetTotals.monthlyCalls > 0 ? (metrics.callsThisMonth / targetTotals.monthlyCalls) * 100 : undefined}
            targetText={`Target: ${formatNumber(targetTotals.monthlyCalls || 1000)} calls`}
            onClick={() => onNavigate('activities')}
          />
          <KpiCard
            label="Connected Calls"
            value={formatNumber(metrics.connected)}
            icon={<UserCheck className="w-4 h-4" />}
            deltaPct={metrics.connectedDelta.pct}
            deltaUp={metrics.connectedDelta.isUp}
            targetText="Connected, Interested & Callbacks"
            onClick={() => onNavigate('activities')}
          />
          <KpiCard
            label="Interested Prospects"
            value={formatNumber(metrics.interested)}
            icon={<Sparkles className="w-4 h-4" />}
            deltaPct={metrics.interestedDelta.pct}
            deltaUp={metrics.interestedDelta.isUp}
            targetText="High-intent call dispositions"
            onClick={() => onNavigate('leads')}
          />
          <KpiCard
            label="New Leads Generated"
            value={formatNumber(metrics.newLeads)}
            icon={<Users className="w-4 h-4" />}
            deltaPct={metrics.newLeadsDelta.pct}
            deltaUp={metrics.newLeadsDelta.isUp}
            targetText={`Active pipeline: ${leads.filter((l) => !['Won', 'Lost'].includes(l.status)).length}`}
            onClick={() => onNavigate('leads')}
          />
          <KpiCard
            label="Meetings Booked"
            value={formatNumber(metrics.meetingsBooked)}
            icon={<CalendarCheck className="w-4 h-4" />}
            deltaPct={metrics.meetingsBookedDelta.pct}
            deltaUp={metrics.meetingsBookedDelta.isUp}
            achievementPct={targetTotals.monthlyMeetings > 0 ? (metrics.meetingsBooked / targetTotals.monthlyMeetings) * 100 : undefined}
            targetText={`Target: ${formatNumber(targetTotals.monthlyMeetings || 40)} meetings`}
            onClick={() => onNavigate('activities')}
          />
          <KpiCard
            label="Meetings Completed"
            value={formatNumber(metrics.meetingsCompleted)}
            icon={<CalendarCheck2 className="w-4 h-4" />}
            deltaPct={metrics.meetingsCompletedDelta.pct}
            deltaUp={metrics.meetingsCompletedDelta.isUp}
            targetText="Completed discovery & demos"
            onClick={() => onNavigate('activities')}
          />
          <KpiCard
            label="Proposals Sent"
            value={formatNumber(metrics.proposalsSent)}
            icon={<FileText className="w-4 h-4" />}
            deltaPct={metrics.proposalsDelta.pct}
            deltaUp={metrics.proposalsDelta.isUp}
            targetText="Commercial decks delivered"
            onClick={() => onNavigate('leads')}
          />
          <KpiCard
            label="Deals Closed"
            value={formatNumber(metrics.dealsClosed)}
            icon={<Trophy className="w-4 h-4" />}
            deltaPct={metrics.dealsDelta.pct}
            deltaUp={metrics.dealsDelta.isUp}
            achievementPct={targetTotals.monthlyDeals > 0 ? (metrics.dealsClosed / targetTotals.monthlyDeals) * 100 : undefined}
            targetText={`Target: ${formatNumber(targetTotals.monthlyDeals || 12)} deals`}
            onClick={() => onNavigate('deals')}
          />
          <KpiCard
            label="Total Revenue Generated"
            value={formatINR(metrics.revenue)}
            icon={<IndianRupee className="w-4 h-4" />}
            highlight
            deltaPct={metrics.revenueDelta.pct}
            deltaUp={metrics.revenueDelta.isUp}
            achievementPct={metrics.targetAch}
            targetText={`Target: ${formatINR(targetTotals.monthlyRevenue || 465000)}`}
            onClick={() => onNavigate('deals')}
          />
          <KpiCard
            label="Conversion Rate"
            value={formatPercent(metrics.convRate, 1)}
            icon={<TrendingUp className="w-4 h-4" />}
            deltaPct={metrics.convDelta.pct}
            deltaUp={metrics.convDelta.isUp}
            targetText="Deals won ÷ new leads"
            onClick={() => onNavigate('analytics')}
          />
          <KpiCard
            label="Target Achievement"
            value={formatPercent(metrics.targetAch, 0)}
            icon={<Target className="w-4 h-4" />}
            deltaPct={metrics.revenueDelta.pct}
            deltaUp={metrics.targetAch >= 65}
            achievementPct={metrics.targetAch}
            targetText="Based on monthly revenue goal"
            onClick={() => onNavigate('targets')}
          />
        </div>
      </section>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 card-surface p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#141414]">Revenue Momentum (Last 7 Days)</h3>
              <p className="text-[11px] text-[#6E6A63]">Booked revenue in ₹ thousands</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-semibold text-[#976B12] hover:underline flex items-center gap-1 cursor-pointer"
            >
              Full Analytics <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="goldFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#B5821A" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#B5821A" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE1" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6E6A63' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#6E6A63' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v}k`} />
                <Tooltip
                  contentStyle={{ borderRadius: 14, border: '1px solid #EAE4D9', fontSize: 12 }}
                  formatter={(value: unknown) => [`₹${value}k`, 'Revenue']}
                />
                <Area type="monotone" dataKey="revenue" stroke="#B5821A" strokeWidth={2.5} fill="url(#goldFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 card-surface p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#141414]">Calls vs Leads (Last 7 Days)</h3>
              <p className="text-[11px] text-[#6E6A63]">Daily outbound activity volume</p>
            </div>
          </div>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE1" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6E6A63' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#6E6A63' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 14, border: '1px solid #EAE4D9', fontSize: 12 }} />
                <Bar dataKey="calls" name="Calls" fill="#141414" radius={[6, 6, 0, 0]} />
                <Bar dataKey="leads" name="Leads" fill="#D5A644" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Follow-Ups & Top Performers Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 card-surface p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-[#141414] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#B5821A]" /> Priority Follow-Ups
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('follow-ups')}
              className="text-xs font-semibold text-[#976B12] hover:underline cursor-pointer"
            >
              See all
            </button>
          </div>
          <div className="space-y-2.5">
            {urgentFollowUps.length === 0 ? (
              <p className="text-xs text-[#6E6A63] py-4 text-center">All caught up! No pending follow-ups.</p>
            ) : (
              urgentFollowUps.map((f) => {
                const isOverdue = new Date(f.due_at).getTime() < Date.now();
                return (
                  <div
                    key={f.id}
                    className={`p-3 rounded-2xl border flex items-center justify-between gap-3 ${
                      isOverdue
                        ? 'bg-[#FEF2F2]/70 border-[#FECACA]'
                        : 'bg-[#FAF8F4] border-[#EAE4D9]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#141414] truncate flex items-center gap-1.5">
                        {isOverdue && <AlertCircle className="w-3.5 h-3.5 text-[#B91C1C] shrink-0" />}
                        {f.title}
                      </div>
                      <div className="text-[11px] text-[#6E6A63] mt-0.5">
                        {f.follow_up_type} · {formatDateTime(f.due_at)}
                      </div>
                    </div>
                    <StatusBadge status={isOverdue ? 'Overdue' : f.priority} />
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-6 card-surface p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-[#141414] flex items-center gap-2">
              <Trophy className="w-4 h-4 text-[#B5821A]" /> Top Performers (Revenue)
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('team')}
              className="text-xs font-semibold text-[#976B12] hover:underline cursor-pointer"
            >
              Leaderboard
            </button>
          </div>
          <div className="space-y-3">
            {leaderboard.map(({ emp, rev, empDeals, empCalls }, idx) => (
              <div key={emp.id} className="flex items-center gap-3">
                <div
                  className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${
                    idx === 0
                      ? 'bg-[#B5821A] text-white'
                      : idx === 1
                      ? 'bg-[#141414] text-white'
                      : 'bg-[#ECE7DD] text-[#5C574F]'
                  }`}
                >
                  {idx + 1}
                </div>
                <Avatar name={emp.full_name} src={emp.avatar_url} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#141414] truncate">{emp.full_name}</span>
                    <span className="text-xs font-bold text-[#141414] tabular-nums">{formatINR(rev)}</span>
                  </div>
                  <div className="text-[11px] text-[#6E6A63] mb-1">
                    {empDeals} deals closed · {empCalls} calls
                  </div>
                  <ProgressBar
                    value={rev}
                    max={leaderboard[0]?.rev || 1}
                    color={idx === 0 ? 'gold' : 'dark'}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
