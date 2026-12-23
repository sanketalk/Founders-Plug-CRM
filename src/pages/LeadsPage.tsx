import React, { useMemo, useState } from 'react';
import Papa from 'papaparse';
import {
  LayoutGrid,
  List,
  Plus,
  Upload,
  Phone,
  Mail,
  Calendar,
  FileText,
  Trophy,
  Clock,
  ArrowUpRight,
  Edit3,
  Trash2,
  X,
  MessageCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCRM } from '../context/CRMDataContext';
import { Avatar, ProgressBar, StatusBadge, Modal, FieldLabel, inputCls, selectCls } from '../components/ui';
import { formatINR, formatPercent, formatDateShort, formatDateTime } from '../lib/format';
import { PIPELINE_STAGES } from '../types/crm';
import type { Lead, LeadStatus } from '../types/crm';

export const LeadsPage: React.FC<{
  globalSearch: string;
  selectedLead: Lead | null;
  onSelectLead: (l: Lead | null) => void;
  onOpenAddLead: () => void;
  onEditLead: (l: Lead) => void;
  onQuickLogCall: (l: Lead) => void;
}> = ({ globalSearch, selectedLead, onSelectLead, onOpenAddLead, onEditLead, onQuickLogCall }) => {
  const { employee } = useAuth();
  const {
    leads,
    employees,
    activities,
    moveLeadStage,
    deleteLead,
    addLeadActivity,
    createFollowUp,
    createMeeting,
    bulkCreateLeads,
    toast,
  } = useCRM();

  const [view, setView] = useState<'table' | 'kanban'>('table');
  const [stageFilter, setStageFilter] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [csvPreview, setCsvPreview] = useState<Partial<Lead>[]>([]);
  const [importing, setImporting] = useState(false);

  // Quick Note / Meeting / Follow-Up modals inside drawer
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [followUpOpen, setFollowUpOpen] = useState(false);
  const [fuDate, setFuDate] = useState('');
  const [fuTitle, setFuTitle] = useState('');
  const [meetingOpen, setMeetingOpen] = useState(false);
  const [mtgTitle, setMtgTitle] = useState('');
  const [mtgDate, setMtgDate] = useState('');

  const query = (search || globalSearch).trim().toLowerCase();

  const filteredLeads = useMemo(() => {
    return leads.filter((l) => {
      if (stageFilter !== 'All' && l.status !== stageFilter) return false;
      if (!query) return true;
      const empName = employees.find((e) => e.id === l.assigned_to)?.full_name?.toLowerCase() || '';
      return (
        l.business_name.toLowerCase().includes(query) ||
        l.contact_person.toLowerCase().includes(query) ||
        l.phone.toLowerCase().includes(query) ||
        (l.email || '').toLowerCase().includes(query) ||
        empName.includes(query)
      );
    });
  }, [leads, stageFilter, query, employees]);

  const summary = useMemo(() => {
    const total = leads.length;
    const pipelineVal = leads
      .filter((l) => !['Won', 'Lost'].includes(l.status))
      .reduce((s, l) => s + Number(l.potential_value || 0), 0);
    const won = leads.filter((l) => l.status === 'Won').length;
    const closed = won + leads.filter((l) => l.status === 'Lost').length;
    const winRate = closed > 0 ? (won / closed) * 100 : 0;
    return { total, pipelineVal, winRate };
  }, [leads]);

  const leadTimeline = useMemo(() => {
    if (!selectedLead) return [];
    return activities
      .filter((a) => a.lead_id === selectedLead.id)
      .sort((a, b) => new Date(b.activity_at).getTime() - new Date(a.activity_at).getTime());
  }, [activities, selectedLead]);

  const handleFileUpload = (file: File) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const rows = (results.data as Record<string, string>[]).map((r) => ({
          business_name: r.business_name || r['Business Name'] || r.company || 'Unnamed',
          contact_person: r.contact_person || r['Contact Person'] || r.name || 'Unknown',
          phone: r.phone || r['Phone'] || r['Phone Number'] || '',
          email: r.email || r['Email'] || null,
          business_location: r.business_location || r['Location'] || null,
          lead_source: r.lead_source || r['Source'] || 'Bulk CSV Import',
          potential_value: Number(r.potential_value || r['Deal Value'] || 0),
          service_interested: r.service_interested || r['Service'] || null,
          notes: r.notes || r['Notes'] || null,
        }));
        const existingPhones = new Set(leads.map((l) => l.phone.replace(/\D/g, '').slice(-8)));
        const unique = rows.filter((r) => {
          const k = (r.phone || '').replace(/\D/g, '').slice(-8);
          return !k || !existingPhones.has(k);
        });
        const dupes = rows.length - unique.length;
        if (dupes > 0) toast(`Skipped ${dupes} duplicate phone numbers`, 'info');
        setCsvPreview(unique);
      },
      error: () => toast('Failed to parse CSV file', 'error'),
    });
  };

  const confirmImport = async () => {
    setImporting(true);
    const count = await bulkCreateLeads(csvPreview);
    setImporting(false);
    if (count > 0) {
      setCsvPreview([]);
      setImportOpen(false);
    }
  };

  const currentLead = selectedLead
    ? leads.find((l) => l.id === selectedLead.id) || selectedLead
    : null;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#141414]">Leads &amp; Pipeline</h1>
          <p className="text-xs text-[#6E6A63]">Manage prospects across all 11 sales stages with drag-and-drop.</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex p-1 rounded-full bg-white border border-[#E6DFD2]">
            <button
              type="button"
              onClick={() => setView('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                view === 'table' ? 'bg-[#141414] text-white' : 'text-[#6E6A63]'
              }`}
            >
              <List className="w-3.5 h-3.5" /> Table
            </button>
            <button
              type="button"
              onClick={() => setView('kanban')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                view === 'kanban' ? 'bg-[#141414] text-white' : 'text-[#6E6A63]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Kanban
            </button>
          </div>
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#E6DFD2] hover:bg-[#FAF8F4] text-xs font-bold text-[#141414] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" /> Import CSV
          </button>
          <button
            type="button"
            onClick={onOpenAddLead}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#141414] hover:bg-[#2A2824] text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Lead
          </button>
        </div>
      </div>

      {/* Summary Strip (matches reference Leads screen) */}
      <div className="grid grid-cols-3 gap-3">
        <div className="card-surface p-4">
          <div className="text-[11px] font-medium text-[#6E6A63]">Total Leads</div>
          <div className="text-xl sm:text-2xl font-extrabold text-[#141414] tabular-nums mt-1">
            {summary.total}
          </div>
        </div>
        <div className="card-parchment p-4">
          <div className="text-[11px] font-medium text-[#7A6A49]">Active Pipeline</div>
          <div className="text-xl sm:text-2xl font-extrabold text-[#141414] tabular-nums mt-1">
            {formatINR(summary.pipelineVal, true)}
          </div>
        </div>
        <div className="card-surface p-4">
          <div className="text-[11px] font-medium text-[#6E6A63]">Win Rate</div>
          <div className="text-xl sm:text-2xl font-extrabold text-[#141414] tabular-nums mt-1">
            {formatPercent(summary.winRate, 0)}
          </div>
        </div>
      </div>

      {/* Search + Stage Filter Pills */}
      <div className="space-y-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by business, contact person, phone, email, or executive..."
          className="w-full sm:max-w-md px-4 py-2.5 rounded-full bg-white border border-[#E6DFD2] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#B5821A]/25 focus:border-[#B5821A]"
        />
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setStageFilter('All')}
            className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              stageFilter === 'All'
                ? 'bg-[#141414] text-white'
                : 'bg-white border border-[#E6DFD2] text-[#5C574F]'
            }`}
          >
            All
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                stageFilter === 'All' ? 'bg-[#B5821A] text-white' : 'bg-[#F4F1EA] text-[#141414]'
              }`}
            >
              {leads.length}
            </span>
          </button>
          {PIPELINE_STAGES.map((st) => {
            const cnt = leads.filter((l) => l.status === st).length;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStageFilter(st)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                  stageFilter === st
                    ? 'bg-[#141414] text-white'
                    : 'bg-white border border-[#E6DFD2] text-[#5C574F] hover:bg-[#FAF8F4]'
                }`}
              >
                {st}
                {cnt > 0 && (
                  <span
                    className={`px-1.5 rounded-full text-[10px] ${
                      stageFilter === st ? 'bg-white/20 text-white' : 'bg-[#F4F1EA] text-[#141414]'
                    }`}
                  >
                    {cnt}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Table View */}
      {view === 'table' ? (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF8F4] border-b border-[#EFEAE1] text-[#6E6A63] uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Lead / Business</th>
                  <th className="px-4 py-3 font-semibold">Stage</th>
                  <th className="px-4 py-3 font-semibold">Deal Value</th>
                  <th className="px-4 py-3 font-semibold">Win Chance</th>
                  <th className="px-4 py-3 font-semibold">Source</th>
                  <th className="px-4 py-3 font-semibold">Assigned</th>
                  <th className="px-4 py-3 font-semibold">Follow-Up</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EDE4]">
                {filteredLeads.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-[#6E6A63]">
                      No leads match your current filter.
                    </td>
                  </tr>
                ) : (
                  filteredLeads.map((lead) => {
                    const emp = employees.find((e) => e.id === lead.assigned_to);
                    return (
                      <tr
                        key={lead.id}
                        className="hover:bg-[#FFFDF9] transition-colors cursor-pointer"
                        onClick={() => onSelectLead(lead)}
                      >
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={lead.contact_person} size="sm" />
                            <div className="min-w-0">
                              <div className="font-bold text-[#141414] truncate">{lead.contact_person}</div>
                              <div className="text-[11px] text-[#6E6A63] truncate">
                                {lead.business_name} · {lead.phone}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={lead.status} />
                        </td>
                        <td className="px-4 py-3.5 font-bold text-[#141414] tabular-nums">
                          {formatINR(lead.potential_value)}
                        </td>
                        <td className="px-4 py-3.5 w-32">
                          <div className="flex items-center gap-2">
                            <ProgressBar value={lead.win_probability} color={lead.win_probability >= 75 ? 'gold' : 'dark'} />
                            <span className="text-[11px] font-bold tabular-nums">{lead.win_probability}%</span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-[#5C574F]">{lead.lead_source}</td>
                        <td className="px-4 py-3.5 text-[#5C574F]">{emp?.full_name || 'Unassigned'}</td>
                        <td className="px-4 py-3.5 text-[#5C574F] whitespace-nowrap">
                          {formatDateShort(lead.next_follow_up_date)}
                        </td>
                        <td className="px-4 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onQuickLogCall(lead)}
                              title="Log Call"
                              className="w-7 h-7 rounded-full bg-[#B5821A] text-white flex items-center justify-center hover:bg-[#976B12] cursor-pointer"
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditLead(lead)}
                              title="Edit Lead"
                              className="w-7 h-7 rounded-full bg-[#F4F1EA] text-[#141414] flex items-center justify-center hover:bg-[#EAE4D9] cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onSelectLead(lead)}
                              title="Open Details"
                              className="w-7 h-7 rounded-full bg-[#141414] text-white flex items-center justify-center cursor-pointer"
                            >
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Drag-and-Drop Kanban Board */
        <div className="overflow-x-auto pb-4">
          <div className="flex gap-3.5 min-w-max items-start">
            {PIPELINE_STAGES.map((stage) => {
              const stageLeads = filteredLeads.filter((l) => l.status === stage);
              const stageVal = stageLeads.reduce((s, l) => s + Number(l.potential_value || 0), 0);
              return (
                <div
                  key={stage}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (draggingId) {
                      const dragged = leads.find((l) => l.id === draggingId);
                      if (dragged && dragged.status !== stage) {
                        moveLeadStage(dragged, stage);
                      }
                      setDraggingId(null);
                    }
                  }}
                  className="w-[272px] rounded-[22px] bg-[#ECE7DD]/70 border border-[#E4DDD0] p-3 shrink-0 min-h-[260px]"
                >
                  <div className="flex items-center justify-between mb-2.5 px-1">
                    <div>
                      <div className="text-xs font-bold text-[#141414] flex items-center gap-1.5">
                        {stage}
                        <span className="px-1.5 py-0.5 rounded-full bg-white text-[10px] font-bold">
                          {stageLeads.length}
                        </span>
                      </div>
                      <div className="text-[10px] font-semibold text-[#7A746A] tabular-nums">
                        {formatINR(stageVal)}
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2.5">
                    {stageLeads.map((lead) => (
                      <div
                        key={lead.id}
                        draggable
                        onDragStart={() => setDraggingId(lead.id)}
                        onDragEnd={() => setDraggingId(null)}
                        onClick={() => onSelectLead(lead)}
                        className="card-surface p-3.5 cursor-grab active:cursor-grabbing hover:border-[#D5B56E] transition-all"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#141414] truncate">{lead.contact_person}</div>
                            <div className="text-[11px] text-[#6E6A63] truncate">{lead.business_name}</div>
                          </div>
                          <span className="w-6 h-6 rounded-full bg-[#F4F1EA] flex items-center justify-center shrink-0">
                            <ArrowUpRight className="w-3 h-3" />
                          </span>
                        </div>
                        <div className="mt-3 p-2.5 rounded-xl bg-[#FAF8F4] flex items-center justify-between">
                          <span className="text-xs font-extrabold text-[#141414] tabular-nums">
                            {formatINR(lead.potential_value)}
                          </span>
                          <span className="text-[10px] font-bold text-[#976B12]">{lead.win_probability}%</span>
                        </div>
                        <div className="mt-2.5 flex items-center justify-between">
                          <span className="text-[10px] text-[#7A746A] truncate">{lead.lead_source}</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onQuickLogCall(lead);
                            }}
                            className="w-6 h-6 rounded-full bg-[#B5821A] text-white flex items-center justify-center"
                          >
                            <Phone className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Lead Details Drawer (modeled on the 3rd phone in the reference screenshot) */}
      {currentLead && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex justify-end">
          <div className="w-full max-w-md bg-[#F9F7F3] h-full shadow-2xl border-l border-[#E6DFD2] flex flex-col overflow-hidden">
            <div className="px-5 py-4 bg-white border-b border-[#EFEAE1] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#141414]">Lead Details</h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onEditLead(currentLead)}
                  className="w-8 h-8 rounded-full bg-[#F4F1EA] hover:bg-[#EAE4D9] flex items-center justify-center cursor-pointer"
                  title="Edit"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                {employee?.role !== 'executive' && (
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await deleteLead(currentLead.id);
                      if (ok) onSelectLead(null);
                    }}
                    className="w-8 h-8 rounded-full bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSelectLead(null)}
                  className="w-8 h-8 rounded-full bg-[#F4F1EA] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* Profile Hero Card */}
              <div className="card-surface p-5 space-y-4">
                <div className="flex items-center gap-3.5">
                  <Avatar name={currentLead.contact_person} size="xl" />
                  <div className="min-w-0">
                    <h4 className="text-lg font-extrabold text-[#141414] truncate">{currentLead.contact_person}</h4>
                    <p className="text-xs text-[#6E6A63] truncate">
                      {currentLead.business_name} · {currentLead.business_location || 'India'}
                    </p>
                    <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                      <StatusBadge status={currentLead.status} />
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F4F1EA] text-[#4A463F]">
                        {currentLead.lead_source}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-2xl bg-[#FAF8F4] border border-[#EFEAE1]">
                    <div className="text-[10px] font-semibold text-[#7A746A]">Deal Value</div>
                    <div className="text-lg font-extrabold text-[#141414] tabular-nums mt-0.5">
                      {formatINR(currentLead.potential_value)}
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#FAF8F4] border border-[#EFEAE1]">
                    <div className="text-[10px] font-semibold text-[#7A746A]">Next Follow-Up</div>
                    <div className="text-xs font-bold text-[#141414] mt-1.5">
                      {formatDateShort(currentLead.next_follow_up_date)}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1.5">
                    <span className="font-semibold text-[#6E6A63]">Win probability</span>
                    <span className="font-bold text-[#141414] tabular-nums">{currentLead.win_probability}%</span>
                  </div>
                  <ProgressBar value={currentLead.win_probability} color="dark" height="h-2" />
                </div>

                <div>
                  <FieldLabel>Move Pipeline Stage</FieldLabel>
                  <select
                    className={selectCls}
                    value={currentLead.status}
                    onChange={(e) => moveLeadStage(currentLead, e.target.value as LeadStatus)}
                  >
                    {PIPELINE_STAGES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 4 Quick Action Cream/Amber Tiles (reference screenshot) */}
              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => onQuickLogCall(currentLead)}
                  className="p-3 rounded-2xl bg-[#FDF4E0] hover:bg-[#F8EACA] border border-[#EFE0BE] flex flex-col items-center gap-1.5 text-[#976B12] cursor-pointer"
                >
                  <Phone className="w-4 h-4" />
                  <span className="text-[11px] font-bold">Call</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (currentLead.whatsapp || currentLead.phone) {
                      window.open(`https://wa.me/${(currentLead.whatsapp || currentLead.phone).replace(/\D/g, '')}`, '_blank');
                      addLeadActivity({
                        lead_id: currentLead.id,
                        activity_type: 'whatsapp',
                        title: 'WhatsApp Message Opened',
                        description: `Initiated WhatsApp chat with ${currentLead.contact_person}`,
                        outcome: 'Sent',
                      });
                    }
                  }}
                  className="p-3 rounded-2xl bg-white hover:bg-[#FAF8F4] border border-[#EAE4D9] flex flex-col items-center gap-1.5 text-[#141414] cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span className="text-[11px] font-bold">WhatsApp</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMtgTitle(`${currentLead.business_name} — Strategy Session`);
                    setMeetingOpen(true);
                  }}
                  className="p-3 rounded-2xl bg-white hover:bg-[#FAF8F4] border border-[#EAE4D9] flex flex-col items-center gap-1.5 text-[#141414] cursor-pointer"
                >
                  <Calendar className="w-4 h-4" />
                  <span className="text-[11px] font-bold">Meeting</span>
                </button>
                <button
                  type="button"
                  onClick={() => setNoteOpen(true)}
                  className="p-3 rounded-2xl bg-white hover:bg-[#FAF8F4] border border-[#EAE4D9] flex flex-col items-center gap-1.5 text-[#141414] cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  <span className="text-[11px] font-bold">Note</span>
                </button>
              </div>

              {/* Contact Info */}
              <div className="card-surface p-4 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-[#6E6A63]">Phone</span>
                  <span className="font-semibold text-[#141414]">{currentLead.phone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6E6A63]">Email</span>
                  <span className="font-semibold text-[#141414] flex items-center gap-1">
                    {currentLead.email ? (
                      <>
                        <Mail className="w-3 h-3 text-[#B5821A]" /> {currentLead.email}
                      </>
                    ) : (
                      '—'
                    )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6E6A63]">Service</span>
                  <span className="font-semibold text-[#141414]">{currentLead.service_interested || '—'}</span>
                </div>
                {currentLead.notes && (
                  <div className="pt-2 border-t border-[#EFEAE1] text-[#5C574F] leading-relaxed">
                    {currentLead.notes}
                  </div>
                )}
              </div>

              {/* Pipeline Progress / Activity Timeline */}
              <div className="card-surface p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-bold text-[#141414]">Pipeline Progress &amp; History</h4>
                  <span className="text-[10px] font-semibold text-[#7A746A]">
                    {leadTimeline.length} events
                  </span>
                </div>
                {leadTimeline.length === 0 ? (
                  <p className="text-xs text-[#6E6A63] py-3">No activities recorded yet.</p>
                ) : (
                  <div className="relative pl-5 space-y-4 before:absolute before:left-[6px] before:top-2 before:bottom-2 before:w-[1.5px] before:bg-[#141414]/20">
                    {leadTimeline.map((act) => (
                      <div key={act.id} className="relative">
                        <span className="absolute -left-[20px] top-1 w-3 h-3 rounded-full bg-[#141414] border-2 border-white shadow-sm" />
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-xs font-bold text-[#141414]">{act.title}</div>
                          <span className="text-[10px] font-medium text-[#7A746A] whitespace-nowrap">
                            {act.outcome || act.activity_type}
                          </span>
                        </div>
                        {act.description && (
                          <p className="text-[11px] text-[#6E6A63] mt-0.5">{act.description}</p>
                        )}
                        <div className="text-[10px] text-[#9A948A] mt-0.5">
                          {formatDateTime(act.activity_at)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Sticky Action Pills (reference screenshot) */}
            <div className="p-4 bg-white border-t border-[#EFEAE1] grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => moveLeadStage(currentLead, 'Won', 'Marked as Won from lead drawer')}
                className="py-3 rounded-full bg-[#B5821A] hover:bg-[#976B12] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trophy className="w-4 h-4" /> Mark as Won
              </button>
              <button
                type="button"
                onClick={() => {
                  setFuTitle(`Follow up with ${currentLead.contact_person}`);
                  setFollowUpOpen(true);
                }}
                className="py-3 rounded-full bg-white hover:bg-[#FAF8F4] text-[#141414] border border-[#E6DFD2] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Clock className="w-4 h-4" /> Follow-up
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Note Modal */}
      <Modal open={noteOpen} onClose={() => setNoteOpen(false)} title="Add Activity Note" maxWidth="max-w-md">
        <div className="space-y-4">
          <textarea
            rows={4}
            className={inputCls}
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Write key discussion takeaways or next steps..."
          />
          <button
            type="button"
            onClick={async () => {
              if (!currentLead || !noteText.trim()) return;
              await addLeadActivity({
                lead_id: currentLead.id,
                activity_type: 'note',
                title: 'Sales Note Added',
                description: noteText.trim(),
                outcome: 'Note',
              });
              setNoteText('');
              setNoteOpen(false);
            }}
            className="w-full py-2.5 rounded-full bg-[#141414] text-white text-xs font-bold cursor-pointer"
          >
            Save Note
          </button>
        </div>
      </Modal>

      {/* Schedule Follow-Up Modal */}
      <Modal open={followUpOpen} onClose={() => setFollowUpOpen(false)} title="Schedule Follow-Up" maxWidth="max-w-md">
        <div className="space-y-3.5">
          <div>
            <FieldLabel required>Title</FieldLabel>
            <input className={inputCls} value={fuTitle} onChange={(e) => setFuTitle(e.target.value)} />
          </div>
          <div>
            <FieldLabel required>Due Date &amp; Time</FieldLabel>
            <input type="datetime-local" className={inputCls} value={fuDate} onChange={(e) => setFuDate(e.target.value)} />
          </div>
          <button
            type="button"
            onClick={async () => {
              if (!currentLead || !fuDate || !fuTitle.trim()) return;
              await createFollowUp({
                lead_id: currentLead.id,
                follow_up_type: 'Callback',
                title: fuTitle.trim(),
                due_at: new Date(fuDate).toISOString(),
                priority: 'High',
              });
              setFollowUpOpen(false);
              setFuDate('');
            }}
            className="w-full py-2.5 rounded-full bg-[#B5821A] text-white text-xs font-bold cursor-pointer"
          >
            Save Follow-Up
          </button>
        </div>
      </Modal>

      {/* Schedule Meeting Modal */}
      <Modal open={meetingOpen} onClose={() => setMeetingOpen(false)} title="Book Meeting" maxWidth="max-w-md">
        <div className="space-y-3.5">
          <div>
            <FieldLabel required>Meeting Title</FieldLabel>
            <input className={inputCls} value={mtgTitle} onChange={(e) => setMtgTitle(e.target.value)} />
          </div>
          <div>
            <FieldLabel required>Scheduled Date &amp; Time</FieldLabel>
            <input type="datetime-local" className={inputCls} value={mtgDate} onChange={(e) => setMtgDate(e.target.value)} />
          </div>
          <button
            type="button"
            onClick={async () => {
              if (!currentLead || !mtgDate || !mtgTitle.trim()) return;
              await createMeeting({
                lead_id: currentLead.id,
                title: mtgTitle.trim(),
                meeting_type: 'Demo',
                scheduled_at: new Date(mtgDate).toISOString(),
                status: 'Booked',
              });
              setMeetingOpen(false);
              setMtgDate('');
            }}
            className="w-full py-2.5 rounded-full bg-[#141414] text-white text-xs font-bold cursor-pointer"
          >
            Book Meeting
          </button>
        </div>
      </Modal>

      {/* Bulk CSV Import Modal */}
      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Bulk Import Leads (CSV)"
        subtitle="Columns supported: business_name, contact_person, phone, email, business_location, lead_source, potential_value"
        maxWidth="max-w-lg"
      >
        <div className="space-y-4">
          <input
            type="file"
            accept=".csv"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFileUpload(f);
            }}
            className="w-full text-xs p-4 rounded-2xl border-2 border-dashed border-[#DFD6C5] bg-[#FAF8F4] cursor-pointer"
          />
          {csvPreview.length > 0 && (
            <div className="space-y-3">
              <div className="text-xs font-bold text-[#141414]">
                Ready to import {csvPreview.length} unique leads (duplicates auto-skipped).
              </div>
              <div className="max-h-44 overflow-y-auto border border-[#EFEAE1] rounded-xl divide-y divide-[#F4F1EA] text-xs">
                {csvPreview.slice(0, 10).map((r, i) => (
                  <div key={i} className="px-3 py-2 flex justify-between">
                    <span className="font-semibold">{r.business_name} — {r.contact_person}</span>
                    <span className="text-[#6E6A63]">{r.phone}</span>
                  </div>
                ))}
              </div>
              <button
                type="button"
                disabled={importing}
                onClick={confirmImport}
                className="w-full py-2.5 rounded-full bg-[#141414] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {importing ? 'Importing...' : `Import ${csvPreview.length} Leads`}
              </button>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};
