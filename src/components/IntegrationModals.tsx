import React, { useState } from 'react';
import Papa from 'papaparse';
import {
  FileSpreadsheet,
  MessageCircle,
  Phone,
  Calendar,
  Mail,
  Sparkles,
  ExternalLink,
  Download,
  CheckCircle2,
} from 'lucide-react';
import { Modal, FieldLabel, inputCls, selectCls } from './ui';
import { useCRM } from '../context/CRMDataContext';
import { formatINR } from '../lib/format';
import {
  DEFAULT_WHATSAPP_TEMPLATE,
  DEFAULT_EMAIL_SUBJECT,
  DEFAULT_EMAIL_BODY,
  applyTemplate,
  buildWhatsAppLink,
  buildMailtoLink,
  buildDialLink,
  googleSheetToCsvUrl,
  buildGoogleCalendarUrl,
  downloadICS,
  analyzeCallTranscript,
} from '../lib/freeIntegrations';
import type { CallAnalysisResult } from '../lib/freeIntegrations';
import { exportToCSV } from '../lib/exports';
import type { Lead } from '../types/crm';

export type IntegrationKey =
  | 'google_sheets'
  | 'whatsapp_api'
  | 'calling_system'
  | 'google_calendar'
  | 'email_sync'
  | 'ai_call_analysis';

export const IntegrationConfigModal: React.FC<{
  openKey: IntegrationKey | null;
  onClose: () => void;
}> = ({ openKey, onClose }) => {
  const { leads, meetings, settings, saveSetting, bulkCreateLeads, addLeadActivity, toast } = useCRM();

  const savedMap = (settings.integrations || {}) as Record<string, Record<string, unknown>>;

  const [sheetUrl, setSheetUrl] = useState(String(savedMap.google_sheets?.sheetUrl || ''));
  const [syncing, setSyncing] = useState(false);

  const [waTemplate, setWaTemplate] = useState(
    String(savedMap.whatsapp_api?.whatsappTemplate || DEFAULT_WHATSAPP_TEMPLATE)
  );
  const [emailSubject, setEmailSubject] = useState(
    String(savedMap.email_sync?.emailSubject || DEFAULT_EMAIL_SUBJECT)
  );
  const [emailBody, setEmailBody] = useState(
    String(savedMap.email_sync?.emailBody || DEFAULT_EMAIL_BODY)
  );
  const [dialPrefix, setDialPrefix] = useState(String(savedMap.calling_system?.dialerPrefix || ''));

  const [sampleLeadId, setSampleLeadId] = useState(leads[0]?.id || '');
  const [transcript, setTranscript] = useState('');
  const [analysis, setAnalysis] = useState<CallAnalysisResult | null>(null);

  if (!openKey) return null;

  const sampleLead: Lead | undefined = leads.find((l) => l.id === sampleLeadId) || leads[0];

  const markConnected = async (key: IntegrationKey, extra: Record<string, unknown> = {}) => {
    const next = {
      ...savedMap,
      [key]: {
        ...(savedMap[key] || {}),
        ...extra,
        status: 'connected_free',
        updated_at: new Date().toISOString(),
      },
    };
    const ok = await saveSetting('integrations', next);
    if (ok) toast('Free integration saved & active');
    return ok;
  };

  const handlePullSheet = async () => {
    const csvUrl = googleSheetToCsvUrl(sheetUrl);
    if (!csvUrl) {
      toast('Please paste a valid Google Sheets URL.', 'error');
      return;
    }
    setSyncing(true);
    try {
      const res = await fetch(csvUrl);
      if (!res.ok) throw new Error('Sheet is not publicly viewable. Set sharing to "Anyone with the link" or publish as CSV.');
      const text = await res.text();
      Papa.parse(text, {
        header: true,
        skipEmptyLines: true,
        complete: async (results) => {
          const rows = (results.data as Record<string, string>[]).map((r) => ({
            business_name: r.business_name || r['Business Name'] || r.company || 'Sheet Lead',
            contact_person: r.contact_person || r['Contact Person'] || r.name || 'Unknown',
            phone: r.phone || r['Phone'] || r['Phone Number'] || '',
            email: r.email || r['Email'] || null,
            business_location: r.business_location || r['Location'] || null,
            lead_source: 'Google Sheets Sync',
            potential_value: Number(r.potential_value || r['Deal Value'] || 0),
          }));
          const existingPhones = new Set(leads.map((l) => l.phone.replace(/\D/g, '').slice(-8)));
          const unique = rows.filter((r) => {
            const k = r.phone.replace(/\D/g, '').slice(-8);
            return !k || !existingPhones.has(k);
          });
          if (unique.length === 0) {
            toast('No new unique leads found in sheet.', 'info');
          } else {
            await bulkCreateLeads(unique);
          }
          await markConnected('google_sheets', { sheetUrl });
          setSyncing(false);
        },
        error: () => {
          toast('Could not parse sheet CSV.', 'error');
          setSyncing(false);
        },
      });
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to fetch sheet', 'error');
      setSyncing(false);
    }
  };

  const titleMap: Record<IntegrationKey, string> = {
    google_sheets: 'Google Sheets Sync (Free)',
    whatsapp_api: 'WhatsApp Templates & Deep Links (Free)',
    calling_system: 'Click-to-Call Dialer (Free)',
    google_calendar: 'Google Calendar & .ICS Export (Free)',
    email_sync: 'Email Templates & Mailto Launcher (Free)',
    ai_call_analysis: 'Local Call-Notes Analyzer (Free)',
  };

  const subtitleMap: Record<IntegrationKey, string> = {
    google_sheets: 'Pull leads from any public Google Sheet URL or export CRM data for Sheets.',
    whatsapp_api: 'Open pre-filled WhatsApp chats with zero paid Meta API fees.',
    calling_system: 'Launch your phone/desktop dialer directly via tel: links and log outcomes.',
    google_calendar: '1-click Add to Google Calendar links and downloadable .ics calendar invites.',
    email_sync: 'Open pre-filled proposal & follow-up emails in your default mail client.',
    ai_call_analysis: 'Instant local keyword sentiment, objection detection & coaching score (no API key).',
  };

  return (
    <Modal open={Boolean(openKey)} onClose={onClose} title={titleMap[openKey]} subtitle={subtitleMap[openKey]} maxWidth="max-w-lg">
      {openKey === 'google_sheets' && (
        <div className="space-y-4">
          <div>
            <FieldLabel>Public Google Sheet URL</FieldLabel>
            <input
              className={inputCls}
              value={sheetUrl}
              onChange={(e) => setSheetUrl(e.target.value)}
              placeholder="https://docs.google.com/spreadsheets/d/..."
            />
            <p className="text-[11px] text-[#6E6A63] mt-1">
              Set sharing to <strong>Anyone with the link can view</strong> (or File → Share → Publish to web as CSV).
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={syncing}
              onClick={handlePullSheet}
              className="py-2.5 rounded-full bg-[#141414] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              {syncing ? 'Pulling Sheet...' : 'Pull Leads from Sheet'}
            </button>
            <button
              type="button"
              onClick={async () => {
                exportToCSV(
                  'founders-plug-google-sheets',
                  leads.map((l) => ({
                    business_name: l.business_name,
                    contact_person: l.contact_person,
                    phone: l.phone,
                    email: l.email || '',
                    status: l.status,
                    potential_value: l.potential_value,
                    lead_source: l.lead_source,
                  }))
                );
                await markConnected('google_sheets', { sheetUrl });
              }}
              className="py-2.5 rounded-full bg-[#FDF4E0] text-[#976B12] border border-[#EFE0BE] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export Sheet CSV
            </button>
          </div>
          <button
            type="button"
            onClick={() => markConnected('google_sheets', { sheetUrl }).then(() => onClose())}
            className="w-full py-2 rounded-full bg-[#F4F1EA] text-xs font-bold text-[#141414] cursor-pointer"
          >
            Activate Free Sync &amp; Close
          </button>
        </div>
      )}

      {openKey === 'whatsapp_api' && (
        <div className="space-y-4">
          <div>
            <FieldLabel>Select Lead to Preview</FieldLabel>
            <select className={selectCls} value={sampleLeadId} onChange={(e) => setSampleLeadId(e.target.value)}>
              {leads.map((l) => (
                <option key={l.id} value={l.id}>{l.business_name} — {l.contact_person}</option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel>Message Template ({'{name}'}, {'{business}'}, {'{service}'})</FieldLabel>
            <textarea rows={4} className={inputCls} value={waTemplate} onChange={(e) => setWaTemplate(e.target.value)} />
          </div>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={async () => {
                await markConnected('whatsapp_api', { whatsappTemplate: waTemplate });
                if (sampleLead) {
                  const msg = applyTemplate(waTemplate, {
                    name: sampleLead.contact_person,
                    business: sampleLead.business_name,
                    service: sampleLead.service_interested || 'Growth Retainer',
                  });
                  window.open(buildWhatsAppLink(sampleLead.whatsapp || sampleLead.phone, msg), '_blank');
                  await addLeadActivity({
                    lead_id: sampleLead.id,
                    activity_type: 'whatsapp',
                    title: 'WhatsApp Template Launched',
                    description: msg,
                    outcome: 'Sent',
                  });
                }
              }}
              className="flex-1 py-2.5 rounded-full bg-[#15803D] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" /> Test on WhatsApp
            </button>
            <button
              type="button"
              onClick={() => markConnected('whatsapp_api', { whatsappTemplate: waTemplate }).then(() => onClose())}
              className="px-5 py-2.5 rounded-full bg-[#141414] text-white text-xs font-bold cursor-pointer"
            >
              Save &amp; Enable
            </button>
          </div>
        </div>
      )}

      {openKey === 'calling_system' && (
        <div className="space-y-4">
          <div>
            <FieldLabel>Optional Dial Prefix (e.g. blank or carrier prefix)</FieldLabel>
            <input className={inputCls} value={dialPrefix} onChange={(e) => setDialPrefix(e.target.value)} placeholder="Leave blank for normal tel: dial" />
          </div>
          <div>
            <FieldLabel>Test Click-to-Call Lead</FieldLabel>
            <select className={selectCls} value={sampleLeadId} onChange={(e) => setSampleLeadId(e.target.value)}>
              {leads.map((l) => (
                <option key={l.id} value={l.id}>{l.contact_person} ({l.phone})</option>
              ))}
            </select>
          </div>
          <div className="flex gap-2.5">
            {sampleLead && (
              <a
                href={buildDialLink(sampleLead.phone, dialPrefix)}
                onClick={() => markConnected('calling_system', { dialerPrefix: dialPrefix })}
                className="flex-1 py-2.5 rounded-full bg-[#B5821A] text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Phone className="w-3.5 h-3.5" /> Dial {sampleLead.contact_person.split(' ')[0]}
              </a>
            )}
            <button
              type="button"
              onClick={() => markConnected('calling_system', { dialerPrefix: dialPrefix }).then(() => onClose())}
              className="px-5 py-2.5 rounded-full bg-[#141414] text-white text-xs font-bold cursor-pointer"
            >
              Save &amp; Enable
            </button>
          </div>
        </div>
      )}

      {openKey === 'google_calendar' && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-2xl bg-[#FAF8F4] border border-[#EFEAE1] text-xs space-y-2">
            <div className="font-bold text-[#141414]">Scheduled CRM Meetings ({meetings.length})</div>
            <div className="max-h-44 overflow-y-auto divide-y divide-[#EFEAE1]">
              {meetings.slice(0, 6).map((m) => (
                <div key={m.id} className="py-2 flex items-center justify-between gap-2">
                  <span className="truncate font-medium">{m.title}</span>
                  <a
                    href={buildGoogleCalendarUrl({
                      title: m.title,
                      startIso: m.scheduled_at,
                      details: m.notes || '',
                      location: m.location_or_link || 'Google Meet',
                    })}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] font-bold text-[#976B12] hover:underline shrink-0 inline-flex items-center gap-1"
                  >
                    Add <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          </div>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={async () => {
                downloadICS(meetings, leads);
                await markConnected('google_calendar', { mode: 'ics_and_gcal_links' });
              }}
              className="flex-1 py-2.5 rounded-full bg-[#141414] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" /> Download .ICS Calendar
            </button>
            <button
              type="button"
              onClick={() => markConnected('google_calendar', { mode: 'ics_and_gcal_links' }).then(() => onClose())}
              className="px-5 py-2.5 rounded-full bg-[#FDF4E0] text-[#976B12] border border-[#EFE0BE] text-xs font-bold cursor-pointer"
            >
              Enable
            </button>
          </div>
        </div>
      )}

      {openKey === 'email_sync' && (
        <div className="space-y-4">
          <div>
            <FieldLabel>Subject Template</FieldLabel>
            <input className={inputCls} value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Body Template</FieldLabel>
            <textarea rows={5} className={inputCls} value={emailBody} onChange={(e) => setEmailBody(e.target.value)} />
          </div>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={async () => {
                await markConnected('email_sync', { emailSubject, emailBody });
                if (sampleLead) {
                  const vars = {
                    name: sampleLead.contact_person,
                    business: sampleLead.business_name,
                    service: sampleLead.service_interested || 'Growth Retainer',
                    value: formatINR(sampleLead.potential_value),
                  };
                  window.location.href = buildMailtoLink(
                    sampleLead.email || '',
                    applyTemplate(emailSubject, vars),
                    applyTemplate(emailBody, vars)
                  );
                }
              }}
              className="flex-1 py-2.5 rounded-full bg-[#B5821A] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5" /> Test Email Draft
            </button>
            <button
              type="button"
              onClick={() => markConnected('email_sync', { emailSubject, emailBody }).then(() => onClose())}
              className="px-5 py-2.5 rounded-full bg-[#141414] text-white text-xs font-bold cursor-pointer"
            >
              Save &amp; Enable
            </button>
          </div>
        </div>
      )}

      {openKey === 'ai_call_analysis' && (
        <div className="space-y-4">
          <div>
            <FieldLabel>Paste Call Notes or Transcript</FieldLabel>
            <textarea
              rows={4}
              className={inputCls}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="e.g. Client is interested and approved the budget. Asked for proposal and wants to schedule a demo this week."
            />
          </div>
          <button
            type="button"
            onClick={async () => {
              if (!transcript.trim()) return;
              const res = analyzeCallTranscript(transcript);
              setAnalysis(res);
              await markConnected('ai_call_analysis', { engine: 'local_keyword_analyzer' });
            }}
            className="w-full py-2.5 rounded-full bg-[#141414] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#F6E5BE]" /> Analyze Call Notes (Free)
          </button>

          {analysis && (
            <div className="card-parchment p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#141414]">Sentiment: {analysis.sentiment}</span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#141414] text-white font-bold tabular-nums">
                  Score: {analysis.score}/100
                </span>
              </div>
              {analysis.buyingSignals.length > 0 && (
                <div>
                  <strong className="text-[#15803D]">Buying signals:</strong> {analysis.buyingSignals.join(', ')}
                </div>
              )}
              {analysis.objections.length > 0 && (
                <div>
                  <strong className="text-[#B91C1C]">Objections:</strong> {analysis.objections.join(', ')}
                </div>
              )}
              <div className="pt-2 border-t border-[#EADBB7] text-[#4A463F]">
                <strong>Recommended next step:</strong> {analysis.nextStep}
              </div>
              <div className="flex items-center gap-1 text-[10px] text-[#7A6A49]">
                <CheckCircle2 className="w-3 h-3" /> Analyzed locally in browser — zero API charges.
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
};
