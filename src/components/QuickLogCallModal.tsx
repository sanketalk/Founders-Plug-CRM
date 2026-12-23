import React, { useState, useEffect } from 'react';
import { PhoneCall } from 'lucide-react';
import { Modal, FieldLabel, inputCls, selectCls } from './ui';
import { useCRM } from '../context/CRMDataContext';
import { CALL_DISPOSITIONS } from '../types/crm';
import type { CallDisposition, Lead } from '../types/crm';

export const QuickLogCallModal: React.FC<{
  open: boolean;
  onClose: () => void;
  defaultLead?: Lead | null;
}> = ({ open, onClose, defaultLead }) => {
  const { leads, logCall } = useCRM();
  const [leadId, setLeadId] = useState(defaultLead?.id || '');
  const [disposition, setDisposition] = useState<CallDisposition>('Connected');
  const [duration, setDuration] = useState('180');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLeadId(defaultLead?.id || '');
    setDisposition('Connected');
    setDuration('180');
    setNotes('');
  }, [defaultLead, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const chosenLead = leads.find((l) => l.id === leadId);
    const ok = await logCall({
      lead_id: leadId || null,
      lead_name: chosenLead?.business_name,
      disposition,
      duration_seconds: Number(duration) || 0,
      notes: notes.trim() || null,
    });
    setSaving(false);
    if (ok) onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Quick Log Call"
      subtitle="Record call outcome and automatically update the lead timeline."
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <FieldLabel>Lead / Prospect</FieldLabel>
          <select className={selectCls} value={leadId} onChange={(e) => setLeadId(e.target.value)}>
            <option value="">General cold call (unlinked)</option>
            {leads.map((l) => (
              <option key={l.id} value={l.id}>
                {l.business_name} — {l.contact_person} ({l.phone})
              </option>
            ))}
          </select>
        </div>

        <div>
          <FieldLabel required>Call Disposition</FieldLabel>
          <div className="grid grid-cols-2 gap-2">
            {CALL_DISPOSITIONS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDisposition(d)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all text-left cursor-pointer ${
                  disposition === d
                    ? 'bg-[#141414] text-white border-[#141414]'
                    : 'bg-[#FAF8F4] text-[#4A463F] border-[#E6DFD2] hover:bg-[#EFEAE0]'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <div>
          <FieldLabel>Duration (seconds)</FieldLabel>
          <input
            type="number"
            min="0"
            className={`${inputCls} tabular-nums`}
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
          />
        </div>

        <div>
          <FieldLabel>Call Notes</FieldLabel>
          <textarea
            rows={3}
            className={inputCls}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="What did the prospect say? Any callback requested?"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3 rounded-full bg-[#B5821A] hover:bg-[#976B12] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
        >
          <PhoneCall className="w-4 h-4" />
          {saving ? 'Logging Call...' : 'Save Call Log'}
        </button>
      </form>
    </Modal>
  );
};
