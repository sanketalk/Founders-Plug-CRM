import React, { useState, useMemo } from 'react';
import {
  PhoneCall,
  Calendar,
  MessageCircle,
  Mail,
  Presentation,
  FileText,
  Trophy,
  Plus,
} from 'lucide-react';
import { useCRM } from '../context/CRMDataContext';
import { Modal, FieldLabel, StatusBadge, inputCls, selectCls } from '../components/ui';
import { formatDateTime, formatDuration } from '../lib/format';
import { CALL_DISPOSITIONS } from '../types/crm';

export const ActivitiesPage: React.FC<{
  onQuickLogCall: () => void;
}> = ({ onQuickLogCall }) => {
  const { calls, meetings, activities, leads, employees, createMeeting, updateMeeting, addLeadActivity } = useCRM();
  const [tab, setTab] = useState<'calls' | 'meetings' | 'feed'>('calls');

  const [meetingModal, setMeetingModal] = useState(false);
  const [mLead, setMLead] = useState('');
  const [mTitle, setMTitle] = useState('');
  const [mType, setMType] = useState<'Discovery' | 'Demo' | 'Proposal Review' | 'Negotiation' | 'Follow-Up'>('Discovery');
  const [mDate, setMDate] = useState('');
  const [mLink, setMLink] = useState('');

  const [actModal, setActModal] = useState(false);
  const [aType, setAType] = useState('whatsapp');
  const [aLead, setALead] = useState('');
  const [aTitle, setATitle] = useState('');
  const [aDesc, setADesc] = useState('');

  const callStats = useMemo(() => {
    const counts: Record<string, number> = {};
    CALL_DISPOSITIONS.forEach((d) => (counts[d] = 0));
    calls.forEach((c) => {
      counts[c.disposition] = (counts[c.disposition] || 0) + 1;
    });
    return counts;
  }, [calls]);

  const meetingStats = useMemo(() => {
    return {
      booked: meetings.filter((m) => m.status === 'Booked').length,
      completed: meetings.filter((m) => m.status === 'Completed').length,
      cancelled: meetings.filter((m) => m.status === 'Cancelled').length,
      rescheduled: meetings.filter((m) => m.status === 'Rescheduled').length,
      pending: meetings.filter((m) => m.status === 'Pending').length,
    };
  }, [meetings]);

  const quickButtons = [
    { type: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
    { type: 'email', label: 'Email Sent', icon: Mail },
    { type: 'demo', label: 'Demo Done', icon: Presentation },
    { type: 'proposal', label: 'Proposal Sent', icon: FileText },
    { type: 'deal_won', label: 'Deal Closed', icon: Trophy },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#141414]">Sales Activity Tracking</h1>
          <p className="text-xs text-[#6E6A63]">Log calls, meetings, WhatsApp messages, emails, demos, and proposals fast.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onQuickLogCall}
            className="px-4 py-2 rounded-full bg-[#B5821A] hover:bg-[#976B12] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <PhoneCall className="w-3.5 h-3.5" /> Log Call
          </button>
          <button
            type="button"
            onClick={() => setMeetingModal(true)}
            className="px-4 py-2 rounded-full bg-[#141414] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Book Meeting
          </button>
        </div>
      </div>

      {/* Fast 1-Tap Activity Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {quickButtons.map((b) => {
          const Icon = b.icon;
          return (
            <button
              key={b.type}
              type="button"
              onClick={() => {
                setAType(b.type);
                setATitle(b.label);
                setActModal(true);
              }}
              className="card-surface p-3.5 hover:border-[#D5B56E] hover:-translate-y-0.5 transition-all flex items-center gap-2.5 cursor-pointer"
            >
              <div className="w-9 h-9 rounded-full bg-[#FDF4E0] text-[#B5821A] flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold text-[#141414]">{b.label}</span>
            </button>
          );
        })}
      </div>

      {/* Call Disposition Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {CALL_DISPOSITIONS.map((d) => (
          <div key={d} className="card-surface p-3.5">
            <div className="text-[10px] font-semibold text-[#6E6A63] truncate">{d}</div>
            <div className="text-xl font-extrabold text-[#141414] tabular-nums mt-1">{callStats[d] || 0}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="inline-flex p-1 rounded-full bg-white border border-[#E6DFD2]">
        {[
          { key: 'calls', label: `Calls (${calls.length})` },
          { key: 'meetings', label: `Meetings (${meetings.length})` },
          { key: 'feed', label: `All Activities (${activities.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key as 'calls' | 'meetings' | 'feed')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
              tab === t.key ? 'bg-[#141414] text-white' : 'text-[#6E6A63]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'calls' && (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF8F4] border-b border-[#EFEAE1] text-[#6E6A63] uppercase text-[10px]">
                <tr>
                  <th className="px-4 py-3">Date &amp; Time</th>
                  <th className="px-4 py-3">Lead</th>
                  <th className="px-4 py-3">Executive</th>
                  <th className="px-4 py-3">Disposition</th>
                  <th className="px-4 py-3">Duration</th>
                  <th className="px-4 py-3">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EDE4]">
                {calls.slice(0, 50).map((c) => {
                  const lead = leads.find((l) => l.id === c.lead_id);
                  const emp = employees.find((e) => e.id === c.employee_id);
                  return (
                    <tr key={c.id} className="hover:bg-[#FFFDF9]">
                      <td className="px-4 py-3 whitespace-nowrap text-[#5C574F]">{formatDateTime(c.call_date)}</td>
                      <td className="px-4 py-3 font-semibold text-[#141414]">
                        {lead ? `${lead.business_name} (${lead.contact_person})` : 'Cold Call'}
                      </td>
                      <td className="px-4 py-3 text-[#5C574F]">{emp?.full_name || '—'}</td>
                      <td className="px-4 py-3"><StatusBadge status={c.disposition} /></td>
                      <td className="px-4 py-3 tabular-nums">{formatDuration(c.duration_seconds)}</td>
                      <td className="px-4 py-3 text-[#6E6A63] max-w-xs truncate">{c.notes || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'meetings' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {Object.entries(meetingStats).map(([k, v]) => (
              <div key={k} className="card-surface p-3.5">
                <div className="text-[10px] font-semibold text-[#6E6A63] capitalize">{k}</div>
                <div className="text-xl font-extrabold text-[#141414] tabular-nums mt-0.5">{v}</div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {meetings.map((m) => {
              const emp = employees.find((e) => e.id === m.employee_id);
              return (
                <div key={m.id} className="card-surface p-4 flex flex-col justify-between gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-[#141414]">{m.title}</div>
                      <div className="text-[11px] text-[#6E6A63] mt-0.5 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#B5821A]" />
                        {formatDateTime(m.scheduled_at)} · {m.meeting_type} · {emp?.full_name}
                      </div>
                    </div>
                    <StatusBadge status={m.status} />
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F2EDE4]">
                    <select
                      className="px-3 py-1.5 rounded-full bg-[#FAF8F4] border border-[#E6DFD2] text-xs font-semibold"
                      value={m.status}
                      onChange={(e) =>
                        updateMeeting(m.id, {
                          status: e.target.value as typeof m.status,
                        })
                      }
                    >
                      {['Pending', 'Booked', 'Completed', 'Rescheduled', 'Cancelled'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    {m.location_or_link && (
                      <a
                        href={m.location_or_link}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-bold text-[#976B12] hover:underline"
                      >
                        Open Link
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'feed' && (
        <div className="card-surface divide-y divide-[#F2EDE4]">
          {activities.slice(0, 60).map((a) => {
            const lead = leads.find((l) => l.id === a.lead_id);
            const emp = employees.find((e) => e.id === a.employee_id);
            return (
              <div key={a.id} className="px-4 py-3.5 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#141414]">
                    {a.title} {lead && <span className="text-[#976B12]">· {lead.business_name}</span>}
                  </div>
                  {a.description && <p className="text-[11px] text-[#6E6A63] mt-0.5">{a.description}</p>}
                  <div className="text-[10px] text-[#9A948A] mt-0.5">
                    {emp?.full_name || 'System'} · {formatDateTime(a.activity_at)}
                  </div>
                </div>
                <StatusBadge status={a.outcome || a.activity_type} />
              </div>
            );
          })}
        </div>
      )}

      {/* Book Meeting Modal */}
      <Modal open={meetingModal} onClose={() => setMeetingModal(false)} title="Schedule Sales Meeting" maxWidth="max-w-md">
        <div className="space-y-3.5">
          <div>
            <FieldLabel>Lead</FieldLabel>
            <select className={selectCls} value={mLead} onChange={(e) => setMLead(e.target.value)}>
              <option value="">Select lead...</option>
              {leads.map((l) => (
                <option key={l.id} value={l.id}>{l.business_name} — {l.contact_person}</option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel required>Title</FieldLabel>
            <input className={inputCls} value={mTitle} onChange={(e) => setMTitle(e.target.value)} placeholder="Discovery call with founder" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel>Type</FieldLabel>
              <select className={selectCls} value={mType} onChange={(e) => setMType(e.target.value as typeof mType)}>
                {['Discovery', 'Demo', 'Proposal Review', 'Negotiation', 'Follow-Up'].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel required>Date &amp; Time</FieldLabel>
              <input type="datetime-local" className={inputCls} value={mDate} onChange={(e) => setMDate(e.target.value)} />
            </div>
          </div>
          <div>
            <FieldLabel>Meeting Link / Location</FieldLabel>
            <input className={inputCls} value={mLink} onChange={(e) => setMLink(e.target.value)} placeholder="https://meet.google.com/..." />
          </div>
          <button
            type="button"
            onClick={async () => {
              if (!mTitle.trim() || !mDate) return;
              await createMeeting({
                lead_id: mLead || null,
                title: mTitle.trim(),
                meeting_type: mType,
                scheduled_at: new Date(mDate).toISOString(),
                location_or_link: mLink || null,
                status: 'Booked',
              });
              setMeetingModal(false);
              setMTitle('');
              setMDate('');
            }}
            className="w-full py-2.5 rounded-full bg-[#141414] text-white text-xs font-bold cursor-pointer"
          >
            Save Meeting
          </button>
        </div>
      </Modal>

      {/* Log Other Activity Modal */}
      <Modal open={actModal} onClose={() => setActModal(false)} title={`Log ${aTitle}`} maxWidth="max-w-md">
        <div className="space-y-3.5">
          <div>
            <FieldLabel>Lead (optional)</FieldLabel>
            <select className={selectCls} value={aLead} onChange={(e) => setALead(e.target.value)}>
              <option value="">General activity</option>
              {leads.map((l) => (
                <option key={l.id} value={l.id}>{l.business_name} — {l.contact_person}</option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel>Title</FieldLabel>
            <input className={inputCls} value={aTitle} onChange={(e) => setATitle(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Details / Outcome</FieldLabel>
            <textarea rows={3} className={inputCls} value={aDesc} onChange={(e) => setADesc(e.target.value)} placeholder="Summary of activity..." />
          </div>
          <button
            type="button"
            onClick={async () => {
              await addLeadActivity({
                lead_id: aLead || null,
                activity_type: aType,
                title: aTitle,
                description: aDesc || null,
                outcome: 'Completed',
              });
              setActModal(false);
              setADesc('');
            }}
            className="w-full py-2.5 rounded-full bg-[#B5821A] text-white text-xs font-bold cursor-pointer"
          >
            Save Activity
          </button>
        </div>
      </Modal>
    </div>
  );
};
