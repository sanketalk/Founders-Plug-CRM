import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { format } from 'date-fns';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import { STAGE_PROBABILITY } from '../types/crm';
import type {
  Team,
  Employee,
  Lead,
  LeadActivity,
  LeadStatus,
  CallRecord,
  Meeting,
  FollowUp,
  Deal,
  SalesTarget,
  DailyReport,
  NotificationItem,
  AuditLog,
} from '../types/crm';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface CRMDataContextValue {
  teams: Team[];
  employees: Employee[];
  leads: Lead[];
  activities: LeadActivity[];
  calls: CallRecord[];
  meetings: Meeting[];
  followUps: FollowUp[];
  deals: Deal[];
  targets: SalesTarget[];
  dailyReports: DailyReport[];
  notifications: NotificationItem[];
  auditLogs: AuditLog[];
  settings: Record<string, Record<string, unknown>>;
  loading: boolean;
  error: string | null;
  toasts: ToastMessage[];
  toast: (text: string, tone?: 'success' | 'error' | 'info') => void;
  refreshAll: () => Promise<void>;
  createLead: (payload: Partial<Lead>) => Promise<Lead | null>;
  updateLead: (id: string, payload: Partial<Lead>) => Promise<boolean>;
  deleteLead: (id: string) => Promise<boolean>;
  moveLeadStage: (lead: Lead, newStatus: LeadStatus, note?: string) => Promise<boolean>;
  bulkCreateLeads: (rows: Partial<Lead>[]) => Promise<number>;
  addLeadActivity: (payload: Partial<LeadActivity>) => Promise<boolean>;
  logCall: (payload: Partial<CallRecord> & { lead_name?: string }) => Promise<boolean>;
  createMeeting: (payload: Partial<Meeting>) => Promise<boolean>;
  updateMeeting: (id: string, payload: Partial<Meeting>) => Promise<boolean>;
  createFollowUp: (payload: Partial<FollowUp>) => Promise<boolean>;
  updateFollowUp: (id: string, payload: Partial<FollowUp>) => Promise<boolean>;
  createDeal: (payload: Partial<Deal>) => Promise<boolean>;
  updateDeal: (id: string, payload: Partial<Deal>) => Promise<boolean>;
  saveTarget: (payload: Partial<SalesTarget>) => Promise<boolean>;
  submitDailyReport: (payload: Partial<DailyReport>) => Promise<boolean>;
  reviewDailyReport: (id: string, feedback: string) => Promise<boolean>;
  createEmployee: (payload: Partial<Employee>) => Promise<boolean>;
  updateEmployee: (id: string, payload: Partial<Employee>) => Promise<boolean>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  createAnnouncement: (title: string, message: string, employeeId?: string | null) => Promise<boolean>;
  saveSetting: (key: string, value: Record<string, unknown>) => Promise<boolean>;
}

const CRMDataContext = createContext<CRMDataContextValue | null>(null);

export const CRMDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, employee } = useAuth();

  const [teams, setTeams] = useState<Team[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [activities, setActivities] = useState<LeadActivity[]>([]);
  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [targets, setTargets] = useState<SalesTarget[]>([]);
  const [dailyReports, setDailyReports] = useState<DailyReport[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [settings, setSettings] = useState<Record<string, Record<string, unknown>>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const toast = useCallback((text: string, tone: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const logAudit = useCallback(
    async (action: string, entityType: string, entityId?: string | null, details?: Record<string, unknown>) => {
      if (!employee) return;
      await supabase.from('crm_audit_logs').insert({
        actor_id: employee.id,
        actor_name: employee.full_name,
        action,
        entity_type: entityType,
        entity_id: entityId ?? null,
        details: details ?? {},
      });
    },
    [employee]
  );

  const refreshAll = useCallback(async () => {
    if (!user || !employee) return;
    setLoading(true);
    setError(null);
    try {
      const [
        tRes,
        eRes,
        lRes,
        aRes,
        cRes,
        mRes,
        fRes,
        dRes,
        tgRes,
        rRes,
        nRes,
        auRes,
        sRes,
      ] = await Promise.all([
        supabase.from('crm_teams').select('*').order('name'),
        supabase.from('crm_employees').select('*').order('employee_code'),
        supabase.from('crm_leads').select('*').order('created_at', { ascending: false }),
        supabase.from('crm_lead_activities').select('*').order('activity_at', { ascending: false }).limit(500),
        supabase.from('crm_calls').select('*').order('call_date', { ascending: false }).limit(500),
        supabase.from('crm_meetings').select('*').order('scheduled_at', { ascending: false }),
        supabase.from('crm_follow_ups').select('*').order('due_at', { ascending: true }),
        supabase.from('crm_deals').select('*').order('closing_date', { ascending: false }),
        supabase.from('crm_targets').select('*').order('period_month', { ascending: false }),
        supabase.from('crm_daily_reports').select('*').order('report_date', { ascending: false }),
        supabase.from('crm_notifications').select('*').order('created_at', { ascending: false }).limit(60),
        employee.role === 'executive'
          ? Promise.resolve({ data: [], error: null })
          : supabase.from('crm_audit_logs').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('crm_settings').select('*'),
      ]);

      const firstErr = [tRes, eRes, lRes, aRes, cRes, mRes, fRes, dRes, tgRes, rRes, nRes, auRes, sRes].find(
        (r) => r.error
      )?.error;
      if (firstErr) throw firstErr;

      setTeams((tRes.data as Team[]) ?? []);
      setEmployees((eRes.data as Employee[]) ?? []);
      setLeads((lRes.data as Lead[]) ?? []);
      setActivities((aRes.data as LeadActivity[]) ?? []);
      setCalls((cRes.data as CallRecord[]) ?? []);
      setMeetings((mRes.data as Meeting[]) ?? []);
      setFollowUps((fRes.data as FollowUp[]) ?? []);
      setDeals((dRes.data as Deal[]) ?? []);
      setTargets((tgRes.data as SalesTarget[]) ?? []);
      setDailyReports((rRes.data as DailyReport[]) ?? []);
      setNotifications((nRes.data as NotificationItem[]) ?? []);
      setAuditLogs((auRes.data as AuditLog[]) ?? []);

      const settingsMap: Record<string, Record<string, unknown>> = {};
      ((sRes.data as { key: string; value: Record<string, unknown> }[]) ?? []).forEach((row) => {
        settingsMap[row.key] = row.value || {};
      });
      setSettings(settingsMap);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load CRM data';
      setError(msg);
      toast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [user, employee, toast]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  // Realtime updates for CRM tables
  useEffect(() => {
    if (!user || !employee) return;
    const channel = supabase
      .channel('founders-plug-crm-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'crm_leads' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'crm_calls' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'crm_meetings' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'crm_follow_ups' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'crm_deals' }, () => refreshAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'crm_notifications' }, () => refreshAll())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, employee, refreshAll]);

  const createLead = async (payload: Partial<Lead>): Promise<Lead | null> => {
    if (!employee) return null;
    const status = (payload.status || 'New Lead') as LeadStatus;
    const assignedTo = payload.assigned_to || employee.id;
    const assignee = employees.find((e) => e.id === assignedTo);
    const { data, error: err } = await supabase
      .from('crm_leads')
      .insert({
        ...payload,
        assigned_to: assignedTo,
        team_id: payload.team_id || assignee?.team_id || employee.team_id,
        status,
        win_probability: payload.win_probability ?? STAGE_PROBABILITY[status] ?? 20,
        date_added: payload.date_added || format(new Date(), 'yyyy-MM-dd'),
      })
      .select()
      .single();

    if (err || !data) {
      toast(err?.message || 'Could not create lead', 'error');
      return null;
    }

    const created = data as Lead;
    await supabase.from('crm_lead_activities').insert({
      lead_id: created.id,
      employee_id: employee.id,
      activity_type: 'lead_created',
      title: 'Lead Created',
      description: `Added from ${created.lead_source} (${created.business_name})`,
      outcome: 'Captured',
    });

    if (assignedTo !== employee.id) {
      await supabase.from('crm_notifications').insert({
        employee_id: assignedTo,
        title: 'New Lead Assigned',
        message: `${created.business_name} (${created.contact_person}) was assigned to you.`,
        type: 'lead_assigned',
        link_path: '/leads',
      });
    }

    await logAudit('Created lead', 'crm_leads', created.id, { business: created.business_name });
    toast(`Lead "${created.business_name}" added`);
    await refreshAll();
    return created;
  };

  const updateLead = async (id: string, payload: Partial<Lead>): Promise<boolean> => {
    const { error: err } = await supabase.from('crm_leads').update(payload).eq('id', id);
    if (err) {
      toast(err.message, 'error');
      return false;
    }
    await logAudit('Updated lead', 'crm_leads', id, payload as Record<string, unknown>);
    toast('Lead updated');
    await refreshAll();
    return true;
  };

  const deleteLead = async (id: string): Promise<boolean> => {
    const { error: err } = await supabase.from('crm_leads').delete().eq('id', id);
    if (err) {
      toast(err.message, 'error');
      return false;
    }
    await logAudit('Deleted lead', 'crm_leads', id);
    toast('Lead removed');
    await refreshAll();
    return true;
  };

  const moveLeadStage = async (lead: Lead, newStatus: LeadStatus, note?: string): Promise<boolean> => {
    if (!employee || lead.status === newStatus) return false;
    const oldStatus = lead.status;
    const { error: err } = await supabase
      .from('crm_leads')
      .update({
        status: newStatus,
        win_probability: STAGE_PROBABILITY[newStatus] ?? lead.win_probability,
        last_contact_date: new Date().toISOString(),
      })
      .eq('id', lead.id);

    if (err) {
      toast(err.message, 'error');
      return false;
    }

    await supabase.from('crm_lead_activities').insert({
      lead_id: lead.id,
      employee_id: employee.id,
      activity_type: newStatus === 'Won' ? 'deal_won' : newStatus === 'Lost' ? 'deal_lost' : 'status_change',
      title: `Stage changed to ${newStatus}`,
      description: note || `Moved from ${oldStatus} → ${newStatus}`,
      old_status: oldStatus,
      new_status: newStatus,
      outcome: newStatus,
    });

    if (newStatus === 'Won') {
      await supabase.from('crm_notifications').insert({
        employee_id: null,
        title: 'Deal Won!',
        message: `${employee.full_name} won ${lead.business_name} worth ₹${Number(lead.potential_value).toLocaleString('en-IN')}.`,
        type: 'deal_won',
        link_path: '/deals',
      });
    } else if (newStatus === 'Lost') {
      await supabase.from('crm_notifications').insert({
        employee_id: lead.assigned_to,
        title: 'Deal Marked Lost',
        message: `${lead.business_name} moved to Lost.`,
        type: 'deal_lost',
        link_path: '/leads',
      });
    }

    await logAudit('Changed lead stage', 'crm_leads', lead.id, { from: oldStatus, to: newStatus });
    toast(`${lead.business_name} → ${newStatus}`);
    await refreshAll();
    return true;
  };

  const bulkCreateLeads = async (rows: Partial<Lead>[]): Promise<number> => {
    if (!employee || rows.length === 0) return 0;
    const prepared = rows.map((r) => ({
      business_name: r.business_name || 'Unnamed Business',
      contact_person: r.contact_person || 'Unknown',
      phone: r.phone || '',
      whatsapp: r.whatsapp || r.phone || null,
      email: r.email || null,
      business_category: r.business_category || null,
      business_location: r.business_location || null,
      website_url: r.website_url || null,
      lead_source: r.lead_source || 'Bulk CSV Import',
      assigned_to: r.assigned_to || employee.id,
      team_id: r.team_id || employee.team_id,
      status: (r.status || 'New Lead') as LeadStatus,
      potential_value: Number(r.potential_value || 0),
      win_probability: STAGE_PROBABILITY[(r.status || 'New Lead') as LeadStatus] ?? 15,
      service_interested: r.service_interested || null,
      notes: r.notes || null,
      date_added: format(new Date(), 'yyyy-MM-dd'),
    }));

    const { data, error: err } = await supabase.from('crm_leads').insert(prepared).select();
    if (err) {
      toast(err.message, 'error');
      return 0;
    }
    const inserted = (data as Lead[]) ?? [];
    await logAudit('Bulk imported leads', 'crm_leads', null, { count: inserted.length });
    toast(`Imported ${inserted.length} leads`);
    await refreshAll();
    return inserted.length;
  };

  const addLeadActivity = async (payload: Partial<LeadActivity>): Promise<boolean> => {
    if (!employee) return false;
    const { error: err } = await supabase.from('crm_lead_activities').insert({
      ...payload,
      employee_id: payload.employee_id || employee.id,
      activity_at: payload.activity_at || new Date().toISOString(),
    });
    if (err) {
      toast(err.message, 'error');
      return false;
    }
    if (payload.lead_id) {
      await supabase
        .from('crm_leads')
        .update({ last_contact_date: new Date().toISOString() })
        .eq('id', payload.lead_id);
    }
    toast('Activity logged');
    await refreshAll();
    return true;
  };

  const logCall = async (payload: Partial<CallRecord> & { lead_name?: string }): Promise<boolean> => {
    if (!employee) return false;
    const { lead_name, ...callData } = payload;
    const { error: err } = await supabase.from('crm_calls').insert({
      lead_id: callData.lead_id || null,
      employee_id: callData.employee_id || employee.id,
      call_date: callData.call_date || new Date().toISOString(),
      duration_seconds: Number(callData.duration_seconds || 0),
      disposition: callData.disposition || 'Connected',
      notes: callData.notes || null,
    });
    if (err) {
      toast(err.message, 'error');
      return false;
    }
    if (callData.lead_id) {
      await supabase.from('crm_lead_activities').insert({
        lead_id: callData.lead_id,
        employee_id: employee.id,
        activity_type: 'call',
        title: `Call — ${callData.disposition}`,
        description: callData.notes || `Duration: ${callData.duration_seconds || 0}s`,
        outcome: callData.disposition,
      });
      await supabase
        .from('crm_leads')
        .update({ last_contact_date: new Date().toISOString() })
        .eq('id', callData.lead_id);
    }
    toast(`Call logged${lead_name ? ` (${lead_name})` : ''}`);
    await refreshAll();
    return true;
  };

  const createMeeting = async (payload: Partial<Meeting>): Promise<boolean> => {
    if (!employee) return false;
    const { error: err } = await supabase.from('crm_meetings').insert({
      ...payload,
      employee_id: payload.employee_id || employee.id,
      status: payload.status || 'Booked',
    });
    if (err) {
      toast(err.message, 'error');
      return false;
    }
    if (payload.lead_id) {
      await supabase.from('crm_lead_activities').insert({
        lead_id: payload.lead_id,
        employee_id: employee.id,
        activity_type: 'meeting',
        title: `Meeting Booked — ${payload.title || 'Strategy Call'}`,
        description: payload.notes || payload.location_or_link || '',
        outcome: payload.status || 'Booked',
      });
    }
    await supabase.from('crm_notifications').insert({
      employee_id: payload.employee_id || employee.id,
      title: 'Meeting Scheduled',
      message: `${payload.title || 'Sales meeting'} scheduled.`,
      type: 'meeting',
      link_path: '/activities',
    });
    toast('Meeting scheduled');
    await refreshAll();
    return true;
  };

  const updateMeeting = async (id: string, payload: Partial<Meeting>): Promise<boolean> => {
    const { error: err } = await supabase.from('crm_meetings').update(payload).eq('id', id);
    if (err) {
      toast(err.message, 'error');
      return false;
    }
    toast('Meeting updated');
    await refreshAll();
    return true;
  };

  const createFollowUp = async (payload: Partial<FollowUp>): Promise<boolean> => {
    if (!employee) return false;
    const { error: err } = await supabase.from('crm_follow_ups').insert({
      ...payload,
      employee_id: payload.employee_id || employee.id,
      status: payload.status || 'Pending',
    });
    if (err) {
      toast(err.message, 'error');
      return false;
    }
    if (payload.lead_id && payload.due_at) {
      await supabase
        .from('crm_leads')
        .update({ next_follow_up_date: payload.due_at })
        .eq('id', payload.lead_id);
      await supabase.from('crm_lead_activities').insert({
        lead_id: payload.lead_id,
        employee_id: employee.id,
        activity_type: 'follow_up',
        title: `Follow-Up Scheduled: ${payload.follow_up_type || 'Callback'}`,
        description: payload.title || payload.notes || '',
        outcome: 'Scheduled',
      });
    }
    toast('Follow-up scheduled');
    await refreshAll();
    return true;
  };

  const updateFollowUp = async (id: string, payload: Partial<FollowUp>): Promise<boolean> => {
    const { error: err } = await supabase
      .from('crm_follow_ups')
      .update({
        ...payload,
        completed_at: payload.status === 'Completed' ? new Date().toISOString() : undefined,
      })
      .eq('id', id);
    if (err) {
      toast(err.message, 'error');
      return false;
    }
    toast(payload.status === 'Completed' ? 'Follow-up marked complete' : 'Follow-up updated');
    await refreshAll();
    return true;
  };

  const createDeal = async (payload: Partial<Deal>): Promise<boolean> => {
    if (!employee) return false;
    const empId = payload.employee_id || employee.id;
    const assignee = employees.find((e) => e.id === empId);
    const { error: err } = await supabase.from('crm_deals').insert({
      ...payload,
      employee_id: empId,
      team_id: payload.team_id || assignee?.team_id || employee.team_id,
      closing_date: payload.closing_date || format(new Date(), 'yyyy-MM-dd'),
    });
    if (err) {
      toast(err.message, 'error');
      return false;
    }
    if (payload.status === 'Won') {
      await supabase.from('crm_notifications').insert({
        employee_id: null,
        title: 'New Deal Closed!',
        message: `${payload.deal_name} closed for ₹${Number(payload.amount || 0).toLocaleString('en-IN')}.`,
        type: 'deal_won',
        link_path: '/deals',
      });
    }
    await logAudit('Created deal', 'crm_deals', null, { name: payload.deal_name, amount: payload.amount });
    toast('Deal saved');
    await refreshAll();
    return true;
  };

  const updateDeal = async (id: string, payload: Partial<Deal>): Promise<boolean> => {
    const { error: err } = await supabase.from('crm_deals').update(payload).eq('id', id);
    if (err) {
      toast(err.message, 'error');
      return false;
    }
    await logAudit('Updated deal', 'crm_deals', id, payload as Record<string, unknown>);
    toast('Deal updated');
    await refreshAll();
    return true;
  };

  const saveTarget = async (payload: Partial<SalesTarget>): Promise<boolean> => {
    const { error: err } = await supabase.from('crm_targets').upsert(payload, {
      onConflict: 'employee_id,period_month',
    });
    if (err) {
      toast(err.message, 'error');
      return false;
    }
    await logAudit('Saved sales target', 'crm_targets', null, payload as Record<string, unknown>);
    toast('Target saved');
    await refreshAll();
    return true;
  };

  const submitDailyReport = async (payload: Partial<DailyReport>): Promise<boolean> => {
    if (!employee) return false;
    const { error: err } = await supabase.from('crm_daily_reports').upsert(
      {
        ...payload,
        employee_id: payload.employee_id || employee.id,
        report_date: payload.report_date || format(new Date(), 'yyyy-MM-dd'),
        status: 'Submitted',
      },
      { onConflict: 'employee_id,report_date' }
    );
    if (err) {
      toast(err.message, 'error');
      return false;
    }
    toast('Daily sales report submitted');
    await refreshAll();
    return true;
  };

  const reviewDailyReport = async (id: string, feedback: string): Promise<boolean> => {
    if (!employee) return false;
    const { error: err } = await supabase
      .from('crm_daily_reports')
      .update({
        status: 'Reviewed',
        reviewed_by: employee.id,
        manager_feedback: feedback,
      })
      .eq('id', id);
    if (err) {
      toast(err.message, 'error');
      return false;
    }
    toast('Report reviewed');
    await refreshAll();
    return true;
  };

  const createEmployee = async (payload: Partial<Employee>): Promise<boolean> => {
    const { error: err } = await supabase.from('crm_employees').insert(payload);
    if (err) {
      toast(err.message, 'error');
      return false;
    }
    await logAudit('Added employee', 'crm_employees', null, { email: payload.email, role: payload.role });
    toast('Employee added');
    await refreshAll();
    return true;
  };

  const updateEmployee = async (id: string, payload: Partial<Employee>): Promise<boolean> => {
    const { error: err } = await supabase.from('crm_employees').update(payload).eq('id', id);
    if (err) {
      toast(err.message, 'error');
      return false;
    }
    await logAudit('Updated employee', 'crm_employees', id, payload as Record<string, unknown>);
    toast('Employee updated');
    await refreshAll();
    return true;
  };

  const markNotificationRead = async (id: string) => {
    await supabase.from('crm_notifications').update({ is_read: true }).eq('id', id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
  };

  const markAllNotificationsRead = async () => {
    const unreadIds = notifications.filter((n) => !n.is_read).map((n) => n.id);
    if (unreadIds.length === 0) return;
    await supabase.from('crm_notifications').update({ is_read: true }).in('id', unreadIds);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    toast('All notifications marked read');
  };

  const createAnnouncement = async (
    title: string,
    message: string,
    employeeId: string | null = null
  ): Promise<boolean> => {
    const { error: err } = await supabase.from('crm_notifications').insert({
      employee_id: employeeId,
      title,
      message,
      type: 'announcement',
      link_path: '/',
    });
    if (err) {
      toast(err.message, 'error');
      return false;
    }
    toast('Announcement sent');
    await refreshAll();
    return true;
  };

  const saveSetting = async (key: string, value: Record<string, unknown>): Promise<boolean> => {
    const { error: err } = await supabase
      .from('crm_settings')
      .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' });
    if (err) {
      toast(err.message, 'error');
      return false;
    }
    toast('Settings saved');
    await refreshAll();
    return true;
  };

  return (
    <CRMDataContext.Provider
      value={{
        teams,
        employees,
        leads,
        activities,
        calls,
        meetings,
        followUps,
        deals,
        targets,
        dailyReports,
        notifications,
        auditLogs,
        settings,
        loading,
        error,
        toasts,
        toast,
        refreshAll,
        createLead,
        updateLead,
        deleteLead,
        moveLeadStage,
        bulkCreateLeads,
        addLeadActivity,
        logCall,
        createMeeting,
        updateMeeting,
        createFollowUp,
        updateFollowUp,
        createDeal,
        updateDeal,
        saveTarget,
        submitDailyReport,
        reviewDailyReport,
        createEmployee,
        updateEmployee,
        markNotificationRead,
        markAllNotificationsRead,
        createAnnouncement,
        saveSetting,
      }}
    >
      {children}
      {/* Toast Stack */}
      <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto px-4 py-2.5 rounded-full text-xs font-semibold shadow-lg border transition-all ${
              t.tone === 'error'
                ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                : t.tone === 'info'
                ? 'bg-[#FDF4E0] text-[#976B12] border-[#EFE0BE]'
                : 'bg-[#141414] text-white border-[#2B2925]'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </CRMDataContext.Provider>
  );
};

export function useCRM() {
  const ctx = useContext(CRMDataContext);
  if (!ctx) throw new Error('useCRM must be used inside CRMDataProvider');
  return ctx;
}
