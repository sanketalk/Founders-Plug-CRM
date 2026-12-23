import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Calendar, Mail, Send } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { SERVICES } from '../types/crm';
import { FieldLabel, inputCls, selectCls } from '../components/ui';

const TIME_SLOTS = [
  '10:00 AM - 10:30 AM',
  '11:30 AM - 12:00 PM',
  '02:00 PM - 02:30 PM',
  '04:00 PM - 04:30 PM',
  '05:30 PM - 06:00 PM',
];

export const PublicInquiryPage: React.FC<{ onBackToLogin: () => void }> = ({ onBackToLogin }) => {
  const [tab, setTab] = useState<'contact' | 'booking' | 'newsletter'>('contact');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [contact, setContact] = useState({
    name: '',
    phone: '',
    email: '',
    service: SERVICES[0],
    message: '',
  });

  const [booking, setBooking] = useState({
    name: '',
    business: '',
    phone: '',
    email: '',
    service: SERVICES[0],
    booking_date: new Date().toISOString().slice(0, 10),
    time_slot: TIME_SLOTS[0],
  });

  const [newsletterEmail, setNewsletterEmail] = useState('');

  const slugify = (s: string) =>
    s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  const submitContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!contact.name.trim() || !contact.phone.trim() || !contact.email.trim() || !contact.message.trim()) {
      setError('Please fill in all required fields.');
      return;
    }
    setBusy(true);
    const { error: err } = await supabase.from('contact_enquiries').insert({
      name: contact.name.trim(),
      phone: contact.phone.trim(),
      email: contact.email.trim(),
      service_slug: slugify(contact.service),
      service_title: contact.service,
      message: contact.message.trim(),
      status: 'new',
    });
    setBusy(false);
    if (err) {
      setError(err.message);
    } else {
      setSuccess('Thank you! Your inquiry has been saved and synced straight into our CRM.');
      setContact({ name: '', phone: '', email: '', service: SERVICES[0], message: '' });
    }
  };

  const submitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!booking.name.trim() || !booking.phone.trim() || !booking.email.trim() || !booking.booking_date) {
      setError('Please fill in all required booking fields.');
      return;
    }
    setBusy(true);
    const { error: err } = await supabase.from('bookings').insert({
      name: booking.name.trim(),
      business: booking.business.trim() || null,
      phone: booking.phone.trim(),
      email: booking.email.trim(),
      service_slug: slugify(booking.service),
      service_title: booking.service,
      booking_date: booking.booking_date,
      time_slot: booking.time_slot,
      status: 'pending',
    });
    setBusy(false);
    if (err) {
      setError(err.message);
    } else {
      setSuccess('Call booked! It has been saved and added directly to the Founders Plug CRM calendar.');
      setBooking({
        name: '',
        business: '',
        phone: '',
        email: '',
        service: SERVICES[0],
        booking_date: new Date().toISOString().slice(0, 10),
        time_slot: TIME_SLOTS[0],
      });
    }
  };

  const submitNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!newsletterEmail.trim() || !newsletterEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setBusy(true);
    const { error: err } = await supabase.from('newsletter_subscribers').insert({
      email: newsletterEmail.trim().toLowerCase(),
      source: 'crm_public_form',
    });
    setBusy(false);
    if (err) {
      setError(err.message);
    } else {
      setSuccess('Subscribed! You will now receive growth playbooks from Founders Plug.');
      setNewsletterEmail('');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-2xl card-surface p-6 sm:p-9 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#141414] text-[#F6E5BE] flex items-center justify-center font-extrabold text-sm">
              FP
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-[#141414]">Founders Plug</h1>
              <p className="text-[11px] text-[#6E6A63]">Public Website Inquiry &amp; Booking Form</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onBackToLogin}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F4F1EA] hover:bg-[#EAE4D9] text-xs font-bold text-[#141414] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> CRM Login
          </button>
        </div>

        <div className="inline-flex p-1 rounded-full bg-[#F4F1EA] border border-[#E8E2D7] w-full sm:w-auto">
          {[
            { k: 'contact', l: 'Contact Inquiry' },
            { k: 'booking', l: 'Book Strategy Call' },
            { k: 'newsletter', l: 'Newsletter' },
          ].map((t) => (
            <button
              key={t.k}
              type="button"
              onClick={() => {
                setTab(t.k as typeof tab);
                setError(null);
                setSuccess(null);
              }}
              className={`flex-1 sm:flex-initial px-4 py-2 rounded-full text-xs font-bold cursor-pointer transition-all ${
                tab === t.k ? 'bg-[#141414] text-white' : 'text-[#6E6A63]'
              }`}
            >
              {t.l}
            </button>
          ))}
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-semibold text-[#B91C1C]">
            {error}
          </div>
        )}
        {success && (
          <div className="p-3 rounded-xl bg-[#ECFDF3] border border-[#BBF7D0] text-xs font-semibold text-[#15803D] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {tab === 'contact' && (
          <form onSubmit={submitContact} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <FieldLabel required>Full Name</FieldLabel>
                <input className={inputCls} value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} placeholder="Your name" />
              </div>
              <div>
                <FieldLabel required>Phone / WhatsApp</FieldLabel>
                <input className={inputCls} value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} placeholder="+91 98200 00000" />
              </div>
              <div>
                <FieldLabel required>Email</FieldLabel>
                <input type="email" className={inputCls} value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} placeholder="you@company.com" />
              </div>
              <div>
                <FieldLabel>Service Interested In</FieldLabel>
                <select className={selectCls} value={contact.service} onChange={(e) => setContact({ ...contact, service: e.target.value })}>
                  {SERVICES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div>
              <FieldLabel required>How can we help?</FieldLabel>
              <textarea rows={3} className={inputCls} value={contact.message} onChange={(e) => setContact({ ...contact, message: e.target.value })} placeholder="Tell us about your business goals..." />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-full bg-[#141414] hover:bg-[#2A2824] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Send className="w-4 h-4" /> {busy ? 'Sending...' : 'Submit Inquiry'}
            </button>
          </form>
        )}

        {tab === 'booking' && (
          <form onSubmit={submitBooking} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <FieldLabel required>Full Name</FieldLabel>
                <input className={inputCls} value={booking.name} onChange={(e) => setBooking({ ...booking, name: e.target.value })} placeholder="Your name" />
              </div>
              <div>
                <FieldLabel>Business Name</FieldLabel>
                <input className={inputCls} value={booking.business} onChange={(e) => setBooking({ ...booking, business: e.target.value })} placeholder="Company / Brand" />
              </div>
              <div>
                <FieldLabel required>Phone / WhatsApp</FieldLabel>
                <input className={inputCls} value={booking.phone} onChange={(e) => setBooking({ ...booking, phone: e.target.value })} placeholder="+91 98200 00000" />
              </div>
              <div>
                <FieldLabel required>Email</FieldLabel>
                <input type="email" className={inputCls} value={booking.email} onChange={(e) => setBooking({ ...booking, email: e.target.value })} placeholder="you@company.com" />
              </div>
              <div>
                <FieldLabel>Service</FieldLabel>
                <select className={selectCls} value={booking.service} onChange={(e) => setBooking({ ...booking, service: e.target.value })}>
                  {SERVICES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <FieldLabel required>Preferred Date</FieldLabel>
                <input type="date" className={inputCls} value={booking.booking_date} onChange={(e) => setBooking({ ...booking, booking_date: e.target.value })} />
              </div>
            </div>
            <div>
              <FieldLabel required>Preferred Time Slot (IST)</FieldLabel>
              <select className={selectCls} value={booking.time_slot} onChange={(e) => setBooking({ ...booking, time_slot: e.target.value })}>
                {TIME_SLOTS.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
              </select>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-full bg-[#B5821A] hover:bg-[#976B12] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Calendar className="w-4 h-4" /> {busy ? 'Booking...' : 'Confirm Strategy Call'}
            </button>
          </form>
        )}

        {tab === 'newsletter' && (
          <form onSubmit={submitNewsletter} className="space-y-4">
            <p className="text-xs text-[#6E6A63]">
              Get practical B2B sales &amp; founder growth insights straight from Founders Plug.
            </p>
            <div>
              <FieldLabel required>Email Address</FieldLabel>
              <input
                type="email"
                className={inputCls}
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="founder@company.com"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-full bg-[#141414] hover:bg-[#2A2824] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Mail className="w-4 h-4" /> {busy ? 'Subscribing...' : 'Subscribe'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
