export type UserRole = 'admin' | 'manager' | 'executive';

export type LeadStatus =
  | 'New Lead'
  | 'Contact Attempted'
  | 'Connected'
  | 'Interested'
  | 'Meeting Booked'
  | 'Demo Presented'
  | 'Proposal Sent'
  | 'Negotiation'
  | 'Won'
  | 'Lost'
  | 'Follow-Up Later';

export const PIPELINE_STAGES: LeadStatus[] = [
  'New Lead',
  'Contact Attempted',
  'Connected',
  'Interested',
  'Meeting Booked',
  'Demo Presented',
  'Proposal Sent',
  'Negotiation',
  'Won',
  'Lost',
  'Follow-Up Later',
];

export const STAGE_PROBABILITY: Record<LeadStatus, number> = {
  'New Lead': 15,
  'Contact Attempted': 20,
  'Connected': 30,
  'Interested': 42,
  'Meeting Booked': 52,
  'Demo Presented': 60,
  'Proposal Sent': 68,
  'Negotiation': 82,
  'Won': 100,
  'Lost': 0,
  'Follow-Up Later': 32,
};

export const LEAD_SOURCES = [
  'Outbound Call',
  'Instagram Ads',
  'Google Ads',
  'LinkedIn Outreach',
  'Referral',
  'Website Form',
  'WhatsApp Inbound',
  'Email Campaign',
];

export const SERVICES = [
  'Growth Retainer + Ads',
  'Brand & Funnel Suite',
  'Website + SEO Launch',
  'Lead Gen Campaign',
  'CRM & Sales Ops',
  'Shopify Redesign',
  'Full Digital Launch',
  'Performance Marketing',
  'Starter Audit',
];

export const CALL_DISPOSITIONS = [
  'Connected',
  'Unanswered',
  'Busy',
  'Callback Requested',
  'Interested',
  'Not Interested',
  'Wrong Number',
] as const;

export type CallDisposition = (typeof CALL_DISPOSITIONS)[number];

export interface Team {
  id: string;
  name: string;
  region: string | null;
  description: string | null;
  created_at: string;
}

export interface Employee {
  id: string;
  user_id: string | null;
  employee_code: string;
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  role: UserRole;
  team_id: string | null;
  title: string | null;
  joining_date: string;
  is_active: boolean;
  created_at: string;
}

export interface Lead {
  id: string;
  business_name: string;
  contact_person: string;
  phone: string;
  whatsapp: string | null;
  email: string | null;
  business_category: string | null;
  business_location: string | null;
  website_url: string | null;
  lead_source: string;
  assigned_to: string | null;
  team_id: string | null;
  status: LeadStatus;
  potential_value: number;
  win_probability: number;
  service_interested: string | null;
  notes: string | null;
  date_added: string;
  last_contact_date: string | null;
  next_follow_up_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeadActivity {
  id: string;
  lead_id: string | null;
  employee_id: string | null;
  activity_type: string;
  title: string;
  description: string | null;
  outcome: string | null;
  old_status: string | null;
  new_status: string | null;
  activity_at: string;
  created_at: string;
}

export interface CallRecord {
  id: string;
  lead_id: string | null;
  employee_id: string | null;
  call_date: string;
  duration_seconds: number;
  disposition: CallDisposition;
  notes: string | null;
  created_at: string;
}

export interface Meeting {
  id: string;
  lead_id: string | null;
  employee_id: string | null;
  title: string;
  meeting_type: 'Discovery' | 'Demo' | 'Proposal Review' | 'Negotiation' | 'Follow-Up';
  scheduled_at: string;
  status: 'Pending' | 'Booked' | 'Completed' | 'Cancelled' | 'Rescheduled';
  location_or_link: string | null;
  notes: string | null;
  created_at: string;
}

export interface FollowUp {
  id: string;
  lead_id: string | null;
  employee_id: string | null;
  follow_up_type: 'Callback' | 'Meeting Reminder' | 'Proposal Follow-Up' | 'Deal Closing' | 'Check-In';
  title: string;
  due_at: string;
  status: 'Pending' | 'Completed' | 'Rescheduled';
  priority: 'Low' | 'Normal' | 'High' | 'Urgent';
  notes: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface Deal {
  id: string;
  lead_id: string | null;
  employee_id: string | null;
  team_id: string | null;
  deal_name: string;
  customer_name: string;
  service_sold: string;
  lead_source: string | null;
  amount: number;
  amount_collected: number;
  status: 'Pending' | 'Won' | 'Lost';
  payment_status: 'Pending' | 'Partial' | 'Paid' | 'Refunded';
  closing_date: string;
  notes: string | null;
  created_at: string;
}

export interface SalesTarget {
  id: string;
  employee_id: string;
  team_id: string | null;
  period_type: 'daily' | 'weekly' | 'monthly';
  period_month: string;
  daily_call_target: number;
  daily_lead_target: number;
  weekly_meeting_target: number;
  monthly_call_target: number;
  monthly_meeting_target: number;
  monthly_deal_target: number;
  monthly_revenue_target: number;
}

export interface DailyReport {
  id: string;
  employee_id: string;
  report_date: string;
  calls_made: number;
  connected_calls: number;
  interested_prospects: number;
  new_leads: number;
  meetings_booked: number;
  meetings_completed: number;
  proposals_sent: number;
  deals_closed: number;
  revenue_generated: number;
  best_activity: string | null;
  summary_notes: string | null;
  status: 'Draft' | 'Submitted' | 'Reviewed';
  reviewed_by: string | null;
  manager_feedback: string | null;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  employee_id: string | null;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  link_path: string | null;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  actor_name: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

export type DatePreset =
  | 'today'
  | 'yesterday'
  | 'this_week'
  | 'last_week'
  | 'this_month'
  | 'last_month'
  | 'this_quarter'
  | 'custom';

export interface DateRange {
  preset: DatePreset;
  start: Date;
  end: Date;
  prevStart: Date;
  prevEnd: Date;
}

export type PageKey =
  | 'dashboard'
  | 'leads'
  | 'activities'
  | 'follow-ups'
  | 'deals'
  | 'team'
  | 'targets'
  | 'reports'
  | 'analytics'
  | 'settings';
