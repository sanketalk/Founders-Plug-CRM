import { format } from 'date-fns';
import type { Lead, Meeting } from '../types/crm';

export interface IntegrationConfig {
  enabled: boolean;
  sheetUrl?: string;
  appsScriptUrl?: string;
  whatsappTemplate?: string;
  emailSubject?: string;
  emailBody?: string;
  dialerPrefix?: string;
}

export const DEFAULT_WHATSAPP_TEMPLATE =
  'Hi {name}, this is Founders Plug regarding {service} for {business}. Would love to share a quick growth plan today — when is a good time for a 10-min call?';

export const DEFAULT_EMAIL_SUBJECT = 'Growth Proposal for {business} — Founders Plug';

export const DEFAULT_EMAIL_BODY = `Hi {name},

Following up on our conversation regarding {service} for {business} (est. investment: {value}).

I have prepared a tailored plan with clear milestones and timelines. Let me know a convenient slot for a quick walkthrough call.

Best regards,
Founders Plug Team`;

export function applyTemplate(
  tpl: string,
  vars: { name?: string; business?: string; service?: string; value?: string }
): string {
  return tpl
    .replaceAll('{name}', vars.name || 'there')
    .replaceAll('{business}', vars.business || 'your business')
    .replaceAll('{service}', vars.service || 'our growth package')
    .replaceAll('{value}', vars.value || 'custom quote');
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function buildMailtoLink(email: string, subject: string, body: string): string {
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function buildDialLink(phone: string, prefix = ''): string {
  const cleaned = phone.replace(/[^\d+]/g, '');
  return `tel:${prefix}${cleaned}`;
}

export function googleSheetToCsvUrl(sheetUrl: string): string | null {
  const trimmed = sheetUrl.trim();
  if (!trimmed) return null;
  if (trimmed.includes('output=csv') || trimmed.includes('/export?format=csv')) {
    return trimmed;
  }
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (!match) return null;
  const gidMatch = trimmed.match(/gid=([0-9]+)/);
  const gid = gidMatch ? gidMatch[1] : '0';
  return `https://docs.google.com/spreadsheets/d/${match[1]}/export?format=csv&gid=${gid}`;
}

export function buildGoogleCalendarUrl(meeting: {
  title: string;
  startIso: string;
  durationMinutes?: number;
  details?: string;
  location?: string;
}): string {
  const start = new Date(meeting.startIso);
  const end = new Date(start.getTime() + (meeting.durationMinutes ?? 45) * 60000);
  const fmt = (d: Date) => format(d, "yyyyMMdd'T'HHmmss'Z'");
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: meeting.title,
    dates: `${fmt(start)}/${fmt(end)}`,
    details: meeting.details || 'Founders Plug CRM Meeting',
    location: meeting.location || 'Google Meet',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadICS(meetings: Meeting[], leads: Lead[]) {
  const fmt = (d: Date) => format(d, "yyyyMMdd'T'HHmmss'Z'");
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Founders Plug//Sales CRM//EN',
    'CALSCALE:GREGORIAN',
  ];

  meetings.forEach((m) => {
    const start = new Date(m.scheduled_at);
    const end = new Date(start.getTime() + 45 * 60000);
    const lead = leads.find((l) => l.id === m.lead_id);
    const summary = `${m.title}${lead ? ` (${lead.contact_person})` : ''}`;
    lines.push(
      'BEGIN:VEVENT',
      `UID:${m.id}@foundersplug.in`,
      `DTSTAMP:${fmt(new Date())}`,
      `DTSTART:${fmt(start)}`,
      `DTEND:${fmt(end)}`,
      `SUMMARY:${summary.replace(/[,;]/g, ' ')}`,
      `DESCRIPTION:${(m.notes || m.meeting_type || '').replace(/\n/g, ' ')}`,
      `LOCATION:${m.location_or_link || 'Google Meet'}`,
      'END:VEVENT'
    );
  });

  lines.push('END:VCALENDAR');
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `founders-plug-meetings-${format(new Date(), 'yyyy-MM-dd')}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

export interface CallAnalysisResult {
  score: number;
  sentiment: 'Positive' | 'Neutral' | 'Caution' | 'Negative';
  buyingSignals: string[];
  objections: string[];
  nextStep: string;
}

const POSITIVE_WORDS = ['interested', 'approved', 'ready', 'budget', 'yes', 'confirm', 'demo', 'proposal', 'urgent', 'start', 'signed', 'deal', 'love', 'great', 'schedule', 'booked', 'advance', 'payment'];
const OBJECTION_WORDS = ['expensive', 'costly', 'price', 'budget issue', 'later', 'next month', 'busy', 'not interested', 'competitor', 'freelancer', 'think about', 'cancel', 'hold', 'pause', 'legal', 'delay'];

export function analyzeCallTranscript(text: string): CallAnalysisResult {
  const lower = text.toLowerCase();
  const buyingSignals = POSITIVE_WORDS.filter((w) => lower.includes(w));
  const objections = OBJECTION_WORDS.filter((w) => lower.includes(w));

  let score = 50 + buyingSignals.length * 12 - objections.length * 10;
  score = Math.max(10, Math.min(98, score));

  let sentiment: CallAnalysisResult['sentiment'] = 'Neutral';
  if (score >= 72) sentiment = 'Positive';
  else if (score <= 35) sentiment = 'Negative';
  else if (objections.length > 0) sentiment = 'Caution';

  let nextStep = 'Send a concise summary on WhatsApp and book a 15-min follow-up call within 48 hours.';
  if (buyingSignals.includes('proposal') || buyingSignals.includes('approved')) {
    nextStep = 'Send formal proposal / payment link immediately and schedule closing check-in tomorrow.';
  } else if (buyingSignals.includes('demo') || buyingSignals.includes('schedule')) {
    nextStep = 'Send the Google Calendar invite with Meet link and attach 2 relevant case studies.';
  } else if (objections.includes('price') || objections.includes('expensive')) {
    nextStep = 'Share ROI breakdown or offer a Starter Audit tier to lower initial commitment.';
  } else if (objections.includes('later') || objections.includes('busy')) {
    nextStep = 'Set a Follow-Up Later reminder for next week with a fresh case-study hook.';
  } else if (objections.includes('not interested')) {
    nextStep = 'Mark lead as Lost with reason noted and avoid over-calling.';
  }

  return { score, sentiment, buyingSignals, objections, nextStep };
}
