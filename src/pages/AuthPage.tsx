import React, { useState } from 'react';
import { ShieldCheck, ArrowRight, Lock, Mail, User as UserIcon, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { FieldLabel, inputCls } from '../components/ui';

export const AuthPage: React.FC<{ onOpenInquiry?: () => void }> = ({ onOpenInquiry }) => {
  const { signIn, signUp, authError } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setInfoMsg(null);
    if (!email.trim() || !password.trim()) {
      setLocalError('Please enter both email and password.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'signin') {
        const res = await signIn(email, password);
        if (res.error) setLocalError(res.error);
      } else {
        const res = await signUp(email, password, fullName);
        if (res.error) setLocalError(res.error);
        if (res.message) setInfoMsg(res.message);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Brand Showcase */}
        <div className="lg:col-span-6 card-parchment p-7 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-[#B5821A]/10 blur-2xl pointer-events-none" />
          <div>
            <div className="inline-flex items-center gap-2.5 mb-8">
              <div className="w-10 h-10 rounded-2xl bg-[#141414] text-[#F6E5BE] flex items-center justify-center font-extrabold text-sm shadow-sm">
                FP
              </div>
              <div>
                <div className="text-base font-extrabold tracking-tight text-[#141414]">Founders Plug</div>
                <div className="text-[11px] font-medium text-[#7A6A49]">Sales Performance &amp; CRM</div>
              </div>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#141414] leading-[1.12]">
              Ready to seal some{' '}
              <span className="text-[#8B6413]">deals today?</span>
            </h1>
            <p className="mt-4 text-sm text-[#5C5343] leading-relaxed max-w-md">
              Track every cold call, follow-up, demo, proposal, and closed rupee in one calm, role-secured workspace backed by Supabase PostgreSQL &amp; live updates.
            </p>
          </div>

          <div className="mt-8 space-y-2.5 text-xs text-[#5C5343]">
            {[
              'Role-based dashboards for Admin, Managers & Executives',
              'Real-time lead pipeline with drag-and-drop Kanban',
              'Live call tracking, follow-up reminders & daily reports',
              'INR revenue analytics with CSV, Excel & PDF exports',
            ].map((item) => (
              <div key={item} className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#B5821A] shrink-0" />
                <span className="font-medium text-[#4A4235]">{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-6 card-surface p-7 sm:p-10 flex flex-col justify-center">
          <div className="inline-flex p-1 rounded-full bg-[#F4F1EA] border border-[#E8E2D7] self-start mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setLocalError(null);
                setInfoMsg(null);
              }}
              className={`px-5 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                mode === 'signin' ? 'bg-[#141414] text-white shadow-sm' : 'text-[#6E6A63] hover:text-[#141414]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setLocalError(null);
                setInfoMsg(null);
              }}
              className={`px-5 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                mode === 'signup' ? 'bg-[#141414] text-white shadow-sm' : 'text-[#6E6A63] hover:text-[#141414]'
              }`}
            >
              Create Account
            </button>
          </div>

          <h2 className="text-2xl font-bold text-[#141414] tracking-tight">
            {mode === 'signin' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p className="text-xs text-[#6E6A63] mt-1.5 mb-6">
            {mode === 'signin'
              ? 'Sign in with your Founders Plug work email and password.'
              : 'New team members are automatically linked to their CRM profile and synced in real time.'}
          </p>

          {(localError || authError) && (
            <div className="mb-4 p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C]">
              {localError || authError}
            </div>
          )}

          {infoMsg && (
            <div className="mb-4 p-3 rounded-xl bg-[#ECFDF3] border border-[#BBF7D0] text-xs font-medium text-[#15803D]">
              {infoMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <FieldLabel>Full Name</FieldLabel>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-[#9A948A] absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    className={`${inputCls} pl-10`}
                  />
                </div>
              </div>
            )}

            <div>
              <FieldLabel required>Work Email</FieldLabel>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#9A948A] absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className={`${inputCls} pl-10`}
                />
              </div>
            </div>

            <div>
              <FieldLabel required>Password</FieldLabel>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#9A948A] absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className={`${inputCls} pl-10`}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-full bg-[#141414] hover:bg-[#2A2824] text-white text-sm font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-60 cursor-pointer"
            >
              {busy ? 'Please wait...' : mode === 'signin' ? 'Sign In to CRM' : 'Create Account'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#EFEAE1] flex items-center justify-between gap-2 text-[11px] text-[#6E6A63] flex-wrap">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#B5821A] shrink-0" />
              Protected by Supabase Auth &amp; RLS.
            </span>
            {onOpenInquiry && (
              <button
                type="button"
                onClick={onOpenInquiry}
                className="font-bold text-[#976B12] hover:underline cursor-pointer"
              >
                Submit a website inquiry →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
