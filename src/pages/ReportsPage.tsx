import React, { useState, useMemo } from 'react';
import { format, startOfDay, endOfDay, parseISO } from 'date-fns';
import { FileBarChart2, Send, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCRM } from '../context/CRMDataContext';
import { Avatar, StatusBadge, FieldLabel, inputCls } from '../components/ui';
import { formatINR, formatDateShort, inDateRange } from '../lib/format';

export const ReportsPage: React.FC = () => {
  const { employee } = useAuth();
  const {
    dailyReports,
    employees,
    calls,
    leads,
    meetings,
    activities,
    deals,
    followUps,
    submitDailyReport,
    reviewDailyReport,
  } = useCRM();

  const [reportDate, setReportDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [bestActivity, setBestActivity] = useState('');
  const [summaryNotes, setSummaryNotes] = useState('');
  const [feedbackMap, setFeedbackMap] = useState<Record<string, string>>({});

  // Auto-calculated metrics for signed-in employee on selected date
  const autoStats = useMemo(() => {
    if (!employee) return null;
    const d = parseISO(reportDate);
    const s = startOfDay(d);
    const e = endOfDay(d);

    const empCalls = calls.filter(
      (c) => c.employee_id === employee.id && inDateRange(c.call_date, s, e)
    );
    const connected = empCalls.filter((c) =>
      ['Connected', 'Interested', 'Callback Requested'].includes(c.disposition)
    ).length;
    const interested = empCalls.filter((c) => c.disposition === 'Interested').length;
    const newLeads = leads.filter(
      (l) => l.assigned_to === employee.id && inDateRange(l.date_added, s, e)
    ).length;
    const empMtgs = meetings.filter(
      (m) => m.employee_id === employee.id && inDateRange(m.scheduled_at, s, e)
    );
    const proposals = activities.filter(
      (a) =>
        a.employee_id === employee.id &&
        a.activity_type === 'proposal' &&
        inDateRange(a.activity_at, s, e)
    ).length;
    const wonDeals = deals.filter(
      (dl) =>
        dl.employee_id === employee.id &&
        dl.status === 'Won' &&
        inDateRange(dl.closing_date, s, e)
    );
    const rev = wonDeals.reduce((sum, dl) => sum + Number(dl.amount || 0), 0);
    const pendingFu = followUps.filter(
      (f) => f.employee_id === employee.id && f.status === 'Pending'
    ).length;

    return {
      calls_made: empCalls.length,
      connected_calls: connected,
      interested_prospects: interested,
      new_leads: newLeads,
      meetings_booked: empMtgs.filter((m) => m.status !== 'Cancelled').length,
      meetings_completed: empMtgs.filter((m) => m.status === 'Completed').length,
      proposals_sent: proposals,
      deals_closed: wonDeals.length,
      revenue_generated: rev,
      pending_follow_ups: pendingFu,
    };
  }, [employee, reportDate, calls, leads, meetings, activities, deals, followUps]);

  const handleSubmit = async () => {
    if (!employee || !autoStats) return;
    await submitDailyReport({
      employee_id: employee.id,
      report_date: reportDate,
      calls_made: autoStats.calls_made,
      connected_calls: autoStats.connected_calls,
      interested_prospects: autoStats.interested_prospects,
      new_leads: autoStats.new_leads,
      meetings_booked: autoStats.meetings_booked,
      meetings_completed: autoStats.meetings_completed,
      proposals_sent: autoStats.proposals_sent,
      deals_closed: autoStats.deals_closed,
      revenue_generated: autoStats.revenue_generated,
      best_activity: bestActivity.trim() || null,
      summary_notes: summaryNotes.trim() || null,
    });
    setBestActivity('');
    setSummaryNotes('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#141414]">Daily Sales Reports</h1>
          <p className="text-xs text-[#6E6A63]">Auto-compiled end-of-day sales metrics with manager review workflow.</p>
        </div>
        <input
          type="date"
          value={reportDate}
          onChange={(e) => setReportDate(e.target.value)}
          className="px-4 py-2 rounded-full bg-white border border-[#E6DFD2] text-xs font-bold self-start"
        />
      </div>

      {/* Auto-generated Daily Summary Form */}
      {autoStats && (
        <div className="card-parchment p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#976B12]">
                <FileBarChart2 className="w-4 h-4" /> Automatic Daily Report
              </span>
              <h2 className="text-lg font-extrabold text-[#141414] mt-0.5">
                {employee?.full_name} — {formatDateShort(reportDate)}
              </h2>
            </div>
            <span className="px-3 py-1 rounded-full bg-white border border-[#EADBB7] text-xs font-bold text-[#141414]">
              Pending Follow-Ups: {autoStats.pending_follow_ups}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              { label: 'Calls Made', val: autoStats.calls_made },
              { label: 'Connected Calls', val: autoStats.connected_calls },
              { label: 'Interested', val: autoStats.interested_prospects },
              { label: 'New Leads', val: autoStats.new_leads },
              { label: 'Meetings Booked', val: autoStats.meetings_booked },
              { label: 'Meetings Done', val: autoStats.meetings_completed },
              { label: 'Proposals Sent', val: autoStats.proposals_sent },
              { label: 'Deals Closed', val: autoStats.deals_closed },
              { label: 'Revenue Generated', val: formatINR(autoStats.revenue_generated) },
            ].map((item) => (
              <div key={item.label} className="bg-white/90 rounded-2xl p-3 border border-[#EADBB7]">
                <div className="text-[10px] font-semibold text-[#6E6A63]">{item.label}</div>
                <div className="text-lg font-extrabold text-[#141414] tabular-nums mt-0.5">{item.val}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <FieldLabel>Best-Performing Activity</FieldLabel>
              <input
                className={inputCls}
                value={bestActivity}
                onChange={(e) => setBestActivity(e.target.value)}
                placeholder="e.g. Closed Kora Botanics follow-up call"
              />
            </div>
            <div>
              <FieldLabel>Day Summary Notes</FieldLabel>
              <input
                className={inputCls}
                value={summaryNotes}
                onChange={(e) => setSummaryNotes(e.target.value)}
                placeholder="Wins, blockers, and tomorrow's priority..."
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            className="px-6 py-2.5 rounded-full bg-[#141414] hover:bg-[#2A2824] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" /> Submit Daily Report
          </button>
        </div>
      )}

      {/* Submitted Reports Queue */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-[#141414]">Recent Submitted Reports</h3>
        {dailyReports.length === 0 ? (
          <div className="card-surface p-8 text-center text-xs text-[#6E6A63]">No reports submitted yet.</div>
        ) : (
          dailyReports.map((r) => {
            const emp = employees.find((e) => e.id === r.employee_id);
            return (
              <div key={r.id} className="card-surface p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <Avatar name={emp?.full_name || 'Employee'} src={emp?.avatar_url} size="sm" />
                    <div>
                      <div className="text-sm font-bold text-[#141414]">{emp?.full_name || 'Employee'}</div>
                      <div className="text-[11px] text-[#6E6A63]">{formatDateShort(r.report_date)}</div>
                    </div>
                  </div>
                  <StatusBadge status={r.status} />
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center bg-[#FAF8F4] rounded-2xl p-3">
                  <div><div className="text-xs font-extrabold">{r.calls_made}</div><div className="text-[10px] text-[#6E6A63]">Calls</div></div>
                  <div><div className="text-xs font-extrabold">{r.connected_calls}</div><div className="text-[10px] text-[#6E6A63]">Connected</div></div>
                  <div><div className="text-xs font-extrabold">{r.new_leads}</div><div className="text-[10px] text-[#6E6A63]">Leads</div></div>
                  <div><div className="text-xs font-extrabold">{r.meetings_completed}/{r.meetings_booked}</div><div className="text-[10px] text-[#6E6A63]">Meetings</div></div>
                  <div><div className="text-xs font-extrabold">{r.deals_closed}</div><div className="text-[10px] text-[#6E6A63]">Deals</div></div>
                  <div><div className="text-xs font-extrabold tabular-nums">{formatINR(r.revenue_generated, true)}</div><div className="text-[10px] text-[#6E6A63]">Revenue</div></div>
                </div>

                {(r.best_activity || r.summary_notes) && (
                  <div className="text-xs text-[#5C574F] space-y-0.5">
                    {r.best_activity && <div><strong>Best Activity:</strong> {r.best_activity}</div>}
                    {r.summary_notes && <div><strong>Notes:</strong> {r.summary_notes}</div>}
                  </div>
                )}

                {r.manager_feedback && (
                  <div className="p-2.5 rounded-xl bg-[#ECFDF3] border border-[#BBF7D0] text-xs text-[#15803D]">
                    <strong>Manager Feedback:</strong> {r.manager_feedback}
                  </div>
                )}

                {employee?.role !== 'executive' && r.status !== 'Reviewed' && (
                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <input
                      className={`${inputCls} flex-1`}
                      placeholder="Add manager feedback..."
                      value={feedbackMap[r.id] || ''}
                      onChange={(e) => setFeedbackMap({ ...feedbackMap, [r.id]: e.target.value })}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        reviewDailyReport(r.id, feedbackMap[r.id] || 'Reviewed — great execution!')
                      }
                      className="px-4 py-2 rounded-full bg-[#15803D] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Mark Reviewed
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
