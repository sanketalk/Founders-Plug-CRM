import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CRMDataProvider, useCRM } from './context/CRMDataContext';
import { AppShell } from './components/AppShell';
import { LeadModal } from './components/LeadModal';
import { QuickLogCallModal } from './components/QuickLogCallModal';
import { AuthPage } from './pages/AuthPage';
import { PublicInquiryPage } from './pages/PublicInquiryPage';
import { DashboardPage } from './pages/DashboardPage';
import { LeadsPage } from './pages/LeadsPage';
import { ActivitiesPage } from './pages/ActivitiesPage';
import { FollowUpsPage } from './pages/FollowUpsPage';
import { DealsPage } from './pages/DealsPage';
import { TeamPage } from './pages/TeamPage';
import { TargetsPage } from './pages/TargetsPage';
import { ReportsPage } from './pages/ReportsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { SettingsPage } from './pages/SettingsPage';
import type { Lead, PageKey } from './types/crm';

const CRMAppInner: React.FC = () => {
  const { user, employee, loading: authLoading } = useAuth();
  const { loading: dataLoading } = useCRM();

  const [page, setPage] = useState<PageKey>('dashboard');
  const [globalSearch, setGlobalSearch] = useState('');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [callModalOpen, setCallModalOpen] = useState(false);
  const [callLead, setCallLead] = useState<Lead | null>(null);
  const [showPublicForm, setShowPublicForm] = useState(() =>
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('form') === 'inquiry'
  );

  if (showPublicForm) {
    return <PublicInquiryPage onBackToLogin={() => setShowPublicForm(false)} />;
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#141414] text-[#F6E5BE] flex items-center justify-center font-extrabold text-lg animate-pulse">
            FP
          </div>
          <div className="text-xs font-semibold text-[#6E6A63]">Loading Founders Plug CRM...</div>
        </div>
      </div>
    );
  }

  if (!user || !employee) {
    return <AuthPage onOpenInquiry={() => setShowPublicForm(true)} />;
  }

  const openAddLead = () => {
    setEditingLead(null);
    setLeadModalOpen(true);
  };

  const openEditLead = (lead: Lead) => {
    setEditingLead(lead);
    setLeadModalOpen(true);
  };

  const openQuickCall = (lead?: Lead) => {
    setCallLead(lead || null);
    setCallModalOpen(true);
  };

  return (
    <AppShell
      page={page}
      onNavigate={setPage}
      globalSearch={globalSearch}
      onGlobalSearchChange={setGlobalSearch}
      onQuickAddLead={openAddLead}
      onQuickLogCall={() => openQuickCall()}
    >
      {dataLoading && (
        <div className="mb-3 h-1 w-full bg-[#EFEAE1] rounded-full overflow-hidden">
          <div className="h-full w-1/3 bg-[#B5821A] rounded-full animate-pulse" />
        </div>
      )}

      {page === 'dashboard' && (
        <DashboardPage
          onNavigate={setPage}
          onSelectLead={(lead) => {
            setSelectedLead(lead);
            setPage('leads');
          }}
          onQuickLogCall={(lead) => openQuickCall(lead)}
        />
      )}

      {page === 'leads' && (
        <LeadsPage
          globalSearch={globalSearch}
          selectedLead={selectedLead}
          onSelectLead={setSelectedLead}
          onOpenAddLead={openAddLead}
          onEditLead={openEditLead}
          onQuickLogCall={(lead) => openQuickCall(lead)}
        />
      )}

      {page === 'activities' && (
        <ActivitiesPage onQuickLogCall={() => openQuickCall()} />
      )}

      {page === 'follow-ups' && <FollowUpsPage />}
      {page === 'deals' && <DealsPage />}
      {page === 'team' && <TeamPage />}
      {page === 'targets' && <TargetsPage />}
      {page === 'reports' && <ReportsPage />}
      {page === 'analytics' && <AnalyticsPage />}
      {page === 'settings' && <SettingsPage />}

      <LeadModal
        open={leadModalOpen}
        onClose={() => setLeadModalOpen(false)}
        editing={editingLead}
      />

      <QuickLogCallModal
        open={callModalOpen}
        onClose={() => setCallModalOpen(false)}
        defaultLead={callLead}
      />
    </AppShell>
  );
};

export function App() {
  return (
    <AuthProvider>
      <CRMDataProvider>
        <CRMAppInner />
      </CRMDataProvider>
    </AuthProvider>
  );
}

export default App;
