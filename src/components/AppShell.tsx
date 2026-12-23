import React, { useState, useMemo } from 'react';
import {
  Home,
  Users,
  PhoneCall,
  CalendarClock,
  IndianRupee,
  Trophy,
  Target,
  FileBarChart2,
  BarChart3,
  Settings,
  Bell,
  Search,
  LogOut,
  Plus,
  Menu,
  X,
  CheckCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCRM } from '../context/CRMDataContext';
import { Avatar } from './ui';
import { formatDateTime } from '../lib/format';
import type { PageKey } from '../types/crm';

interface AppShellProps {
  page: PageKey;
  onNavigate: (p: PageKey) => void;
  globalSearch: string;
  onGlobalSearchChange: (val: string) => void;
  onQuickAddLead: () => void;
  onQuickLogCall: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { key: PageKey; label: string; icon: React.ComponentType<{ className?: string }>; roles?: string[] }[] = [
  { key: 'dashboard', label: 'Overview', icon: Home },
  { key: 'leads', label: 'Leads CRM', icon: Users },
  { key: 'activities', label: 'Sales Activity', icon: PhoneCall },
  { key: 'follow-ups', label: 'Follow-Ups', icon: CalendarClock },
  { key: 'deals', label: 'Revenue & Deals', icon: IndianRupee },
  { key: 'team', label: 'Team Performance', icon: Trophy },
  { key: 'targets', label: 'Targets & Goals', icon: Target },
  { key: 'reports', label: 'Daily Reports', icon: FileBarChart2 },
  { key: 'analytics', label: 'Analytics & Export', icon: BarChart3 },
  { key: 'settings', label: 'Settings & Audit', icon: Settings },
];

export const AppShell: React.FC<AppShellProps> = ({
  page,
  onNavigate,
  globalSearch,
  onGlobalSearchChange,
  onQuickAddLead,
  onQuickLogCall,
  children,
}) => {
  const { employee, signOut } = useAuth();
  const { notifications, followUps, markNotificationRead, markAllNotificationsRead } = useCRM();

  const [notifOpen, setNotifOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  const overdueFollowUps = useMemo(
    () =>
      followUps.filter((f) => f.status === 'Pending' && new Date(f.due_at).getTime() < Date.now())
        .length,
    [followUps]
  );

  const roleLabel =
    employee?.role === 'admin'
      ? 'Admin / Owner'
      : employee?.role === 'manager'
      ? 'Sales Manager'
      : 'Sales Executive';

  const mobileTabs: { key: PageKey | 'more'; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'dashboard', label: 'Home', icon: Home },
    { key: 'leads', label: 'Leads', icon: Users },
    { key: 'activities', label: 'Activity', icon: PhoneCall },
    { key: 'analytics', label: 'Analytics', icon: BarChart3 },
    { key: 'more', label: 'More', icon: Menu },
  ];

  return (
    <div className="min-h-screen flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[252px] lg:fixed lg:inset-y-0 lg:left-0 bg-[#FAF8F4]/90 backdrop-blur-md border-r border-[#E8E2D7] z-30">
        <div className="px-5 py-5 flex items-center gap-3 border-b border-[#EFEAE1]">
          <div className="w-10 h-10 rounded-2xl bg-[#141414] text-[#F6E5BE] flex items-center justify-center font-extrabold text-sm shadow-sm shrink-0">
            FP
          </div>
          <div className="min-w-0">
            <div className="text-[15px] font-extrabold tracking-tight text-[#141414] truncate">
              Founders Plug
            </div>
            <div className="text-[11px] font-medium text-[#7B746A] truncate">Sales Performance CRM</div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = page === item.key;
            const badge = item.key === 'follow-ups' && overdueFollowUps > 0 ? overdueFollowUps : 0;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onNavigate(item.key)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-full text-[13px] font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#141414] text-white shadow-sm'
                    : 'text-[#545048] hover:bg-[#EFEAE0] hover:text-[#141414]'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#F6E5BE]' : ''}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                {badge > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                      active ? 'bg-[#B5821A] text-white' : 'bg-[#FEF2F2] text-[#B91C1C]'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#EFEAE1]">
          <div className="p-3 rounded-2xl bg-white border border-[#EAE4D9] flex items-center gap-2.5">
            <Avatar name={employee?.full_name || 'User'} src={employee?.avatar_url} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-[#141414] truncate">{employee?.full_name}</div>
              <div className="text-[10px] font-semibold text-[#976B12] truncate">{roleLabel}</div>
            </div>
            <button
              type="button"
              onClick={signOut}
              title="Sign Out"
              className="w-8 h-8 rounded-full hover:bg-[#F5F2EC] flex items-center justify-center text-[#6E6A63] hover:text-[#B91C1C] transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-[252px] min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 bg-[#F4F1EA]/85 backdrop-blur-md border-b border-[#EAE4D9]/80 px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between gap-3 max-w-[1440px] mx-auto">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              {/* Mobile avatar/logo */}
              <div className="lg:hidden flex items-center gap-2 shrink-0">
                <Avatar name={employee?.full_name || 'User'} src={employee?.avatar_url} size="sm" />
              </div>

              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#8E887E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={globalSearch}
                  onChange={(e) => {
                    onGlobalSearchChange(e.target.value);
                    if (page !== 'leads' && e.target.value.trim().length > 1) {
                      onNavigate('leads');
                    }
                  }}
                  placeholder="Search leads, contacts, phone or exec..."
                  className="w-full pl-10 pr-4 py-2 rounded-full bg-white border border-[#E6DFD2] text-xs sm:text-sm text-[#141414] placeholder:text-[#9A948A] focus:outline-none focus:ring-2 focus:ring-[#B5821A]/25 focus:border-[#B5821A]"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onQuickLogCall}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#B5821A] hover:bg-[#976B12] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                Log Call
              </button>
              <button
                type="button"
                onClick={onQuickAddLead}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#141414] hover:bg-[#2A2824] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">New Lead</span>
              </button>

              {/* Notifications Popover */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  className="w-9 h-9 rounded-full bg-white border border-[#E6DFD2] hover:bg-[#FAF8F4] flex items-center justify-center text-[#141414] relative cursor-pointer"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#B91C1C] text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-[320px] sm:w-[360px] bg-white rounded-[22px] border border-[#E6DFD2] shadow-xl z-50 overflow-hidden">
                    <div className="px-4 py-3 border-b border-[#EFEAE1] flex items-center justify-between">
                      <span className="text-xs font-bold text-[#141414]">Notifications</span>
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#976B12] hover:underline cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                      </button>
                    </div>
                    <div className="max-h-[340px] overflow-y-auto divide-y divide-[#F4F1EA]">
                      {notifications.length === 0 ? (
                        <div className="p-6 text-center text-xs text-[#6E6A63]">No notifications yet.</div>
                      ) : (
                        notifications.slice(0, 12).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              markNotificationRead(n.id);
                              setNotifOpen(false);
                              if (n.link_path === '/leads') onNavigate('leads');
                              else if (n.link_path === '/activities') onNavigate('activities');
                              else if (n.link_path === '/follow-ups') onNavigate('follow-ups');
                              else if (n.link_path === '/targets') onNavigate('targets');
                              else if (n.link_path === '/deals') onNavigate('deals');
                            }}
                            className={`w-full text-left px-4 py-3 hover:bg-[#FAF8F4] transition-colors ${
                              !n.is_read ? 'bg-[#FFFBF2]' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-xs font-bold text-[#141414] flex items-center gap-1.5">
                                {!n.is_read && <span className="w-2 h-2 rounded-full bg-[#B5821A] shrink-0" />}
                                {n.title}
                              </span>
                              <span className="text-[10px] text-[#8E887E] whitespace-nowrap">
                                {formatDateTime(n.created_at)}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#6E6A63] mt-1 leading-relaxed">{n.message}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 pt-5 pb-28 lg:pb-10 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Floating Obsidian Pill Bottom Navigation (inspired by reference image) */}
      <nav className="lg:hidden fixed bottom-4 inset-x-4 z-40 flex justify-center pointer-events-none">
        <div className="pointer-events-auto bg-[#141414] text-white rounded-full p-1.5 shadow-2xl border border-[#2C2A25] flex items-center gap-1 max-w-sm w-full justify-between">
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.key === page || (tab.key === 'more' && moreOpen);
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  if (tab.key === 'more') setMoreOpen(true);
                  else {
                    setMoreOpen(false);
                    onNavigate(tab.key);
                  }
                }}
                className={`flex-1 flex flex-col items-center justify-center py-2 rounded-full transition-all ${
                  isActive ? 'bg-white text-[#141414]' : 'text-[#C8C2B8]'
                }`}
                aria-label={tab.label}
              >
                <Icon className="w-[18px] h-[18px]" />
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile "More" Drawer */}
      {moreOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-end">
          <div className="w-full bg-[#FAF8F4] rounded-t-[28px] border-t border-[#E6DFD2] p-5 max-h-[82vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <Avatar name={employee?.full_name || 'User'} src={employee?.avatar_url} size="md" />
                <div>
                  <div className="text-sm font-bold text-[#141414]">{employee?.full_name}</div>
                  <div className="text-[11px] font-semibold text-[#976B12]">{roleLabel}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="w-8 h-8 rounded-full bg-white border border-[#E6DFD2] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 mb-4">
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onQuickLogCall();
                }}
                className="py-3 rounded-2xl bg-[#B5821A] text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <PhoneCall className="w-4 h-4" /> Quick Log Call
              </button>
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onQuickAddLead();
                }}
                className="py-3 rounded-2xl bg-[#141414] text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Quick Add Lead
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = page === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      onNavigate(item.key);
                      setMoreOpen(false);
                    }}
                    className={`flex items-center gap-2.5 p-3 rounded-2xl text-xs font-semibold border transition-all ${
                      active
                        ? 'bg-[#141414] text-white border-[#141414]'
                        : 'bg-white text-[#141414] border-[#EAE4D9]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={signOut}
              className="mt-4 w-full py-3 rounded-full bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA] text-xs font-bold flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Suppress unused import warning on Sparkles if needed */}
      <span className="hidden"><Sparkles /></span>
    </div>
  );
};
