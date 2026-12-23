import React, { useMemo, useState } from 'react';
import { Trophy, Plus, UserCheck } from 'lucide-react';
import { format } from 'date-fns';
import { useAuth } from '../context/AuthContext';
import { useCRM } from '../context/CRMDataContext';
import { Avatar, ProgressBar, Modal, FieldLabel, inputCls, selectCls } from '../components/ui';
import { formatINR, formatPercent, formatDateShort, getDateRange, inDateRange } from '../lib/format';
import type { UserRole } from '../types/crm';

type RankMetric = 'balanced' | 'revenue' | 'conversion' | 'calls' | 'meetings' | 'deals';

export const TeamPage: React.FC = () => {
  const { employee } = useAuth();
  const { employees, teams, leads, calls, meetings, deals, activities, followUps, targets, createEmployee } = useCRM();

  const [period, setPeriod] = useState<'today' | 'this_week' | 'this_month'>('this_month');
  const [rankBy, setRankBy] = useState<RankMetric>('balanced');
  const [addOpen, setAddOpen] = useState(false);

  const [form, setForm] = useState({
    employee_code: `FP-00${employees.length + 1}`,
    full_name: '',
    email: '',
    phone: '',
    role: 'executive' as UserRole,
    team_id: teams[0]?.id || '',
    title: 'Sales Executive',
  });

  const range = useMemo(() => getDateRange(period), [period]);
  const currentMonth = format(new Date(), 'yyyy-MM');

  const rows = useMemo(() => {
    const scored = employees
      .filter((e) => e.is_active)
      .map((emp) => {
        const empCalls = calls.filter(
          (c) => c.employee_id === emp.id && inDateRange(c.call_date, range.start, range.end)
        ).length;
        const empLeads = leads.filter(
          (l) => l.assigned_to === emp.id && inDateRange(l.date_added, range.start, range.end)
        ).length;
        const empInterested = calls.filter(
          (c) =>
            c.employee_id === emp.id &&
            c.disposition === 'Interested' &&
            inDateRange(c.call_date, range.start, range.end)
        ).length;
        const empMeetings = meetings.filter(
          (m) => m.employee_id === emp.id && inDateRange(m.scheduled_at, range.start, range.end)
        );
        const meetingsBooked = empMeetings.filter((m) => m.status !== 'Cancelled').length;
        const meetingsCompleted = empMeetings.filter((m) => m.status === 'Completed').length;
        const proposals = activities.filter(
          (a) =>
            a.employee_id === emp.id &&
            a.activity_type === 'proposal' &&
            inDateRange(a.activity_at, range.start, range.end)
        ).length;
        const empWonDeals = deals.filter(
          (d) => d.employee_id === emp.id && d.status === 'Won' && inDateRange(d.closing_date, range.start, range.end)
        );
        const dealsClosed = empWonDeals.length;
        const revenue = empWonDeals.reduce((s, d) => s + Number(d.amount || 0), 0);
        const convRate = empLeads > 0 ? (dealsClosed / empLeads) * 100 : 0;

        const empFu = followUps.filter((f) => f.employee_id === emp.id);
        const fuRate = empFu.length > 0 ? (empFu.filter((f) => f.status === 'Completed').length / empFu.length) * 100 : 100;

        const t = targets.find((tg) => tg.employee_id === emp.id && tg.period_month === currentMonth);
        const revTarget = Number(t?.monthly_revenue_target || 100000);
        const targetPct = revTarget > 0 ? (revenue / revTarget) * 100 : 0;

        // Balanced score blends revenue (50%), conversion quality (30%), activity & follow-up (20%)
        const balancedScore =
          Math.min(100, targetPct) * 0.5 +
          Math.min(100, convRate * 2) * 0.3 +
          Math.min(100, empCalls * 1.5 + meetingsCompleted * 10) * 0.2;

        return {
          emp,
          empCalls,
          empLeads,
          empInterested,
          meetingsBooked,
          meetingsCompleted,
          proposals,
          dealsClosed,
          revenue,
          convRate,
          fuRate,
          revTarget,
          targetPct,
          balancedScore,
        };
      });

    return scored.sort((a, b) => {
      if (rankBy === 'revenue') return b.revenue - a.revenue;
      if (rankBy === 'conversion') return b.convRate - a.convRate;
      if (rankBy === 'calls') return b.empCalls - a.empCalls;
      if (rankBy === 'meetings') return b.meetingsCompleted - a.meetingsCompleted;
      if (rankBy === 'deals') return b.dealsClosed - a.dealsClosed;
      return b.balancedScore - a.balancedScore;
    });
  }, [employees, calls, leads, meetings, activities, deals, followUps, targets, range, currentMonth, rankBy]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#141414]">Employee Performance</h1>
          <p className="text-xs text-[#6E6A63]">Balanced rankings blending revenue, conversion quality, and activity execution.</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex p-1 rounded-full bg-white border border-[#E6DFD2]">
            {[
              { k: 'today', l: 'Daily' },
              { k: 'this_week', l: 'Weekly' },
              { k: 'this_month', l: 'Monthly' },
            ].map((p) => (
              <button
                key={p.k}
                type="button"
                onClick={() => setPeriod(p.k as typeof period)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                  period === p.k ? 'bg-[#141414] text-white' : 'text-[#6E6A63]'
                }`}
              >
                {p.l}
              </button>
            ))}
          </div>
          <select
            className="px-3 py-2 rounded-full bg-white border border-[#E6DFD2] text-xs font-bold"
            value={rankBy}
            onChange={(e) => setRankBy(e.target.value as RankMetric)}
          >
            <option value="balanced">Rank: Balanced Score</option>
            <option value="revenue">Rank: Revenue</option>
            <option value="conversion">Rank: Conversion Rate</option>
            <option value="deals">Rank: Deals Closed</option>
            <option value="meetings">Rank: Meetings Done</option>
            <option value="calls">Rank: Calls Made</option>
          </select>
          {employee?.role === 'admin' && (
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="px-4 py-2 rounded-full bg-[#141414] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Employee
            </button>
          )}
        </div>
      </div>

      {/* Top 3 Leaderboard Podium */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {rows.slice(0, 3).map((r, idx) => (
          <div key={r.emp.id} className={idx === 0 ? 'card-parchment p-5' : 'card-surface p-5'}>
            <div className="flex items-center justify-between mb-3">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                  idx === 0 ? 'bg-[#B5821A] text-white' : 'bg-[#141414] text-white'
                }`}
              >
                <Trophy className="w-3 h-3" /> #{idx + 1}
              </span>
              <span className="text-[11px] font-semibold text-[#6E6A63]">{r.emp.employee_code}</span>
            </div>
            <div className="flex items-center gap-3">
              <Avatar name={r.emp.full_name} src={r.emp.avatar_url} size="lg" />
              <div className="min-w-0">
                <div className="text-base font-extrabold text-[#141414] truncate">{r.emp.full_name}</div>
                <div className="text-xs text-[#6E6A63] truncate">{r.emp.title || r.emp.role}</div>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-[#E6D8B8]/70 text-center">
              <div>
                <div className="text-xs font-extrabold tabular-nums">{formatINR(r.revenue, true)}</div>
                <div className="text-[10px] text-[#6E6A63]">Revenue</div>
              </div>
              <div>
                <div className="text-xs font-extrabold tabular-nums">{formatPercent(r.convRate, 1)}</div>
                <div className="text-[10px] text-[#6E6A63]">Conv.</div>
              </div>
              <div>
                <div className="text-xs font-extrabold tabular-nums">{r.dealsClosed}</div>
                <div className="text-[10px] text-[#6E6A63]">Deals</div>
              </div>
            </div>
            <div className="mt-3">
              <div className="flex justify-between text-[10px] font-semibold mb-1">
                <span>Target Achievement</span>
                <span>{Math.round(r.targetPct)}%</span>
              </div>
              <ProgressBar value={r.targetPct} color={idx === 0 ? 'gold' : 'dark'} />
            </div>
          </div>
        ))}
      </div>

      {/* Full Comparison Table */}
      <div className="card-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF8F4] border-b border-[#EFEAE1] text-[#6E6A63] uppercase text-[10px]">
              <tr>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Calls</th>
                <th className="px-4 py-3">Leads</th>
                <th className="px-4 py-3">Interested</th>
                <th className="px-4 py-3">Meetings</th>
                <th className="px-4 py-3">Proposals</th>
                <th className="px-4 py-3">Deals</th>
                <th className="px-4 py-3">Revenue</th>
                <th className="px-4 py-3">Conv %</th>
                <th className="px-4 py-3">Follow-Up %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EDE4]">
              {rows.map((r) => (
                <tr key={r.emp.id} className="hover:bg-[#FFFDF9]">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={r.emp.full_name} src={r.emp.avatar_url} size="sm" />
                      <div>
                        <div className="font-bold text-[#141414]">{r.emp.full_name}</div>
                        <div className="text-[10px] text-[#6E6A63]">{r.emp.employee_code} · {r.emp.role}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap text-[#6E6A63]">{formatDateShort(r.emp.joining_date)}</td>
                  <td className="px-4 py-3.5 tabular-nums">{formatINR(r.revTarget, true)}</td>
                  <td className="px-4 py-3.5 font-semibold tabular-nums">{r.empCalls}</td>
                  <td className="px-4 py-3.5 tabular-nums">{r.empLeads}</td>
                  <td className="px-4 py-3.5 tabular-nums">{r.empInterested}</td>
                  <td className="px-4 py-3.5 tabular-nums">{r.meetingsCompleted}/{r.meetingsBooked}</td>
                  <td className="px-4 py-3.5 tabular-nums">{r.proposals}</td>
                  <td className="px-4 py-3.5 font-bold tabular-nums">{r.dealsClosed}</td>
                  <td className="px-4 py-3.5 font-extrabold text-[#141414] tabular-nums">{formatINR(r.revenue)}</td>
                  <td className="px-4 py-3.5 font-semibold text-[#15803D] tabular-nums">{formatPercent(r.convRate, 1)}</td>
                  <td className="px-4 py-3.5 tabular-nums">{formatPercent(r.fuRate, 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Employee Modal (Admin) */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Sales Employee" maxWidth="max-w-md">
        <div className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel required>Employee ID</FieldLabel>
              <input className={inputCls} value={form.employee_code} onChange={(e) => setForm({ ...form, employee_code: e.target.value })} />
            </div>
            <div>
              <FieldLabel>Role</FieldLabel>
              <select className={selectCls} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}>
                <option value="executive">Sales Executive</option>
                <option value="manager">Sales Manager</option>
                <option value="admin">Admin / Owner</option>
              </select>
            </div>
          </div>
          <div>
            <FieldLabel required>Full Name</FieldLabel>
            <input className={inputCls} value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          </div>
          <div>
            <FieldLabel required>Work Email</FieldLabel>
            <input type="email" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel>Phone</FieldLabel>
              <input className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <FieldLabel>Team</FieldLabel>
              <select className={selectCls} value={form.team_id} onChange={(e) => setForm({ ...form, team_id: e.target.value })}>
                {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              if (!form.full_name.trim() || !form.email.trim()) return;
              const ok = await createEmployee({
                ...form,
                is_active: true,
                joining_date: format(new Date(), 'yyyy-MM-dd'),
              });
              if (ok) setAddOpen(false);
            }}
            className="w-full py-2.5 rounded-full bg-[#141414] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <UserCheck className="w-4 h-4" /> Save Employee
          </button>
        </div>
      </Modal>
    </div>
  );
};
