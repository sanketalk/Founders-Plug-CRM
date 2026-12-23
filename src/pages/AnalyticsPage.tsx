import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { format, subDays, startOfDay, endOfDay, parseISO, isWithinInterval } from 'date-fns';
import { useCRM } from '../context/CRMDataContext';
import { PIPELINE_STAGES, LEAD_SOURCES } from '../types/crm';
import { formatINR, formatPercent } from '../lib/format';
import { exportToCSV, exportToExcel, exportToPDF } from '../lib/exports';

export const AnalyticsPage: React.FC = () => {
  const { leads, calls, deals, employees } = useCRM();
  const [selectedEmpId, setSelectedEmpId] = useState<string>('all');

  const scopedLeads = useMemo(
    () => (selectedEmpId === 'all' ? leads : leads.filter((l) => l.assigned_to === selectedEmpId)),
    [leads, selectedEmpId]
  );
  const scopedCalls = useMemo(
    () => (selectedEmpId === 'all' ? calls : calls.filter((c) => c.employee_id === selectedEmpId)),
    [calls, selectedEmpId]
  );
  const scopedDeals = useMemo(
    () => (selectedEmpId === 'all' ? deals : deals.filter((d) => d.employee_id === selectedEmpId)),
    [deals, selectedEmpId]
  );

  // Sales Funnel across pipeline stages
  const funnelData = useMemo(() => {
    const stages = PIPELINE_STAGES.filter((s) => s !== 'Lost' && s !== 'Follow-Up Later');
    return stages.map((stage) => ({
      stage,
      count: scopedLeads.filter((l) => l.status === stage).length,
      value: Math.round(
        scopedLeads
          .filter((l) => l.status === stage)
          .reduce((s, l) => s + Number(l.potential_value || 0), 0)
      ),
    }));
  }, [scopedLeads]);

  // 14-day calls vs leads vs won revenue
  const trendData = useMemo(() => {
    return Array.from({ length: 14 }).map((_, i) => {
      const day = subDays(new Date(), 13 - i);
      const s = startOfDay(day);
      const e = endOfDay(day);
      const dCalls = scopedCalls.filter((c) => {
        try {
          return isWithinInterval(parseISO(c.call_date), { start: s, end: e });
        } catch {
          return false;
        }
      }).length;
      const dLeads = scopedLeads.filter((l) => {
        try {
          return isWithinInterval(parseISO(l.date_added), { start: s, end: e });
        } catch {
          return false;
        }
      }).length;
      const dRev = scopedDeals
        .filter((d) => {
          if (d.status !== 'Won') return false;
          try {
            return isWithinInterval(parseISO(d.closing_date), { start: s, end: e });
          } catch {
            return false;
          }
        })
        .reduce((sum, d) => sum + Number(d.amount || 0), 0);
      return { date: format(day, 'dd MMM'), calls: dCalls, leads: dLeads, revenue: Math.round(dRev) };
    });
  }, [scopedCalls, scopedLeads, scopedDeals]);

  // Lead source quality table & chart
  const sourceData = useMemo(() => {
    return LEAD_SOURCES.map((src) => {
      const ls = scopedLeads.filter((l) => l.lead_source === src);
      const won = ls.filter((l) => l.status === 'Won').length;
      const rev = scopedDeals
        .filter((d) => d.status === 'Won' && d.lead_source === src)
        .reduce((s, d) => s + Number(d.amount || 0), 0);
      return {
        source: src,
        leads: ls.length,
        won,
        winRate: ls.length > 0 ? (won / ls.length) * 100 : 0,
        revenue: Math.round(rev),
      };
    }).filter((r) => r.leads > 0 || r.revenue > 0);
  }, [scopedLeads, scopedDeals]);

  // Employee comparison
  const empCompare = useMemo(() => {
    return employees
      .filter((e) => e.role !== 'admin')
      .map((emp) => ({
        name: emp.full_name.split(' ')[0],
        calls: calls.filter((c) => c.employee_id === emp.id).length,
        deals: deals.filter((d) => d.employee_id === emp.id && d.status === 'Won').length,
        revenue: Math.round(
          deals
            .filter((d) => d.employee_id === emp.id && d.status === 'Won')
            .reduce((s, d) => s + Number(d.amount || 0), 0)
        ),
      }));
  }, [employees, calls, deals]);

  const buildExportRows = () =>
    scopedLeads.map((l) => ({
      Business: l.business_name,
      Contact: l.contact_person,
      Phone: l.phone,
      Email: l.email || '',
      Stage: l.status,
      Value_INR: l.potential_value,
      Win_Prob_Pct: l.win_probability,
      Source: l.lead_source,
      Assigned: employees.find((e) => e.id === l.assigned_to)?.full_name || '',
      Date_Added: l.date_added,
    }));

  const handlePDF = () => {
    const wonRev = scopedDeals
      .filter((d) => d.status === 'Won')
      .reduce((s, d) => s + Number(d.amount || 0), 0);
    exportToPDF(
      `founders-plug-report-${format(new Date(), 'yyyy-MM-dd')}`,
      'Sales Analytics & Pipeline Report',
      `Generated ${format(new Date(), 'dd MMM yyyy')}`,
      ['Business', 'Contact', 'Stage', 'Value (INR)', 'Source', 'Assigned'],
      scopedLeads.map((l) => [
        l.business_name,
        l.contact_person,
        l.status,
        formatINR(l.potential_value),
        l.lead_source,
        employees.find((e) => e.id === l.assigned_to)?.full_name || '—',
      ]),
      [
        { label: 'Total Leads', value: String(scopedLeads.length) },
        { label: 'Total Calls', value: String(scopedCalls.length) },
        { label: 'Won Deals', value: String(scopedDeals.filter((d) => d.status === 'Won').length) },
        { label: 'Booked Revenue', value: formatINR(wonRev) },
      ]
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#141414]">Analytics &amp; Exports</h1>
          <p className="text-xs text-[#6E6A63]">Interactive funnel, conversion, revenue, and source performance reports.</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={selectedEmpId}
            onChange={(e) => setSelectedEmpId(e.target.value)}
            className="px-3.5 py-2 rounded-full bg-white border border-[#E6DFD2] text-xs font-bold"
          >
            <option value="all">All Employees</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>{e.full_name}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => exportToCSV('founders-plug-leads', buildExportRows())}
            className="px-3.5 py-2 rounded-full bg-white border border-[#E6DFD2] hover:bg-[#FAF8F4] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            type="button"
            onClick={() => exportToExcel('founders-plug-leads', 'Leads Report', buildExportRows())}
            className="px-3.5 py-2 rounded-full bg-white border border-[#E6DFD2] hover:bg-[#FAF8F4] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#15803D]" /> Excel
          </button>
          <button
            type="button"
            onClick={handlePDF}
            className="px-4 py-2 rounded-full bg-[#141414] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" /> PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Sales Funnel */}
        <div className="card-surface p-5">
          <h3 className="text-sm font-bold text-[#141414] mb-3">Sales Funnel (Leads by Stage)</h3>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE1" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="stage" width={115} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="count" name="Leads" fill="#141414" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Revenue Trend */}
        <div className="card-surface p-5">
          <h3 className="text-sm font-bold text-[#141414] mb-3">Revenue Trend (Last 14 Days)</h3>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE1" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(v: unknown) => [formatINR(Number(v)), 'Revenue']} />
                <Line type="monotone" dataKey="revenue" stroke="#B5821A" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Calls vs Leads */}
        <div className="card-surface p-5">
          <h3 className="text-sm font-bold text-[#141414] mb-3">Calls vs New Leads (14 Days)</h3>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE1" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="calls" name="Calls" fill="#141414" radius={[4, 4, 0, 0]} />
                <Bar dataKey="leads" name="Leads" fill="#D5A644" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Employee Performance Comparison */}
        <div className="card-surface p-5">
          <h3 className="text-sm font-bold text-[#141414] mb-3">Employee Revenue Comparison</h3>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={empCompare}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE1" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(v: unknown) => [formatINR(Number(v)), 'Revenue']} />
                <Bar dataKey="revenue" fill="#B5821A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Lead Source Quality Table */}
      <div className="card-surface overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EFEAE1]">
          <h3 className="text-sm font-bold text-[#141414]">Lead Source Quality &amp; Conversion</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF8F4] text-[#6E6A63] uppercase text-[10px]">
              <tr>
                <th className="px-5 py-3">Source Channel</th>
                <th className="px-5 py-3">Leads</th>
                <th className="px-5 py-3">Won Deals</th>
                <th className="px-5 py-3">Win Rate</th>
                <th className="px-5 py-3 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EDE4]">
              {sourceData.map((r) => (
                <tr key={r.source}>
                  <td className="px-5 py-3 font-bold text-[#141414]">{r.source}</td>
                  <td className="px-5 py-3 tabular-nums">{r.leads}</td>
                  <td className="px-5 py-3 tabular-nums">{r.won}</td>
                  <td className="px-5 py-3 font-semibold text-[#15803D] tabular-nums">{formatPercent(r.winRate, 1)}</td>
                  <td className="px-5 py-3 text-right font-extrabold tabular-nums">{formatINR(r.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
