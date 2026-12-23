import React, { useMemo, useState } from 'react';
import { Plus, IndianRupee, Wallet, TrendingUp, AlertCircle, Edit3 } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { format } from 'date-fns';
import { useCRM } from '../context/CRMDataContext';
import { StatusBadge, Modal, FieldLabel, inputCls, selectCls } from '../components/ui';
import { formatINR, formatDateShort } from '../lib/format';
import { LEAD_SOURCES, SERVICES } from '../types/crm';
import type { Deal } from '../types/crm';

export const DealsPage: React.FC = () => {
  const { deals, employees, createDeal, updateDeal } = useCRM();
  const [statusFilter, setStatusFilter] = useState<'All' | 'Won' | 'Pending' | 'Lost'>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Deal | null>(null);

  const [form, setForm] = useState({
    deal_name: '',
    customer_name: '',
    service_sold: SERVICES[0],
    lead_source: LEAD_SOURCES[0],
    employee_id: '',
    amount: '',
    amount_collected: '',
    status: 'Pending' as Deal['status'],
    payment_status: 'Pending' as Deal['payment_status'],
    closing_date: format(new Date(), 'yyyy-MM-dd'),
    notes: '',
  });

  const stats = useMemo(() => {
    const won = deals.filter((d) => d.status === 'Won');
    const pending = deals.filter((d) => d.status === 'Pending');
    const lost = deals.filter((d) => d.status === 'Lost');
    const bookedRevenue = won.reduce((s, d) => s + Number(d.amount || 0), 0);
    const collectedRevenue = won.reduce((s, d) => s + Number(d.amount_collected || 0), 0);
    const expectedRevenue = pending.reduce((s, d) => s + Number(d.amount || 0), 0);
    const lostValue = lost.reduce((s, d) => s + Number(d.amount || 0), 0);
    const avgDeal = won.length > 0 ? bookedRevenue / won.length : 0;
    return { bookedRevenue, collectedRevenue, expectedRevenue, lostValue, avgDeal, wonCount: won.length };
  }, [deals]);

  const byService = useMemo(() => {
    const map: Record<string, number> = {};
    deals
      .filter((d) => d.status === 'Won')
      .forEach((d) => {
        map[d.service_sold] = (map[d.service_sold] || 0) + Number(d.amount || 0);
      });
    return Object.entries(map)
      .map(([name, revenue]) => ({ name: name.slice(0, 18), revenue: Math.round(revenue) }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);
  }, [deals]);

  const bySource = useMemo(() => {
    const map: Record<string, number> = {};
    deals
      .filter((d) => d.status === 'Won')
      .forEach((d) => {
        const key = d.lead_source || 'Direct';
        map[key] = (map[key] || 0) + Number(d.amount || 0);
      });
    return Object.entries(map)
      .map(([name, revenue]) => ({ name, revenue: Math.round(revenue) }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [deals]);

  const openNew = () => {
    setEditing(null);
    setForm({
      deal_name: '',
      customer_name: '',
      service_sold: SERVICES[0],
      lead_source: LEAD_SOURCES[0],
      employee_id: employees[0]?.id || '',
      amount: '',
      amount_collected: '0',
      status: 'Won',
      payment_status: 'Pending',
      closing_date: format(new Date(), 'yyyy-MM-dd'),
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (d: Deal) => {
    setEditing(d);
    setForm({
      deal_name: d.deal_name,
      customer_name: d.customer_name,
      service_sold: d.service_sold,
      lead_source: d.lead_source || LEAD_SOURCES[0],
      employee_id: d.employee_id || '',
      amount: String(d.amount),
      amount_collected: String(d.amount_collected),
      status: d.status,
      payment_status: d.payment_status,
      closing_date: d.closing_date,
      notes: d.notes || '',
    });
    setModalOpen(true);
  };

  const filtered = statusFilter === 'All' ? deals : deals.filter((d) => d.status === statusFilter);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#141414]">Revenue &amp; Deal Tracking</h1>
          <p className="text-xs text-[#6E6A63]">
            Clearly separates booked revenue, money actually collected, expected pipeline, and lost deals.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="px-4 py-2 rounded-full bg-[#141414] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer self-start"
        >
          <Plus className="w-3.5 h-3.5" /> Record Deal
        </button>
      </div>

      {/* Revenue KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div className="card-parchment p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#7A6A49]">
            <span>Booked Revenue (Won)</span>
            <IndianRupee className="w-4 h-4 text-[#B5821A]" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#141414] tabular-nums mt-2">
            {formatINR(stats.bookedRevenue)}
          </div>
          <div className="text-[11px] text-[#7A6A49] mt-1">
            {stats.wonCount} deals won · Avg {formatINR(stats.avgDeal)}
          </div>
        </div>
        <div className="card-surface p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#15803D]">
            <span>Money Collected</span>
            <Wallet className="w-4 h-4" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#141414] tabular-nums mt-2">
            {formatINR(stats.collectedRevenue)}
          </div>
          <div className="text-[11px] text-[#6E6A63] mt-1">
            Outstanding: {formatINR(Math.max(0, stats.bookedRevenue - stats.collectedRevenue))}
          </div>
        </div>
        <div className="card-surface p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#5C574F]">
            <span>Expected Revenue</span>
            <TrendingUp className="w-4 h-4 text-[#B5821A]" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#141414] tabular-nums mt-2">
            {formatINR(stats.expectedRevenue)}
          </div>
          <div className="text-[11px] text-[#6E6A63] mt-1">Open pending deals in pipeline</div>
        </div>
        <div className="card-surface p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#B91C1C]">
            <span>Lost Deal Value</span>
            <AlertCircle className="w-4 h-4" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#B91C1C] tabular-nums mt-2">
            {formatINR(stats.lostValue)}
          </div>
          <div className="text-[11px] text-[#6E6A63] mt-1">Review objections to improve win rate</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card-surface p-5">
          <h3 className="text-sm font-bold text-[#141414] mb-3">Revenue by Service</h3>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byService} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE1" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: unknown) => [formatINR(Number(v)), 'Revenue']} />
                <Bar dataKey="revenue" fill="#B5821A" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card-surface p-5">
          <h3 className="text-sm font-bold text-[#141414] mb-3">Revenue by Lead Source</h3>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bySource}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE1" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(v: unknown) => [formatINR(Number(v)), 'Revenue']} />
                <Bar dataKey="revenue" fill="#141414" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="inline-flex p-1 rounded-full bg-white border border-[#E6DFD2]">
        {(['All', 'Won', 'Pending', 'Lost'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
              statusFilter === s ? 'bg-[#141414] text-white' : 'text-[#6E6A63]'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Deals Table */}
      <div className="card-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF8F4] border-b border-[#EFEAE1] text-[#6E6A63] uppercase text-[10px]">
              <tr>
                <th className="px-4 py-3">Deal</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Executive</th>
                <th className="px-4 py-3">Deal Amount</th>
                <th className="px-4 py-3">Collected</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Closing</th>
                <th className="px-4 py-3 text-right">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EDE4]">
              {filtered.map((d) => {
                const emp = employees.find((e) => e.id === d.employee_id);
                return (
                  <tr key={d.id} className="hover:bg-[#FFFDF9]">
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-[#141414]">{d.deal_name}</div>
                      <div className="text-[11px] text-[#6E6A63]">{d.service_sold}</div>
                    </td>
                    <td className="px-4 py-3.5">{d.customer_name}</td>
                    <td className="px-4 py-3.5 text-[#5C574F]">{emp?.full_name || '—'}</td>
                    <td className="px-4 py-3.5 font-extrabold tabular-nums">{formatINR(d.amount)}</td>
                    <td className="px-4 py-3.5 font-bold text-[#15803D] tabular-nums">{formatINR(d.amount_collected)}</td>
                    <td className="px-4 py-3.5"><StatusBadge status={d.status} /></td>
                    <td className="px-4 py-3.5"><StatusBadge status={d.payment_status} /></td>
                    <td className="px-4 py-3.5 whitespace-nowrap">{formatDateShort(d.closing_date)}</td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(d)}
                        className="w-7 h-7 rounded-full bg-[#F4F1EA] hover:bg-[#EAE4D9] inline-flex items-center justify-center cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Deal Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Update Deal & Payment' : 'Record New Deal'} maxWidth="max-w-lg">
        <div className="space-y-3.5">
          <div>
            <FieldLabel required>Deal Name</FieldLabel>
            <input className={inputCls} value={form.deal_name} onChange={(e) => setForm({ ...form, deal_name: e.target.value })} placeholder="Acme — Growth Retainer" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel required>Customer Name</FieldLabel>
              <input className={inputCls} value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} />
            </div>
            <div>
              <FieldLabel>Executive</FieldLabel>
              <select className={selectCls} value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })}>
                {employees.map((e) => <option key={e.id} value={e.id}>{e.full_name}</option>)}
              </select>
            </div>
            <div>
              <FieldLabel>Service Sold</FieldLabel>
              <select className={selectCls} value={form.service_sold} onChange={(e) => setForm({ ...form, service_sold: e.target.value })}>
                {SERVICES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <FieldLabel>Lead Source</FieldLabel>
              <select className={selectCls} value={form.lead_source} onChange={(e) => setForm({ ...form, lead_source: e.target.value })}>
                {LEAD_SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <FieldLabel required>Deal Amount (₹)</FieldLabel>
              <input type="number" className={`${inputCls} tabular-nums`} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </div>
            <div>
              <FieldLabel>Amount Collected (₹)</FieldLabel>
              <input type="number" className={`${inputCls} tabular-nums`} value={form.amount_collected} onChange={(e) => setForm({ ...form, amount_collected: e.target.value })} />
            </div>
            <div>
              <FieldLabel>Deal Status</FieldLabel>
              <select className={selectCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Deal['status'] })}>
                {['Pending', 'Won', 'Lost'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <FieldLabel>Payment Status</FieldLabel>
              <select className={selectCls} value={form.payment_status} onChange={(e) => setForm({ ...form, payment_status: e.target.value as Deal['payment_status'] })}>
                {['Pending', 'Partial', 'Paid', 'Refunded'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div>
            <FieldLabel>Closing Date</FieldLabel>
            <input type="date" className={inputCls} value={form.closing_date} onChange={(e) => setForm({ ...form, closing_date: e.target.value })} />
          </div>
          <button
            type="button"
            onClick={async () => {
              if (!form.deal_name.trim() || !form.customer_name.trim()) return;
              const payload = {
                ...form,
                amount: Number(form.amount) || 0,
                amount_collected: Number(form.amount_collected) || 0,
              };
              const ok = editing ? await updateDeal(editing.id, payload) : await createDeal(payload);
              if (ok) setModalOpen(false);
            }}
            className="w-full py-2.5 rounded-full bg-[#141414] text-white text-xs font-bold cursor-pointer"
          >
            {editing ? 'Update Deal' : 'Save Deal'}
          </button>
        </div>
      </Modal>
    </div>
  );
};
