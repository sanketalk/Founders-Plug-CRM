import React, { useMemo, useState } from 'react';
import { isToday } from 'date-fns';
import { CheckCircle2, Clock, AlertCircle, Plus, Calendar } from 'lucide-react';
import { useCRM } from '../context/CRMDataContext';
import { StatusBadge, Modal, FieldLabel, inputCls, selectCls } from '../components/ui';
import { formatDateTime } from '../lib/format';
import type { FollowUp } from '../types/crm';

export const FollowUpsPage: React.FC = () => {
  const { followUps, leads, employees, createFollowUp, updateFollowUp } = useCRM();
  const [bucket, setBucket] = useState<'all' | 'overdue' | 'today' | 'upcoming' | 'completed'>('all');
  const [addOpen, setAddOpen] = useState(false);
  const [rescheduleTarget, setRescheduleTarget] = useState<FollowUp | null>(null);
  const [newDue, setNewDue] = useState('');

  const [form, setForm] = useState({
    lead_id: '',
    follow_up_type: 'Callback' as FollowUp['follow_up_type'],
    title: '',
    due_at: '',
    priority: 'Normal' as FollowUp['priority'],
    notes: '',
  });

  const now = Date.now();
  const categorized = useMemo(() => {
    const overdue = followUps.filter((f) => f.status === 'Pending' && new Date(f.due_at).getTime() < now);
    const today = followUps.filter(
      (f) => f.status === 'Pending' && isToday(new Date(f.due_at)) && new Date(f.due_at).getTime() >= now
    );
    const upcoming = followUps.filter(
      (f) => f.status === 'Pending' && !isToday(new Date(f.due_at)) && new Date(f.due_at).getTime() >= now
    );
    const completed = followUps.filter((f) => f.status === 'Completed');
    return { overdue, today, upcoming, completed };
  }, [followUps, now]);

  const displayed =
    bucket === 'overdue'
      ? categorized.overdue
      : bucket === 'today'
      ? categorized.today
      : bucket === 'upcoming'
      ? categorized.upcoming
      : bucket === 'completed'
      ? categorized.completed
      : followUps;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#141414]">Follow-Ups &amp; Reminders</h1>
          <p className="text-xs text-[#6E6A63]">Never miss a callback, proposal check-in, or closing deadline.</p>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="px-4 py-2 rounded-full bg-[#141414] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer self-start"
        >
          <Plus className="w-3.5 h-3.5" /> Add Follow-Up
        </button>
      </div>

      {/* Buckets */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => setBucket(bucket === 'overdue' ? 'all' : 'overdue')}
          className={`text-left p-4 rounded-[22px] border transition-all cursor-pointer ${
            categorized.overdue.length > 0 ? 'bg-[#FEF2F2] border-[#FECACA]' : 'card-surface'
          } ${bucket === 'overdue' ? 'ring-2 ring-[#B91C1C]' : ''}`}
        >
          <div className="text-[11px] font-bold text-[#B91C1C] flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" /> Overdue
          </div>
          <div className="text-2xl font-extrabold text-[#B91C1C] tabular-nums mt-1">
            {categorized.overdue.length}
          </div>
        </button>
        <button
          type="button"
          onClick={() => setBucket(bucket === 'today' ? 'all' : 'today')}
          className={`text-left p-4 card-parchment cursor-pointer ${bucket === 'today' ? 'ring-2 ring-[#B5821A]' : ''}`}
        >
          <div className="text-[11px] font-bold text-[#976B12] flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> Due Today
          </div>
          <div className="text-2xl font-extrabold text-[#141414] tabular-nums mt-1">
            {categorized.today.length}
          </div>
        </button>
        <button
          type="button"
          onClick={() => setBucket(bucket === 'upcoming' ? 'all' : 'upcoming')}
          className={`text-left p-4 card-surface cursor-pointer ${bucket === 'upcoming' ? 'ring-2 ring-[#141414]' : ''}`}
        >
          <div className="text-[11px] font-bold text-[#5C574F] flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" /> Upcoming
          </div>
          <div className="text-2xl font-extrabold text-[#141414] tabular-nums mt-1">
            {categorized.upcoming.length}
          </div>
        </button>
        <button
          type="button"
          onClick={() => setBucket(bucket === 'completed' ? 'all' : 'completed')}
          className={`text-left p-4 card-surface cursor-pointer ${bucket === 'completed' ? 'ring-2 ring-[#15803D]' : ''}`}
        >
          <div className="text-[11px] font-bold text-[#15803D] flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Completed
          </div>
          <div className="text-2xl font-extrabold text-[#15803D] tabular-nums mt-1">
            {categorized.completed.length}
          </div>
        </button>
      </div>

      {/* Follow-Up Cards */}
      <div className="space-y-2.5">
        {displayed.length === 0 ? (
          <div className="card-surface p-10 text-center text-xs text-[#6E6A63]">No follow-ups in this bucket.</div>
        ) : (
          displayed.map((f) => {
            const isOverdue = f.status === 'Pending' && new Date(f.due_at).getTime() < now;
            const lead = leads.find((l) => l.id === f.lead_id);
            const emp = employees.find((e) => e.id === f.employee_id);
            return (
              <div
                key={f.id}
                className={`p-4 rounded-[22px] border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isOverdue ? 'bg-[#FEF2F2]/60 border-[#FECACA]' : 'card-surface'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-[#141414]">{f.title}</span>
                    <StatusBadge status={isOverdue ? 'Overdue' : f.status === 'Completed' ? 'Completed' : f.priority} />
                  </div>
                  <div className="text-[11px] text-[#6E6A63]">
                    {f.follow_up_type} · Due {formatDateTime(f.due_at)} · {emp?.full_name || '—'}
                    {lead ? ` · ${lead.business_name} (${lead.phone})` : ''}
                  </div>
                  {f.notes && <p className="text-xs text-[#5C574F]">{f.notes}</p>}
                </div>
                {f.status !== 'Completed' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateFollowUp(f.id, { status: 'Completed' })}
                      className="px-3.5 py-2 rounded-full bg-[#15803D] text-white text-xs font-bold cursor-pointer"
                    >
                      Mark Done
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRescheduleTarget(f);
                        setNewDue(f.due_at.slice(0, 16));
                      }}
                      className="px-3.5 py-2 rounded-full bg-white border border-[#E6DFD2] text-xs font-bold text-[#141414] cursor-pointer"
                    >
                      Reschedule
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Add Follow-Up Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Create Follow-Up" maxWidth="max-w-md">
        <div className="space-y-3.5">
          <div>
            <FieldLabel>Lead</FieldLabel>
            <select className={selectCls} value={form.lead_id} onChange={(e) => setForm({ ...form, lead_id: e.target.value })}>
              <option value="">Select lead...</option>
              {leads.map((l) => (
                <option key={l.id} value={l.id}>{l.business_name} — {l.contact_person}</option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel required>Title</FieldLabel>
            <input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Proposal follow-up call" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel>Type</FieldLabel>
              <select
                className={selectCls}
                value={form.follow_up_type}
                onChange={(e) => setForm({ ...form, follow_up_type: e.target.value as FollowUp['follow_up_type'] })}
              >
                {['Callback', 'Meeting Reminder', 'Proposal Follow-Up', 'Deal Closing', 'Check-In'].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel>Priority</FieldLabel>
              <select
                className={selectCls}
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as FollowUp['priority'] })}
              >
                {['Low', 'Normal', 'High', 'Urgent'].map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <FieldLabel required>Due Date &amp; Time</FieldLabel>
            <input type="datetime-local" className={inputCls} value={form.due_at} onChange={(e) => setForm({ ...form, due_at: e.target.value })} />
          </div>
          <div>
            <FieldLabel>Notes</FieldLabel>
            <textarea rows={2} className={inputCls} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <button
            type="button"
            onClick={async () => {
              if (!form.title.trim() || !form.due_at) return;
              await createFollowUp({
                ...form,
                lead_id: form.lead_id || null,
                due_at: new Date(form.due_at).toISOString(),
              });
              setAddOpen(false);
              setForm({ lead_id: '', follow_up_type: 'Callback', title: '', due_at: '', priority: 'Normal', notes: '' });
            }}
            className="w-full py-2.5 rounded-full bg-[#141414] text-white text-xs font-bold cursor-pointer"
          >
            Save Follow-Up
          </button>
        </div>
      </Modal>

      {/* Reschedule Modal */}
      <Modal
        open={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title="Reschedule Follow-Up"
        maxWidth="max-w-sm"
      >
        <div className="space-y-3.5">
          <FieldLabel>New Date &amp; Time</FieldLabel>
          <input type="datetime-local" className={inputCls} value={newDue} onChange={(e) => setNewDue(e.target.value)} />
          <button
            type="button"
            onClick={async () => {
              if (!rescheduleTarget || !newDue) return;
              await updateFollowUp(rescheduleTarget.id, {
                due_at: new Date(newDue).toISOString(),
                status: 'Pending',
              });
              setRescheduleTarget(null);
            }}
            className="w-full py-2.5 rounded-full bg-[#B5821A] text-white text-xs font-bold cursor-pointer"
          >
            Update Schedule
          </button>
        </div>
      </Modal>
    </div>
  );
};
