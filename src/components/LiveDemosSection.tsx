import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BedDouble,
  Briefcase,
  Building2,
  ExternalLink,
  FlaskConical,
  Package,
  Pill,
  Plus,
  Printer,
  Receipt,
  RefreshCw,
  Trash2,
  Users,
} from 'lucide-react';
import type { SoftwareDemoItem } from '../types/fixbyte.ts';
import { formatINR } from '../utils/pricing.ts';
import { buildGeneralWhatsAppUrl } from '../utils/whatsapp.ts';

interface LiveDemosSectionProps {
  demos: SoftwareDemoItem[];
  initialDemoId?: string | null;
  onRequestCustomBuild: (serviceName: string) => void;
}

type CrmStage = 'New Lead' | 'Contacted' | 'Proposal Sent' | 'Won';

interface DemoLead {
  id: string;
  business: string;
  contact: string;
  source: string;
  value: number;
  stage: CrmStage;
}

interface BillingItem {
  id: string;
  name: string;
  qty: number;
  rate: number;
  gstPercent: number;
}

interface InventorySku {
  id: string;
  sku: string;
  name: string;
  stock: number;
  minStock: number;
  unitPrice: number;
}

interface PharmaBatch {
  id: string;
  medicine: string;
  batchNo: string;
  expiry: string;
  expiringSoon: boolean;
  ptr: number;
  mrp: number;
  gstPercent: number;
  available: number;
}

interface HotelRoom {
  roomNo: string;
  type: 'Deluxe' | 'Executive' | 'Suite';
  tariff: number;
  status: 'Available' | 'Occupied' | 'Cleaning';
  guestName: string;
  nights: number;
}

interface CashEntry {
  id: string;
  type: 'income' | 'expense';
  title: string;
  amount: number;
  time: string;
}

interface StaffMember {
  id: string;
  name: string;
  role: string;
  status: 'Present' | 'Half Day' | 'Absent';
}

const INITIAL_LEADS: DemoLead[] = [
  { id: 'l1', business: 'Marwar Pharma Traders', contact: 'Suresh Bohra', source: 'Google Search', value: 18000, stage: 'Proposal Sent' },
  { id: 'l2', business: 'Royal Desert Residency', contact: 'Karan Rathore', source: 'WhatsApp', value: 24000, stage: 'Contacted' },
  { id: 'l3', business: 'Bikaner Agro Mart', contact: 'Anil Modi', source: 'Justdial', value: 9500, stage: 'New Lead' },
  { id: 'l4', business: 'Shreeji Dental Clinic', contact: 'Dr. Kavita Joshi', source: 'Friends / Referral', value: 12000, stage: 'Won' },
];

const INITIAL_BILL_ITEMS: BillingItem[] = [
  { id: 'b1', name: 'POS Thermal Paper Roll (Pack of 10)', qty: 2, rate: 450, gstPercent: 18 },
  { id: 'b2', name: 'Barcode Label Ribbon 110mm', qty: 3, rate: 280, gstPercent: 12 },
];

const INITIAL_INVENTORY: InventorySku[] = [
  { id: 'i1', sku: 'SKU-101', name: 'USB Barcode Scanner 2D', stock: 14, minStock: 5, unitPrice: 1850 },
  { id: 'i2', sku: 'SKU-102', name: '80mm Thermal Receipt Printer', stock: 3, minStock: 5, unitPrice: 4200 },
  { id: 'i3', sku: 'SKU-103', name: 'Cash Drawer Metal 5-Bill', stock: 9, minStock: 4, unitPrice: 2600 },
  { id: 'i4', sku: 'SKU-104', name: 'Wireless Billing Mouse', stock: 2, minStock: 6, unitPrice: 540 },
];

const INITIAL_PHARMA: PharmaBatch[] = [
  { id: 'p1', medicine: 'Paracetamol 650mg Strip (15 Tabs)', batchNo: 'PCM-26A', expiry: '08/2027', expiringSoon: false, ptr: 24, mrp: 34, gstPercent: 12, available: 180 },
  { id: 'p2', medicine: 'Amoxycillin 500mg Caps (10 Caps)', batchNo: 'AMX-91B', expiry: '02/2027', expiringSoon: true, ptr: 62, mrp: 88, gstPercent: 12, available: 64 },
  { id: 'p3', medicine: 'Pantoprazole 40mg Gastro (15 Tabs)', batchNo: 'PNT-44C', expiry: '11/2027', expiringSoon: false, ptr: 48, mrp: 72, gstPercent: 12, available: 120 },
  { id: 'p4', medicine: 'ORS Electrolyte Sachet (Box of 20)', batchNo: 'ORS-19D', expiry: '01/2027', expiringSoon: true, ptr: 195, mrp: 260, gstPercent: 5, available: 42 },
];

const INITIAL_ROOMS: HotelRoom[] = [
  { roomNo: '101', type: 'Deluxe', tariff: 1800, status: 'Occupied', guestName: 'A. Sharma', nights: 2 },
  { roomNo: '102', type: 'Deluxe', tariff: 1800, status: 'Available', guestName: '', nights: 1 },
  { roomNo: '103', type: 'Executive', tariff: 2600, status: 'Cleaning', guestName: '', nights: 1 },
  { roomNo: '104', type: 'Executive', tariff: 2600, status: 'Available', guestName: '', nights: 1 },
  { roomNo: '201', type: 'Suite', tariff: 4200, status: 'Occupied', guestName: 'M. Singhania', nights: 3 },
  { roomNo: '202', type: 'Suite', tariff: 4200, status: 'Available', guestName: '', nights: 1 },
];

const INITIAL_CASHBOOK: CashEntry[] = [
  { id: 'c1', type: 'income', title: 'Counter Cash Sales (Morning Batch)', amount: 14800, time: '10:45 AM' },
  { id: 'c2', type: 'expense', title: 'Local Courier & Dispatch', amount: 650, time: '11:30 AM' },
  { id: 'c3', type: 'income', title: 'UPI Settlement — Party Invoice #408', amount: 8200, time: '01:15 PM' },
];

const INITIAL_STAFF: StaffMember[] = [
  { id: 's1', name: 'Deepak Verma', role: 'Billing Operator', status: 'Present' },
  { id: 's2', name: 'Sunita Rathore', role: 'Accounts Executive', status: 'Present' },
  { id: 's3', name: 'Manoj Kumawat', role: 'Dispatch Coordinator', status: 'Half Day' },
  { id: 's4', name: 'Ritu Sharma', role: 'Customer Support', status: 'Absent' },
];

function getDemoIcon(type: SoftwareDemoItem['builtInType']) {
  switch (type) {
    case 'crm':
      return Users;
    case 'billing':
      return Receipt;
    case 'inventory':
      return Package;
    case 'medical':
      return Pill;
    case 'hotel':
      return BedDouble;
    case 'business':
      return Briefcase;
    default:
      return Building2;
  }
}

export function LiveDemosSection({
  demos,
  initialDemoId,
  onRequestCustomBuild,
}: LiveDemosSectionProps) {
  const activeDemos = useMemo(() => demos.filter((d) => d.active), [demos]);
  const [selectedId, setSelectedId] = useState<string>(
    initialDemoId && activeDemos.some((d) => d.id === initialDemoId)
      ? initialDemoId
      : activeDemos[0]?.id ?? 'demo-crm',
  );

  useEffect(() => {
    if (initialDemoId && activeDemos.some((d) => d.id === initialDemoId)) {
      setSelectedId(initialDemoId);
    } else if (!activeDemos.some((d) => d.id === selectedId) && activeDemos[0]) {
      setSelectedId(activeDemos[0].id);
    }
  }, [initialDemoId, activeDemos, selectedId]);

  const activeDemo = activeDemos.find((d) => d.id === selectedId) ?? activeDemos[0] ?? null;

  // --- 1. CRM Demo State ---
  const [leads, setLeads] = useState<DemoLead[]>(INITIAL_LEADS);
  const [crmSearch, setCrmSearch] = useState('');
  const [crmStageFilter, setCrmStageFilter] = useState<'All' | CrmStage>('All');
  const [newLeadBiz, setNewLeadBiz] = useState('');
  const [newLeadContact, setNewLeadContact] = useState('');
  const [newLeadValue, setNewLeadValue] = useState('15000');

  // --- 2. Billing Demo State ---
  const [billParty, setBillParty] = useState('Mahaveer General Store');
  const [billItems, setBillItems] = useState<BillingItem[]>(INITIAL_BILL_ITEMS);
  const [billNewName, setBillNewName] = useState('');
  const [billNewQty, setBillNewQty] = useState('1');
  const [billNewRate, setBillNewRate] = useState('500');
  const [billNewGst, setBillNewGst] = useState('18');

  // --- 3. Inventory Demo State ---
  const [inventory, setInventory] = useState<InventorySku[]>(INITIAL_INVENTORY);
  const [invName, setInvName] = useState('');
  const [invStock, setInvStock] = useState('10');
  const [invPrice, setInvPrice] = useState('950');

  // --- 4. Medical Distributor Demo State ---
  const [pharmaCart, setPharmaCart] = useState<Record<string, number>>({ p1: 10, p3: 5 });
  const [chemistName, setChemistName] = useState('Apex Medical Hall, Bikaner');

  // --- 5. Hotel Management Demo State ---
  const [rooms, setRooms] = useState<HotelRoom[]>(INITIAL_ROOMS);
  const [checkInRoom, setCheckInRoom] = useState('102');
  const [checkInGuest, setCheckInGuest] = useState('');
  const [checkInNights, setCheckInNights] = useState('2');

  // --- 6. Business Management Demo State ---
  const [cashbook, setCashbook] = useState<CashEntry[]>(INITIAL_CASHBOOK);
  const [staff, setStaff] = useState<StaffMember[]>(INITIAL_STAFF);
  const [cashTitle, setCashTitle] = useState('');
  const [cashAmount, setCashAmount] = useState('');
  const [cashType, setCashType] = useState<'income' | 'expense'>('income');

  // Billing calculations
  const billSummary = useMemo(() => {
    let taxable = 0;
    let totalGst = 0;
    for (const item of billItems) {
      const lineSub = item.qty * item.rate;
      taxable += lineSub;
      totalGst += (lineSub * item.gstPercent) / 100;
    }
    return {
      taxable,
      cgst: Math.round(totalGst / 2),
      sgst: Math.round(totalGst / 2),
      grandTotal: Math.round(taxable + totalGst),
    };
  }, [billItems]);

  // Pharma cart calculations
  const pharmaSummary = useMemo(() => {
    let subtotal = 0;
    let gst = 0;
    let lines = 0;
    for (const med of INITIAL_PHARMA) {
      const qty = pharmaCart[med.id] || 0;
      if (qty > 0) {
        lines += 1;
        const amt = qty * med.ptr;
        subtotal += amt;
        gst += (amt * med.gstPercent) / 100;
      }
    }
    return { lines, subtotal, gst: Math.round(gst), netTotal: Math.round(subtotal + gst) };
  }, [pharmaCart]);

  const filteredLeads = leads.filter((l) => {
    if (crmStageFilter !== 'All' && l.stage !== crmStageFilter) return false;
    const q = crmSearch.trim().toLowerCase();
    if (!q) return true;
    return l.business.toLowerCase().includes(q) || l.contact.toLowerCase().includes(q);
  });

  const handleResetDemoData = () => {
    setLeads(INITIAL_LEADS);
    setBillItems(INITIAL_BILL_ITEMS);
    setInventory(INITIAL_INVENTORY);
    setPharmaCart({ p1: 10, p3: 5 });
    setRooms(INITIAL_ROOMS);
    setCashbook(INITIAL_CASHBOOK);
    setStaff(INITIAL_STAFF);
  };

  if (activeDemos.length === 0 || !activeDemo) {
    return (
      <section className="py-12">
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <FlaskConical className="w-9 h-9 text-blue-700 mx-auto" aria-hidden="true" />
          <h1 className="text-2xl font-bold text-slate-900">TRY OUR SOFTWARE – LIVE DEMO</h1>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Live demonstrations are currently being updated by our engineering team. Reach us on
            WhatsApp for a guided walkthrough.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section data-testid="live-demos-section" className="py-8 pb-16 space-y-8">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-mono font-semibold text-blue-700">
            FIXBYTE INDIA · INTERACTIVE SANDBOX · ZERO REGISTRATION REQUIRED
          </p>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
            TRY OUR SOFTWARE – LIVE DEMO
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Test our business software modules directly in your browser using sample data. Every
            screen below can be customised to your company workflow, branding, and GST rules.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleResetDemoData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:border-blue-400 hover:text-blue-700 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Sample Data</span>
          </button>
          <a
            href={buildGeneralWhatsAppUrl(
              `Hello FIXBYTE INDIA, I tested the ${activeDemo.title} live demo and want a custom version for my business.`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 whitespace-nowrap"
          >
            <span>Request Custom Software</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Software Selector Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {activeDemos.map((demo) => {
          const Icon = getDemoIcon(demo.builtInType);
          const isSelected = demo.id === activeDemo.id;
          return (
            <button
              key={demo.id}
              type="button"
              data-testid={`demo-tab-${demo.builtInType}`}
              onClick={() => setSelectedId(demo.id)}
              className={`text-left p-4 rounded-2xl border transition-colors cursor-pointer flex flex-col justify-between gap-2.5 ${
                isSelected
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'bg-white text-slate-900 border-slate-200 hover:border-blue-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isSelected ? 'bg-white/15 text-white' : 'bg-blue-50 text-blue-700'
                    }`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate">{demo.title}</p>
                    <p className={`text-[11px] ${isSelected ? 'text-blue-100' : 'text-slate-500'}`}>
                      {demo.category} · {demo.badge}
                    </p>
                  </div>
                </div>
              </div>
              <p className={`text-xs line-clamp-2 ${isSelected ? 'text-blue-50' : 'text-slate-600'}`}>
                {demo.summary}
              </p>
            </button>
          );
        })}
      </div>

      {/* Active Interactive Sandbox Workspace */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {/* Sandbox Top Bar */}
        <div className="px-5 sm:px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono">
              <span className="font-bold text-blue-700">{activeDemo.badge}</span>
              <span className="text-slate-300">·</span>
              <span className="text-slate-600">{activeDemo.category}</span>
              <span className="text-slate-300">·</span>
              <span className="text-amber-700 font-semibold">Sample Data Only (In-Browser)</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">{activeDemo.title}</h2>
          </div>

          <button
            type="button"
            onClick={() => onRequestCustomBuild(activeDemo.title)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap self-start sm:self-auto cursor-pointer"
          >
            <span>Order Custom Version</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-6">
          {/* 1. CRM SOFTWARE DEMO */}
          {activeDemo.builtInType === 'crm' && (
            <div className="space-y-6" data-testid="demo-workspace-crm">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">Total Leads</p>
                  <p className="text-2xl font-extrabold font-mono text-slate-900 tabular-nums mt-0.5">
                    {leads.length}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">Active Pipeline</p>
                  <p className="text-2xl font-extrabold font-mono text-blue-700 tabular-nums mt-0.5">
                    {formatINR(
                      leads.filter((l) => l.stage !== 'Won').reduce((s, l) => s + l.value, 0),
                    )}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">Closed Won</p>
                  <p className="text-2xl font-extrabold font-mono text-emerald-700 tabular-nums mt-0.5">
                    {formatINR(
                      leads.filter((l) => l.stage === 'Won').reduce((s, l) => s + l.value, 0),
                    )}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">Win Rate</p>
                  <p className="text-2xl font-extrabold font-mono text-slate-900 tabular-nums mt-0.5">
                    {leads.length > 0
                      ? `${Math.round((leads.filter((l) => l.stage === 'Won').length / leads.length) * 100)}%`
                      : '0%'}
                  </p>
                </div>
              </div>

              {/* Add Lead Inline Bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newLeadBiz.trim() || !newLeadContact.trim()) return;
                  setLeads((prev) => [
                    {
                      id: `lead_${Date.now().toString(36)}`,
                      business: newLeadBiz.trim(),
                      contact: newLeadContact.trim(),
                      source: 'Live Demo',
                      value: Math.max(500, Math.round(Number(newLeadValue) || 10000)),
                      stage: 'New Lead',
                    },
                    ...prev,
                  ]);
                  setNewLeadBiz('');
                  setNewLeadContact('');
                }}
                className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-blue-50/50 border border-blue-200/80"
              >
                <input
                  type="text"
                  value={newLeadBiz}
                  onChange={(e) => setNewLeadBiz(e.target.value)}
                  placeholder="Business / Client Name"
                  className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                />
                <input
                  type="text"
                  value={newLeadContact}
                  onChange={(e) => setNewLeadContact(e.target.value)}
                  placeholder="Contact Person"
                  className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                />
                <input
                  type="number"
                  min={500}
                  step={500}
                  value={newLeadValue}
                  onChange={(e) => setNewLeadValue(e.target.value)}
                  placeholder="Deal Value (₹)"
                  className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-xs font-mono text-slate-900"
                />
                <button
                  type="submit"
                  data-testid="crm-add-lead-btn"
                  className="h-10 px-4 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add Lead</span>
                </button>
              </form>

              {/* Filter Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['All', 'New Lead', 'Contacted', 'Proposal Sent', 'Won'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setCrmStageFilter(st)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        crmStageFilter === st
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                <input
                  type="search"
                  value={crmSearch}
                  onChange={(e) => setCrmSearch(e.target.value)}
                  placeholder="Search client or contact..."
                  className="h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900 w-full sm:w-56"
                />
              </div>

              {/* Leads Table */}
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <th className="py-3 px-4">Business</th>
                      <th className="py-3 px-4">Contact</th>
                      <th className="py-3 px-4">Source</th>
                      <th className="py-3 px-4 text-right">Deal Value</th>
                      <th className="py-3 px-4">Pipeline Stage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredLeads.map((lead) => (
                      <tr key={lead.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-bold text-slate-900">{lead.business}</td>
                        <td className="py-3 px-4 text-slate-700">{lead.contact}</td>
                        <td className="py-3 px-4 text-slate-500">{lead.source}</td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 tabular-nums">
                          {formatINR(lead.value)}
                        </td>
                        <td className="py-3 px-4">
                          <select
                            aria-label={`Stage for ${lead.business}`}
                            value={lead.stage}
                            onChange={(e) =>
                              setLeads((prev) =>
                                prev.map((l) =>
                                  l.id === lead.id ? { ...l, stage: e.target.value as CrmStage } : l,
                                ),
                              )
                            }
                            className="h-8 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                          >
                            <option value="New Lead">New Lead</option>
                            <option value="Contacted">Contacted</option>
                            <option value="Proposal Sent">Proposal Sent</option>
                            <option value="Won">Won</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 2. BILLING SOFTWARE DEMO */}
          {activeDemo.builtInType === 'billing' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" data-testid="demo-workspace-billing">
              <div className="lg:col-span-7 space-y-4">
                <label className="block space-y-1 text-xs">
                  <span className="font-semibold text-slate-700">Customer / Party Name</span>
                  <input
                    type="text"
                    value={billParty}
                    onChange={(e) => setBillParty(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900"
                  />
                </label>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!billNewName.trim()) return;
                    setBillItems((prev) => [
                      ...prev,
                      {
                        id: `bi_${Date.now().toString(36)}`,
                        name: billNewName.trim(),
                        qty: Math.max(1, Math.round(Number(billNewQty) || 1)),
                        rate: Math.max(1, Math.round(Number(billNewRate) || 100)),
                        gstPercent: Number(billNewGst) || 0,
                      },
                    ]);
                    setBillNewName('');
                  }}
                  className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200"
                >
                  <input
                    type="text"
                    value={billNewName}
                    onChange={(e) => setBillNewName(e.target.value)}
                    placeholder="Item / Product Name"
                    className="col-span-2 sm:col-span-5 h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                  />
                  <input
                    type="number"
                    min={1}
                    value={billNewQty}
                    onChange={(e) => setBillNewQty(e.target.value)}
                    placeholder="Qty"
                    className="sm:col-span-2 h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-mono text-slate-900"
                  />
                  <input
                    type="number"
                    min={1}
                    value={billNewRate}
                    onChange={(e) => setBillNewRate(e.target.value)}
                    placeholder="Rate ₹"
                    className="sm:col-span-2 h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-mono text-slate-900"
                  />
                  <select
                    aria-label="GST rate"
                    value={billNewGst}
                    onChange={(e) => setBillNewGst(e.target.value)}
                    className="sm:col-span-2 h-9 px-2 rounded-lg border border-slate-300 bg-white text-xs font-mono text-slate-900"
                  >
                    <option value="0">0%</option>
                    <option value="5">5%</option>
                    <option value="12">12%</option>
                    <option value="18">18%</option>
                  </select>
                  <button
                    type="submit"
                    data-testid="billing-add-item-btn"
                    className="col-span-2 sm:col-span-1 h-9 rounded-lg bg-blue-700 text-white flex items-center justify-center hover:bg-blue-800 cursor-pointer"
                    aria-label="Add invoice item"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </form>

                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                        <th className="py-2.5 px-3">Item</th>
                        <th className="py-2.5 px-3 text-right">Qty</th>
                        <th className="py-2.5 px-3 text-right">Rate</th>
                        <th className="py-2.5 px-3 text-right">GST</th>
                        <th className="py-2.5 px-3 text-right">Line Total</th>
                        <th className="py-2.5 px-3"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {billItems.map((it) => {
                        const line = Math.round(it.qty * it.rate * (1 + it.gstPercent / 100));
                        return (
                          <tr key={it.id}>
                            <td className="py-2.5 px-3 font-medium text-slate-900">{it.name}</td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums">{it.qty}</td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                              {formatINR(it.rate)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono">{it.gstPercent}%</td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums">
                              {formatINR(line)}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  setBillItems((prev) => prev.filter((x) => x.id !== it.id))
                                }
                                aria-label={`Remove ${it.name}`}
                                className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Live GST Invoice Preview */}
              <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-2xl p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <div>
                      <p className="text-xs font-mono font-bold text-blue-700">TAX INVOICE · DEMO</p>
                      <p className="text-sm font-bold text-slate-900">{billParty || 'Walk-in Customer'}</p>
                    </div>
                    <span className="text-xs font-mono text-slate-500">INV-2026-041</span>
                  </div>

                  <dl className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <dt className="text-slate-600">Taxable Subtotal</dt>
                      <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                        {formatINR(billSummary.taxable)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-600">CGST</dt>
                      <dd className="font-mono text-slate-800 tabular-nums">
                        {formatINR(billSummary.cgst)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-600">SGST</dt>
                      <dd className="font-mono text-slate-800 tabular-nums">
                        {formatINR(billSummary.sgst)}
                      </dd>
                    </div>
                    <div className="flex justify-between pt-3 border-t border-slate-200 text-base">
                      <dt className="font-bold text-slate-900">Grand Total</dt>
                      <dd
                        data-testid="billing-grand-total"
                        className="font-mono font-extrabold text-blue-700 tabular-nums"
                      >
                        {formatINR(billSummary.grandTotal)}
                      </dd>
                    </div>
                  </dl>
                </div>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" aria-hidden="true" />
                  <span>Print Sample GST Bill</span>
                </button>
              </div>
            </div>
          )}

          {/* 3. INVENTORY MANAGEMENT DEMO */}
          {activeDemo.builtInType === 'inventory' && (
            <div className="space-y-5" data-testid="demo-workspace-inventory">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">Total SKUs</p>
                  <p className="text-2xl font-extrabold font-mono text-slate-900 tabular-nums">
                    {inventory.length}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">Total Units</p>
                  <p className="text-2xl font-extrabold font-mono text-blue-700 tabular-nums">
                    {inventory.reduce((s, i) => s + i.stock, 0)}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">Low Stock Alerts</p>
                  <p className="text-2xl font-extrabold font-mono text-rose-700 tabular-nums">
                    {inventory.filter((i) => i.stock <= i.minStock).length}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">Stock Valuation</p>
                  <p className="text-2xl font-extrabold font-mono text-emerald-700 tabular-nums">
                    {formatINR(inventory.reduce((s, i) => s + i.stock * i.unitPrice, 0))}
                  </p>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!invName.trim()) return;
                  setInventory((prev) => [
                    {
                      id: `inv_${Date.now().toString(36)}`,
                      sku: `SKU-${105 + prev.length}`,
                      name: invName.trim(),
                      stock: Math.max(0, Math.round(Number(invStock) || 0)),
                      minStock: 5,
                      unitPrice: Math.max(50, Math.round(Number(invPrice) || 500)),
                    },
                    ...prev,
                  ]);
                  setInvName('');
                }}
                className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200"
              >
                <input
                  type="text"
                  value={invName}
                  onChange={(e) => setInvName(e.target.value)}
                  placeholder="New Product Name"
                  className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                />
                <input
                  type="number"
                  min={0}
                  value={invStock}
                  onChange={(e) => setInvStock(e.target.value)}
                  placeholder="Opening Stock"
                  className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs font-mono text-slate-900"
                />
                <input
                  type="number"
                  min={50}
                  value={invPrice}
                  onChange={(e) => setInvPrice(e.target.value)}
                  placeholder="Unit Price ₹"
                  className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs font-mono text-slate-900"
                />
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 cursor-pointer"
                >
                  Add Product SKU
                </button>
              </form>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <th className="py-3 px-4">SKU</th>
                      <th className="py-3 px-4">Product</th>
                      <th className="py-3 px-4 text-right">Unit Price</th>
                      <th className="py-3 px-4 text-right">Stock</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Quick Adjust</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {inventory.map((item) => {
                      const low = item.stock <= item.minStock;
                      return (
                        <tr key={item.id}>
                          <td className="py-3 px-4 font-mono text-slate-500">{item.sku}</td>
                          <td className="py-3 px-4 font-bold text-slate-900">{item.name}</td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            {formatINR(item.unitPrice)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold tabular-nums">
                            {item.stock}
                          </td>
                          <td className="py-3 px-4">
                            {low ? (
                              <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
                                <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                                Low (Min {item.minStock})
                              </span>
                            ) : (
                              <span className="font-semibold text-emerald-700">In Stock</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setInventory((prev) =>
                                  prev.map((x) =>
                                    x.id === item.id ? { ...x, stock: x.stock + 5 } : x,
                                  ),
                                )
                              }
                              className="px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold hover:bg-emerald-100 cursor-pointer"
                            >
                              +5 In
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setInventory((prev) =>
                                  prev.map((x) =>
                                    x.id === item.id
                                      ? { ...x, stock: Math.max(0, x.stock - 1) }
                                      : x,
                                  ),
                                )
                              }
                              className="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-slate-700 font-semibold hover:bg-slate-200 cursor-pointer"
                            >
                              -1 Out
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 4. MEDICAL DISTRIBUTOR MANAGEMENT DEMO */}
          {activeDemo.builtInType === 'medical' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" data-testid="demo-workspace-medical">
              <div className="lg:col-span-8 space-y-4">
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                        <th className="py-3 px-4">Medicine &amp; Batch</th>
                        <th className="py-3 px-4">Expiry</th>
                        <th className="py-3 px-4 text-right">PTR / MRP</th>
                        <th className="py-3 px-4 text-right">Order Qty</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {INITIAL_PHARMA.map((med) => {
                        const qty = pharmaCart[med.id] || 0;
                        return (
                          <tr key={med.id}>
                            <td className="py-3 px-4">
                              <p className="font-bold text-slate-900">{med.medicine}</p>
                              <p className="text-[11px] font-mono text-slate-500">
                                Batch {med.batchNo} · Stock {med.available}
                              </p>
                            </td>
                            <td className="py-3 px-4 font-mono">
                              <span
                                className={
                                  med.expiringSoon
                                    ? 'font-bold text-amber-700'
                                    : 'text-slate-700'
                                }
                              >
                                {med.expiry}
                                {med.expiringSoon ? ' (Near Exp)' : ''}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums">
                              <p className="font-bold text-blue-700">{formatINR(med.ptr)}</p>
                              <p className="text-[11px] text-slate-400">MRP {formatINR(med.mrp)}</p>
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPharmaCart((prev) => ({
                                      ...prev,
                                      [med.id]: Math.max(0, (prev[med.id] || 0) - 5),
                                    }))
                                  }
                                  className="w-7 h-7 rounded-md border border-slate-300 font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                                >
                                  -
                                </button>
                                <span className="w-8 text-center font-mono font-bold tabular-nums">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPharmaCart((prev) => ({
                                      ...prev,
                                      [med.id]: (prev[med.id] || 0) + 5,
                                    }))
                                  }
                                  className="w-7 h-7 rounded-md bg-blue-700 text-white font-bold hover:bg-blue-800 cursor-pointer"
                                >
                                  +
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="lg:col-span-4 bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
                <div>
                  <p className="text-xs font-mono font-bold text-blue-700">WHOLESALE DISPATCH CART</p>
                  <input
                    type="text"
                    value={chemistName}
                    onChange={(e) => setChemistName(e.target.value)}
                    aria-label="Chemist store name"
                    className="mt-2 w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900"
                  />
                </div>
                <dl className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Selected Lines</dt>
                    <dd className="font-mono font-semibold text-slate-900">{pharmaSummary.lines}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600">PTR Subtotal</dt>
                    <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                      {formatINR(pharmaSummary.subtotal)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Pharma GST</dt>
                    <dd className="font-mono text-slate-800 tabular-nums">
                      {formatINR(pharmaSummary.gst)}
                    </dd>
                  </div>
                  <div className="flex justify-between pt-3 border-t border-slate-200 text-base">
                    <dt className="font-bold text-slate-900">Net Payable</dt>
                    <dd className="font-mono font-extrabold text-blue-700 tabular-nums">
                      {formatINR(pharmaSummary.netTotal)}
                    </dd>
                  </div>
                </dl>
                <p className="text-[11px] text-slate-500">
                  Built on our CMADD2 medical distribution domain architecture.
                </p>
              </div>
            </div>
          )}

          {/* 5. HOTEL MANAGEMENT DEMO */}
          {activeDemo.builtInType === 'hotel' && (
            <div className="space-y-5" data-testid="demo-workspace-hotel">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!checkInGuest.trim()) return;
                  setRooms((prev) =>
                    prev.map((r) =>
                      r.roomNo === checkInRoom
                        ? {
                            ...r,
                            status: 'Occupied',
                            guestName: checkInGuest.trim(),
                            nights: Math.max(1, Math.round(Number(checkInNights) || 1)),
                          }
                        : r,
                    ),
                  );
                  setCheckInGuest('');
                }}
                className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-blue-50/50 border border-blue-200/80"
              >
                <select
                  aria-label="Room to check in"
                  value={checkInRoom}
                  onChange={(e) => setCheckInRoom(e.target.value)}
                  className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900"
                >
                  {rooms.map((r) => (
                    <option key={r.roomNo} value={r.roomNo}>
                      Room {r.roomNo} ({r.type} · {r.status})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={checkInGuest}
                  onChange={(e) => setCheckInGuest(e.target.value)}
                  placeholder="Guest Full Name"
                  className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                />
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={checkInNights}
                  onChange={(e) => setCheckInNights(e.target.value)}
                  placeholder="Nights"
                  className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs font-mono text-slate-900"
                />
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 cursor-pointer"
                >
                  Quick Check-In
                </button>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {rooms.map((room) => (
                  <div
                    key={room.roomNo}
                    className="p-4 rounded-xl border border-slate-200 bg-white space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          Room {room.roomNo} · {room.type}
                        </p>
                        <p className="text-xs font-mono text-slate-500 tabular-nums">
                          {formatINR(room.tariff)} / night
                        </p>
                      </div>
                      <span
                        className={`text-xs font-bold ${
                          room.status === 'Available'
                            ? 'text-emerald-700'
                            : room.status === 'Occupied'
                              ? 'text-blue-700'
                              : 'text-amber-700'
                        }`}
                      >
                        {room.status}
                      </span>
                    </div>

                    {room.status === 'Occupied' ? (
                      <div className="text-xs text-slate-600 bg-slate-50 rounded-lg p-2.5 flex items-center justify-between">
                        <span>
                          {room.guestName} ({room.nights}N)
                        </span>
                        <strong className="font-mono text-slate-900 tabular-nums">
                          {formatINR(room.tariff * room.nights)}
                        </strong>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500">
                        {room.status === 'Cleaning'
                          ? 'Housekeeping in progress'
                          : 'Ready for walk-in or online booking'}
                      </p>
                    )}

                    <div className="flex items-center gap-2 pt-1">
                      {room.status === 'Occupied' && (
                        <button
                          type="button"
                          onClick={() =>
                            setRooms((prev) =>
                              prev.map((r) =>
                                r.roomNo === room.roomNo
                                  ? { ...r, status: 'Cleaning', guestName: '', nights: 1 }
                                  : r,
                              ),
                            )
                          }
                          className="flex-1 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                        >
                          Check-Out
                        </button>
                      )}
                      {room.status === 'Cleaning' && (
                        <button
                          type="button"
                          onClick={() =>
                            setRooms((prev) =>
                              prev.map((r) =>
                                r.roomNo === room.roomNo ? { ...r, status: 'Available' } : r,
                              ),
                            )
                          }
                          className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
                        >
                          Mark Clean &amp; Ready
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 6. BUSINESS MANAGEMENT DEMO */}
          {activeDemo.builtInType === 'business' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" data-testid="demo-workspace-business">
              <div className="lg:col-span-7 space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-[11px] text-slate-500">Cash In</p>
                    <p className="text-lg font-extrabold font-mono text-emerald-700 tabular-nums">
                      {formatINR(
                        cashbook
                          .filter((c) => c.type === 'income')
                          .reduce((s, c) => s + c.amount, 0),
                      )}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-[11px] text-slate-500">Expenses</p>
                    <p className="text-lg font-extrabold font-mono text-rose-700 tabular-nums">
                      {formatINR(
                        cashbook
                          .filter((c) => c.type === 'expense')
                          .reduce((s, c) => s + c.amount, 0),
                      )}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-[11px] text-slate-500">Net Cashflow</p>
                    <p className="text-lg font-extrabold font-mono text-blue-700 tabular-nums">
                      {formatINR(
                        cashbook.reduce(
                          (s, c) => (c.type === 'income' ? s + c.amount : s - c.amount),
                          0,
                        ),
                      )}
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const amt = Math.round(Number(cashAmount) || 0);
                    if (!cashTitle.trim() || amt <= 0) return;
                    setCashbook((prev) => [
                      {
                        id: `ce_${Date.now().toString(36)}`,
                        type: cashType,
                        title: cashTitle.trim(),
                        amount: amt,
                        time: 'Just now',
                      },
                      ...prev,
                    ]);
                    setCashTitle('');
                    setCashAmount('');
                  }}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200"
                >
                  <select
                    aria-label="Entry type"
                    value={cashType}
                    onChange={(e) => setCashType(e.target.value as 'income' | 'expense')}
                    className="sm:col-span-3 h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900"
                  >
                    <option value="income">Income (+)</option>
                    <option value="expense">Expense (-)</option>
                  </select>
                  <input
                    type="text"
                    value={cashTitle}
                    onChange={(e) => setCashTitle(e.target.value)}
                    placeholder="Description"
                    className="sm:col-span-5 h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                  />
                  <input
                    type="number"
                    min={1}
                    value={cashAmount}
                    onChange={(e) => setCashAmount(e.target.value)}
                    placeholder="Amount ₹"
                    className="sm:col-span-2 h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-mono text-slate-900"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-2 h-9 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 cursor-pointer"
                  >
                    Log
                  </button>
                </form>

                <ul className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                  {cashbook.map((entry) => (
                    <li
                      key={entry.id}
                      className="px-4 py-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">{entry.title}</p>
                        <p className="text-[11px] text-slate-500">{entry.time}</p>
                      </div>
                      <span
                        className={`font-mono font-bold tabular-nums ${
                          entry.type === 'income' ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {entry.type === 'income' ? '+' : '-'}
                        {formatINR(entry.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">Staff Attendance Register</h3>
                  <span className="text-xs font-mono font-semibold text-blue-700">
                    {staff.filter((s) => s.status === 'Present').length}/{staff.length} Present
                  </span>
                </div>

                <ul className="space-y-2.5">
                  {staff.map((member) => (
                    <li
                      key={member.id}
                      className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-900">{member.name}</p>
                        <p className="text-[11px] text-slate-500">{member.role}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setStaff((prev) =>
                            prev.map((m) =>
                              m.id === member.id
                                ? {
                                    ...m,
                                    status:
                                      m.status === 'Present'
                                        ? 'Half Day'
                                        : m.status === 'Half Day'
                                          ? 'Absent'
                                          : 'Present',
                                  }
                                : m,
                            ),
                          )
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                          member.status === 'Present'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : member.status === 'Half Day'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-rose-50 text-rose-800 border border-rose-200'
                        }`}
                      >
                        {member.status}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* 7. CUSTOM ADMIN-ADDED DEMO */}
          {activeDemo.builtInType === 'custom' && (
            <div className="py-6 space-y-4 max-w-xl">
              <p className="text-sm text-slate-700 leading-relaxed">{activeDemo.summary}</p>
              {activeDemo.externalUrl && (
                <a
                  href={activeDemo.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800"
                >
                  <span>Open Live Demo Application</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
