import React, { useState, useEffect, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal, FieldLabel, inputCls, selectCls } from './ui';
import { useAuth } from '../context/AuthContext';
import { useCRM } from '../context/CRMDataContext';
import { LEAD_SOURCES, PIPELINE_STAGES, SERVICES } from '../types/crm';
import type { Lead, LeadStatus } from '../types/crm';

const DRAFT_KEY = 'fp_crm_new_lead_draft_v1';

const getEmptyForm = (assignedTo: string) => ({
  business_name: '',
  contact_person: '',
  phone: '',
  whatsapp: '',
  email: '',
  business_category: '',
  business_location: '',
  website_url: '',
  lead_source: 'Outbound Call',
  assigned_to: assignedTo,
  status: 'New Lead' as LeadStatus,
  potential_value: '25000',
  service_interested: SERVICES[0],
  next_follow_up_date: '',
  notes: '',
});

export const LeadModal: React.FC<{
  open: boolean;
  onClose: () => void;
  editing?: Lead | null;
}> = ({ open, onClose, editing }) => {
  const { employee } = useAuth();
  const { employees, leads, createLead, updateLead } = useCRM();

  const [form, setForm] = useState(() => getEmptyForm(employee?.id || ''));
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const prevKeyRef = useRef<string | null>(null);

  // Only initialize/reset form when modal opens or switches between different leads
  useEffect(() => {
    if (!open) {
      prevKeyRef.current = null;
      return;
    }
    const key = editing ? `edit:${editing.id}` : 'new';
    if (prevKeyRef.current === key) return;
    prevKeyRef.current = key;

    if (editing) {
      setForm({
        business_name: editing.business_name,
        contact_person: editing.contact_person,
        phone: editing.phone,
        whatsapp: editing.whatsapp || '',
        email: editing.email || '',
        business_category: editing.business_category || '',
        business_location: editing.business_location || '',
        website_url: editing.website_url || '',
        lead_source: editing.lead_source,
        assigned_to: editing.assigned_to || employee?.id || '',
        status: editing.status,
        potential_value: String(editing.potential_value ?? 0),
        service_interested: editing.service_interested || SERVICES[0],
        next_follow_up_date: editing.next_follow_up_date
          ? editing.next_follow_up_date.slice(0, 16)
          : '',
        notes: editing.notes || '',
      });
    } else {
      // Restore in-progress new-lead draft if present
      try {
        const raw = sessionStorage.getItem(DRAFT_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          setForm({ ...getEmptyForm(employee?.id || ''), ...parsed });
          setFormError(null);
          return;
        }
      } catch {
        // ignore storage parse errors
      }
      setForm(getEmptyForm(employee?.id || ''));
    }
    setFormError(null);
  }, [open, editing, employee?.id]);

  // Persist new-lead draft across tab switches / background tab reloads
  useEffect(() => {
    if (!open || editing) return;
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(form));
    } catch {
      // ignore storage quota errors
    }
  }, [form, open, editing]);

  const clearDraft = () => {
    try {
      sessionStorage.removeItem(DRAFT_KEY);
    } catch {
      // ignore
    }
  };

  // Duplicate detection by phone or email
  const cleanPhone = form.phone.replace(/\D/g, '');
  const duplicateMatch =
    !editing && (cleanPhone.length >= 8 || form.email.trim().length > 4)
      ? leads.find(
          (l) =>
            (cleanPhone.length >= 8 && l.phone.replace(/\D/g, '').endsWith(cleanPhone.slice(-8))) ||
            (form.email.trim().length > 4 && l.email?.toLowerCase() === form.email.trim().toLowerCase())
        )
      : undefined;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.business_name.trim() || !form.contact_person.trim() || !form.phone.trim()) {
      setFormError('Business Name, Contact Person, and Phone Number are required.');
      return;
    }
    setSaving(true);
    setFormError(null);
    const payload: Partial<Lead> = {
      business_name: form.business_name.trim(),
      contact_person: form.contact_person.trim(),
      phone: form.phone.trim(),
      whatsapp: form.whatsapp.trim() || form.phone.trim(),
      email: form.email.trim() || null,
      business_category: form.business_category.trim() || null,
      business_location: form.business_location.trim() || null,
      website_url: form.website_url.trim() || null,
      lead_source: form.lead_source,
      assigned_to: form.assigned_to || employee?.id || null,
      status: form.status,
      potential_value: Number(form.potential_value) || 0,
      service_interested: form.service_interested || null,
      next_follow_up_date: form.next_follow_up_date
        ? new Date(form.next_follow_up_date).toISOString()
        : null,
      notes: form.notes.trim() || null,
    };

    const ok = editing ? await updateLead(editing.id, payload) : Boolean(await createLead(payload));
    setSaving(false);
    if (ok) {
      if (!editing) clearDraft();
      onClose();
    }
  };

  const handleCancel = () => {
    if (!editing) clearDraft();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit Lead' : 'Add New Lead'}
      subtitle="Capture complete business & deal details — drafts auto-save while you type."
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-semibold text-[#B91C1C]">
            {formError}
          </div>
        )}
        {duplicateMatch && (
          <div className="p-3 rounded-xl bg-[#FDF4E0] border border-[#EFE0BE] text-xs text-[#976B12] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Possible duplicate detected: <strong>{duplicateMatch.business_name}</strong> ({duplicateMatch.phone}) is already in <strong>{duplicateMatch.status}</strong>.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <FieldLabel required>Business Name</FieldLabel>
            <input
              className={inputCls}
              value={form.business_name}
              onChange={(e) => setForm({ ...form, business_name: e.target.value })}
              placeholder="e.g. Kora Botanics"
            />
          </div>
          <div>
            <FieldLabel required>Contact Person</FieldLabel>
            <input
              className={inputCls}
              value={form.contact_person}
              onChange={(e) => setForm({ ...form, contact_person: e.target.value })}
              placeholder="e.g. Ananya Deshmukh"
            />
          </div>
          <div>
            <FieldLabel required>Phone Number</FieldLabel>
            <input
              className={inputCls}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 98200 00000"
            />
          </div>
          <div>
            <FieldLabel>WhatsApp Number</FieldLabel>
            <input
              className={inputCls}
              value={form.whatsapp}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              placeholder="Same as phone if blank"
            />
          </div>
          <div>
            <FieldLabel>Email Address</FieldLabel>
            <input
              type="email"
              className={inputCls}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="founder@company.in"
            />
          </div>
          <div>
            <FieldLabel>Business Location</FieldLabel>
            <input
              className={inputCls}
              value={form.business_location}
              onChange={(e) => setForm({ ...form, business_location: e.target.value })}
              placeholder="Mumbai, Delhi NCR, Bengaluru..."
            />
          </div>
          <div>
            <FieldLabel>Business Category</FieldLabel>
            <input
              className={inputCls}
              value={form.business_category}
              onChange={(e) => setForm({ ...form, business_category: e.target.value })}
              placeholder="D2C, SaaS, FinTech..."
            />
          </div>
          <div>
            <FieldLabel>Website URL</FieldLabel>
            <input
              className={inputCls}
              value={form.website_url}
              onChange={(e) => setForm({ ...form, website_url: e.target.value })}
              placeholder="https://company.in"
            />
          </div>
          <div>
            <FieldLabel>Lead Source</FieldLabel>
            <select
              className={selectCls}
              value={form.lead_source}
              onChange={(e) => setForm({ ...form, lead_source: e.target.value })}
            >
              {LEAD_SOURCES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel>Service Interested In</FieldLabel>
            <select
              className={selectCls}
              value={form.service_interested}
              onChange={(e) => setForm({ ...form, service_interested: e.target.value })}
            >
              {SERVICES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel>Pipeline Stage</FieldLabel>
            <select
              className={selectCls}
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as LeadStatus })}
            >
              {PIPELINE_STAGES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel>Potential Deal Value (₹)</FieldLabel>
            <input
              type="number"
              min="0"
              className={`${inputCls} tabular-nums`}
              value={form.potential_value}
              onChange={(e) => setForm({ ...form, potential_value: e.target.value })}
            />
          </div>
          <div>
            <FieldLabel>Assigned Executive</FieldLabel>
            <select
              className={selectCls}
              value={form.assigned_to}
              disabled={employee?.role === 'executive'}
              onChange={(e) => setForm({ ...form, assigned_to: e.target.value })}
            >
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>{emp.full_name} ({emp.role})</option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel>Next Follow-Up</FieldLabel>
            <input
              type="datetime-local"
              className={inputCls}
              value={form.next_follow_up_date}
              onChange={(e) => setForm({ ...form, next_follow_up_date: e.target.value })}
            />
          </div>
        </div>

        <div>
          <FieldLabel>Notes</FieldLabel>
          <textarea
            rows={3}
            className={inputCls}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="Key context, budget signals, objections..."
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={handleCancel}
            className="px-5 py-2.5 rounded-full bg-[#F4F1EA] text-xs font-bold text-[#141414] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-full bg-[#141414] hover:bg-[#2A2824] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Lead'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
