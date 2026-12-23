import React, { useState } from 'react';
import {
  Shield,
  Database,
  Megaphone,
  Plug,
  Download,
  FileSpreadsheet,
  MessageCircle,
  Phone,
  Calendar,
  Mail,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCRM } from '../context/CRMDataContext';
import { FieldLabel, inputCls } from '../components/ui';
import { IntegrationConfigModal } from '../components/IntegrationModals';
import type { IntegrationKey } from '../components/IntegrationModals';
import { formatDateTime } from '../lib/format';
import { exportJSONBackup } from '../lib/exports';

const INTEGRATIONS: {
  key: IntegrationKey;
  name: string;
  desc: string;
  freeLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    key: 'google_sheets',
    name: 'Google Sheets Sync',
    desc: 'Pull leads from any public Sheet URL & export CSV',
    freeLabel: 'Public CSV Sync',
    icon: FileSpreadsheet,
  },
  {
    key: 'whatsapp_api',
    name: 'WhatsApp Messaging',
    desc: 'Pre-filled template follow-ups via wa.me links',
    freeLabel: 'wa.me Deep Link',
    icon: MessageCircle,
  },
  {
    key: 'calling_system',
    name: 'Click-to-Call Dialer',
    desc: 'Direct tel: dialer launch & call outcome logging',
    freeLabel: 'Native tel: Dialer',
    icon: Phone,
  },
  {
    key: 'google_calendar',
    name: 'Google Calendar',
    desc: '1-click Google Calendar links & .ics export',
    freeLabel: 'Calendar & .ICS',
    icon: Calendar,
  },
  {
    key: 'email_sync',
    name: 'Email Templates',
    desc: 'Pre-filled proposal drafts in your mail client',
    freeLabel: 'mailto: Templates',
    icon: Mail,
  },
  {
    key: 'ai_call_analysis',
    name: 'Call Notes Analyzer',
    desc: 'Local sentiment, objections & coaching score',
    freeLabel: 'Local Analyzer',
    icon: Sparkles,
  },
];

export const SettingsPage: React.FC = () => {
  const { employee } = useAuth();
  const { settings, auditLogs, leads, calls, deals, meetings, followUps, saveSetting, createAnnouncement, toast } = useCRM();

  const company = settings.company || { name: 'Founders Plug', currency: 'INR', timezone: 'Asia/Kolkata' };
  const [companyName, setCompanyName] = useState(String(company.name || 'Founders Plug'));
  const [announceTitle, setAnnounceTitle] = useState('');
  const [announceMsg, setAnnounceMsg] = useState('');
  const [activeIntegration, setActiveIntegration] = useState<IntegrationKey | null>(null);
  const [enablingAll, setEnablingAll] = useState(false);

  const savedMap = (settings.integrations || {}) as Record<string, { status?: string }>;

  const handleEnableAllFree = async () => {
    setEnablingAll(true);
    const next: Record<string, unknown> = { ...savedMap };
    INTEGRATIONS.forEach((intg) => {
      next[intg.key] = {
        ...((savedMap[intg.key] as Record<string, unknown>) || {}),
        status: 'connected_free',
        updated_at: new Date().toISOString(),
      };
    });
    const ok = await saveSetting('integrations', next);
    if (ok) toast('All 6 free integrations are now enabled!');
    setEnablingAll(false);
  };

  const handleBackup = () => {
    exportJSONBackup(`founders-plug-backup-${new Date().toISOString().slice(0, 10)}`, {
      exported_at: new Date().toISOString(),
      leads,
      calls,
      deals,
      meetings,
      followUps,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#141414]">Settings, Integrations &amp; Audit</h1>
          <p className="text-xs text-[#6E6A63]">Configure workspace settings, activate free integrations, and inspect audit logs.</p>
        </div>
        <button
          type="button"
          onClick={handleBackup}
          className="px-4 py-2 rounded-full bg-[#141414] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer self-start"
        >
          <Download className="w-3.5 h-3.5" /> Download JSON Backup
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Company Config */}
        <div className="card-surface p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#141414]">
            <Database className="w-4 h-4 text-[#B5821A]" /> Workspace Configuration
          </div>
          <div>
            <FieldLabel>Company Name</FieldLabel>
            <input
              className={inputCls}
              value={companyName}
              disabled={employee?.role !== 'admin'}
              onChange={(e) => setCompanyName(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#FAF8F4]">
              <div className="text-[#6E6A63]">Currency</div>
              <div className="font-bold text-[#141414] mt-0.5">INR (₹)</div>
            </div>
            <div className="p-3 rounded-xl bg-[#FAF8F4]">
              <div className="text-[#6E6A63]">Timezone</div>
              <div className="font-bold text-[#141414] mt-0.5">Asia/Kolkata (IST)</div>
            </div>
          </div>
          {employee?.role === 'admin' && (
            <button
              type="button"
              onClick={() =>
                saveSetting('company', { ...company, name: companyName.trim() || 'Founders Plug' })
              }
              className="px-5 py-2 rounded-full bg-[#141414] text-white text-xs font-bold cursor-pointer"
            >
              Save Configuration
            </button>
          )}
        </div>

        {/* Team Announcement */}
        <div className="card-surface p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#141414]">
            <Megaphone className="w-4 h-4 text-[#B5821A]" /> Send Team Announcement
          </div>
          <div>
            <FieldLabel>Title</FieldLabel>
            <input
              className={inputCls}
              value={announceTitle}
              disabled={employee?.role === 'executive'}
              onChange={(e) => setAnnounceTitle(e.target.value)}
              placeholder="e.g. Friday Closing Sprint"
            />
          </div>
          <div>
            <FieldLabel>Message</FieldLabel>
            <textarea
              rows={2}
              className={inputCls}
              value={announceMsg}
              disabled={employee?.role === 'executive'}
              onChange={(e) => setAnnounceMsg(e.target.value)}
              placeholder="Share target reminders or updates with the sales team..."
            />
          </div>
          {employee?.role !== 'executive' && (
            <button
              type="button"
              onClick={async () => {
                if (!announceTitle.trim() || !announceMsg.trim()) return;
                await createAnnouncement(announceTitle.trim(), announceMsg.trim(), null);
                setAnnounceTitle('');
                setAnnounceMsg('');
              }}
              className="px-5 py-2 rounded-full bg-[#B5821A] text-white text-xs font-bold cursor-pointer"
            >
              Broadcast Notification
            </button>
          )}
        </div>
      </div>

      {/* Free Integrations Grid */}
      <div className="card-surface p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-[#141414]">
              <Plug className="w-4 h-4 text-[#B5821A]" /> Free Connected Integrations
            </div>
            <p className="text-[11px] text-[#6E6A63] mt-0.5">
              Works immediately with zero paid API subscriptions — click any card to configure or use.
            </p>
          </div>
          {employee?.role === 'admin' && (
            <button
              type="button"
              disabled={enablingAll}
              onClick={handleEnableAllFree}
              className="px-4 py-2 rounded-full bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer self-start disabled:opacity-60"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {enablingAll ? 'Enabling...' : 'Enable All Free'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {INTEGRATIONS.map((intg) => {
            const Icon = intg.icon;
            const isActive = savedMap[intg.key]?.status === 'connected_free';
            return (
              <button
                key={intg.key}
                type="button"
                onClick={() => setActiveIntegration(intg.key)}
                className={`text-left p-4 rounded-2xl border transition-all hover:-translate-y-0.5 cursor-pointer ${
                  isActive
                    ? 'bg-[#FFFBF2] border-[#E7D4A7]'
                    : 'bg-[#FAF8F4] border-[#EAE4D9] hover:border-[#D5C399]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                        isActive ? 'bg-[#141414] text-[#F6E5BE]' : 'bg-white text-[#141414] border border-[#E6DFD2]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-bold text-[#141414] truncate">{intg.name}</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap border ${
                      isActive
                        ? 'bg-[#ECFDF3] text-[#15803D] border-[#BBF7D0]'
                        : 'bg-white text-[#7A746A] border-[#E6DFD2]'
                    }`}
                  >
                    {isActive ? 'Active (Free)' : 'Setup Free'}
                  </span>
                </div>
                <p className="text-[11px] text-[#6E6A63]">{intg.desc}</p>
                <div className="text-[10px] font-semibold text-[#976B12] mt-2">{intg.freeLabel} →</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Audit Logs */}
      {employee?.role !== 'executive' && (
        <div className="card-surface overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EFEAE1] flex items-center gap-2 text-sm font-bold text-[#141414]">
            <Shield className="w-4 h-4 text-[#B5821A]" /> Security &amp; Audit Logs
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF8F4] text-[#6E6A63] uppercase text-[10px]">
                <tr>
                  <th className="px-5 py-3">Timestamp</th>
                  <th className="px-5 py-3">Actor</th>
                  <th className="px-5 py-3">Action</th>
                  <th className="px-5 py-3">Entity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EDE4]">
                {auditLogs.slice(0, 25).map((log) => (
                  <tr key={log.id}>
                    <td className="px-5 py-3 whitespace-nowrap text-[#6E6A63]">{formatDateTime(log.created_at)}</td>
                    <td className="px-5 py-3 font-bold text-[#141414]">{log.actor_name || 'System'}</td>
                    <td className="px-5 py-3">{log.action}</td>
                    <td className="px-5 py-3 text-[#6E6A63]">{log.entity_type}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <IntegrationConfigModal
        openKey={activeIntegration}
        onClose={() => setActiveIntegration(null)}
      />
    </div>
  );
};
