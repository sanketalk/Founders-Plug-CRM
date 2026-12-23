import React, { useState, useMemo } from 'react';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { Target, Edit3 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCRM } from '../context/CRMDataContext';
import { Avatar, ProgressBar, Modal, FieldLabel, inputCls } from '../components/ui';
import { formatINR, formatNumber, inDateRange } from '../lib/format';
import type { SalesTarget } from '../types/crm';

export const TargetsPage: React.FC = () => {
  const { employee } = useAuth();
  const { employees, targets, calls, meetings, deals, saveTarget } = useCRM();

  const [month, setMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [editingEmpId, setEditingEmpId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<SalesTarget>>({});

  const monthRange = useMemo(() => {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(y, (m || 1) - 1, 1);
    return { start: startOfMonth(d), end: endOfMonth(d) };
  }, [month]);

  const visibleEmployees =
    employee?.role === 'executive'
      ? employees.filter((e) => e.id === employee.id)
      : employees.filter((e) => e.role !== 'admin');

  const openEdit = (empId: string) => {
    const existing = targets.find((t) => t.employee_id === empId && t.period_month === month);
    const emp = employees.find((e) => e.id === empId);
    setForm({
      employee_id: empId,
      team_id: emp?.team_id || null,
      period_type: 'monthly',
      period_month: month,
      daily_call_target: existing?.daily_call_target ?? 50,
      daily_lead_target: existing?.daily_lead_target ?? 6,
      weekly_meeting_target: existing?.weekly_meeting_target ?? 10,
      monthly_call_target: existing?.monthly_call_target ?? 1000,
      monthly_meeting_target: existing?.monthly_meeting_target ?? 40,
      monthly_deal_target: existing?.monthly_deal_target ?? 10,
      monthly_revenue_target: existing?.monthly_revenue_target ?? 100000,
    });
    setEditingEmpId(empId);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#141414]">Sales Targets &amp; Goals</h1>
          <p className="text-xs text-[#6E6A63]">Monitor monthly and daily targets with live achievement bars.</p>
        </div>
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="px-4 py-2 rounded-full bg-white border border-[#E6DFD2] text-xs font-bold self-start"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {visibleEmployees.map((emp) => {
          const t = targets.find((tg) => tg.employee_id === emp.id && tg.period_month === month);
          const mCalls = calls.filter(
            (c) => c.employee_id === emp.id && inDateRange(c.call_date, monthRange.start, monthRange.end)
          ).length;
          const mMeetings = meetings.filter(
            (m) =>
              m.employee_id === emp.id &&
              m.status !== 'Cancelled' &&
              inDateRange(m.scheduled_at, monthRange.start, monthRange.end)
          ).length;
          const mDeals = deals.filter(
            (d) =>
              d.employee_id === emp.id &&
              d.status === 'Won' &&
              inDateRange(d.closing_date, monthRange.start, monthRange.end)
          );
          const mRev = mDeals.reduce((s, d) => s + Number(d.amount || 0), 0);

          const callTarget = t?.monthly_call_target || 1000;
          const meetingTarget = t?.monthly_meeting_target || 40;
          const dealTarget = t?.monthly_deal_target || 10;
          const revTarget = Number(t?.monthly_revenue_target || 100000);

          const bars = [
            { label: 'Monthly Calls', done: mCalls, goal: callTarget, fmt: formatNumber },
            { label: 'Monthly Meetings', done: mMeetings, goal: meetingTarget, fmt: formatNumber },
            { label: 'Monthly Deals Closed', done: mDeals.length, goal: dealTarget, fmt: formatNumber },
            { label: 'Monthly Revenue', done: mRev, goal: revTarget, fmt: formatINR },
          ];

          return (
            <div key={emp.id} className="card-surface p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <Avatar name={emp.full_name} src={emp.avatar_url} size="md" />
                  <div>
                    <div className="text-sm font-extrabold text-[#141414]">{emp.full_name}</div>
                    <div className="text-[11px] text-[#6E6A63]">
                      Daily: {t?.daily_call_target || 50} calls · {t?.daily_lead_target || 6} leads
                    </div>
                  </div>
                </div>
                {employee?.role !== 'executive' && (
                  <button
                    type="button"
                    onClick={() => openEdit(emp.id)}
                    className="px-3 py-1.5 rounded-full bg-[#F4F1EA] hover:bg-[#EAE4D9] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Adjust
                  </button>
                )}
              </div>

              <div className="space-y-3.5">
                {bars.map((b) => {
                  const pct = b.goal > 0 ? Math.round((b.done / b.goal) * 100) : 0;
                  return (
                    <div key={b.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#4A463F]">{b.label}</span>
                        <span className="font-bold text-[#141414] tabular-nums">
                          {b.fmt(b.done)} / {b.fmt(b.goal)} ({pct}%)
                        </span>
                      </div>
                      <ProgressBar
                        value={pct}
                        color={pct >= 100 ? 'emerald' : pct >= 65 ? 'gold' : 'dark'}
                        height="h-2"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={Boolean(editingEmpId)}
        onClose={() => setEditingEmpId(null)}
        title={`Adjust Targets — ${month}`}
        maxWidth="max-w-md"
      >
        <div className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel>Daily Call Target</FieldLabel>
              <input
                type="number"
                className={inputCls}
                value={form.daily_call_target ?? 50}
                onChange={(e) => setForm({ ...form, daily_call_target: Number(e.target.value) })}
              />
            </div>
            <div>
              <FieldLabel>Daily Lead Target</FieldLabel>
              <input
                type="number"
                className={inputCls}
                value={form.daily_lead_target ?? 6}
                onChange={(e) => setForm({ ...form, daily_lead_target: Number(e.target.value) })}
              />
            </div>
            <div>
              <FieldLabel>Monthly Call Target</FieldLabel>
              <input
                type="number"
                className={inputCls}
                value={form.monthly_call_target ?? 1000}
                onChange={(e) => setForm({ ...form, monthly_call_target: Number(e.target.value) })}
              />
            </div>
            <div>
              <FieldLabel>Monthly Meeting Target</FieldLabel>
              <input
                type="number"
                className={inputCls}
                value={form.monthly_meeting_target ?? 40}
                onChange={(e) => setForm({ ...form, monthly_meeting_target: Number(e.target.value) })}
              />
            </div>
            <div>
              <FieldLabel>Monthly Deal Target</FieldLabel>
              <input
                type="number"
                className={inputCls}
                value={form.monthly_deal_target ?? 10}
                onChange={(e) => setForm({ ...form, monthly_deal_target: Number(e.target.value) })}
              />
            </div>
            <div>
              <FieldLabel>Monthly Revenue (₹)</FieldLabel>
              <input
                type="number"
                className={inputCls}
                value={form.monthly_revenue_target ?? 100000}
                onChange={(e) => setForm({ ...form, monthly_revenue_target: Number(e.target.value) })}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              const ok = await saveTarget(form);
              if (ok) setEditingEmpId(null);
            }}
            className="w-full py-2.5 rounded-full bg-[#141414] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Target className="w-4 h-4" /> Save Target
          </button>
        </div>
      </Modal>
    </div>
  );
};
