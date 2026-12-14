import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Download,
  Edit3,
  ExternalLink,
  FlaskConical,
  FolderKanban,
  Globe,
  Mail,
  MonitorSmartphone,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  BIZDESK_CRM_IMAGE_PATH,
  CMADD2_IMAGE_PATH,
  FIXBYTE_SITE_IMAGE_PATH,
  HERO_IMAGE_PATH,
  VTS_SITE_IMAGE_PATH,
} from '../data/catalog.ts';
import type {
  AnalyticsBreakdownItem,
  AnalyticsRange,
  AnalyticsSummary,
  CustomerEnquiry,
  EnquiryStatus,
  PortfolioItem,
  SoftwareDemoItem,
} from '../types/fixbyte.ts';
import { buildGeneralWhatsAppUrl } from '../utils/whatsapp.ts';

function BreakdownList({
  title,
  items,
  emptyText,
}: {
  title: string;
  items: AnalyticsBreakdownItem[];
  emptyText: string;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5">
      <h3 className="text-sm font-bold text-slate-900">{title}</h3>
      {items.length === 0 ? (
        <p className="text-xs text-slate-500">{emptyText}</p>
      ) : (
        <ul className="space-y-2.5">
          {items.map((item) => (
            <li key={item.label} className="space-y-1 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-slate-800 truncate">{item.label}</span>
                <span className="font-mono text-slate-600 tabular-nums shrink-0">
                  {item.count} ({item.percentage}%)
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all"
                  style={{ width: `${Math.min(100, Math.max(item.count > 0 ? 3 : 0, item.percentage))}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function InteractiveVisitorChart({ summary }: { summary: AnalyticsSummary }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const series = summary.series;
  const maxVal = Math.max(
    1,
    ...series.map((p) => Math.max(p.pageViews, p.visitors, p.uniqueVisitors)),
  );
  const hovered = hoveredIdx !== null ? series[hoveredIdx] : null;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            Visitor &amp; Page View Trend ({summary.range.toUpperCase()})
          </h3>
          <p className="text-xs text-slate-500">
            Hover or focus any bar to inspect exact visitors, unique visitors, and page views.
          </p>
        </div>
        <div className="flex items-center gap-4 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1.5 text-blue-700">
            <span className="w-2.5 h-2.5 rounded-xs bg-blue-600 inline-block" />
            Page Views
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-800">
            <span className="w-2.5 h-2.5 rounded-xs bg-slate-900 inline-block" />
            Unique Visitors
          </span>
        </div>
      </div>

      {hovered && (
        <div className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs flex flex-wrap items-center gap-x-4 gap-y-1 font-mono">
          <strong className="text-slate-900">{hovered.label}</strong>
          <span className="text-blue-700">Page Views: {hovered.pageViews}</span>
          <span className="text-slate-800">Sessions: {hovered.visitors}</span>
          <span className="text-emerald-700">Unique: {hovered.uniqueVisitors}</span>
        </div>
      )}

      <div className="w-full overflow-x-auto">
        <div className="min-w-[520px] h-52 flex items-end gap-2 pt-4 pb-2 px-1 border-b border-slate-200">
          {series.map((point, idx) => {
            const pvHeight = Math.round((point.pageViews / maxVal) * 100);
            const uvHeight = Math.round((point.uniqueVisitors / maxVal) * 100);
            const isHovered = hoveredIdx === idx;
            return (
              <button
                key={point.key}
                type="button"
                onMouseEnter={() => setHoveredIdx(idx)}
                onFocus={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className={`flex-1 h-full flex flex-col justify-end items-center gap-1.5 rounded-lg px-0.5 py-1 transition-colors cursor-pointer ${
                  isHovered ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                }`}
              >
                <div className="w-full flex-1 flex items-end justify-center gap-1">
                  <div
                    className="w-2.5 sm:w-3 rounded-t bg-blue-600 transition-all"
                    style={{ height: `${Math.max(point.pageViews > 0 ? 6 : 2, pvHeight)}%` }}
                    title={`${point.label}: ${point.pageViews} page views`}
                  />
                  <div
                    className="w-2.5 sm:w-3 rounded-t bg-slate-900 transition-all"
                    style={{ height: `${Math.max(point.uniqueVisitors > 0 ? 6 : 2, uvHeight)}%` }}
                    title={`${point.label}: ${point.uniqueVisitors} unique visitors`}
                  />
                </div>
                <span className="text-[10px] font-mono text-slate-500 whitespace-nowrap">
                  {point.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export async function downloadAuthenticatedCsv(
  url: string,
  filename: string,
  token: string,
): Promise<void> {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error('Could not export CSV report. Please ensure your Owner Admin session is active.');
  }
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

export function AdminOverviewAnalyticsStrip({
  summary,
  loading,
  onRefresh,
}: {
  summary: AnalyticsSummary | null;
  loading: boolean;
  onRefresh: () => void;
}) {
  const t = summary?.totals;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Activity className="w-4 h-4 text-blue-700" aria-hidden="true" />
          <span>Live Website Traffic &amp; Lead Conversion</span>
        </h2>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:border-blue-400 hover:text-blue-700 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-[11px] text-slate-500">Total Visitors</p>
          <p
            data-testid="metric-total-visitors"
            className="mt-1 text-2xl font-extrabold font-mono text-slate-900 tabular-nums"
          >
            {t ? t.totalVisitors : '—'}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Today: {t ? t.todayVisitors : 0}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-[11px] text-slate-500">Unique Visitors</p>
          <p
            data-testid="metric-unique-visitors"
            className="mt-1 text-2xl font-extrabold font-mono text-blue-700 tabular-nums"
          >
            {t ? t.uniqueVisitors : '—'}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Live now: <strong className="text-emerald-700">{t ? t.liveActiveVisitors : 0}</strong>
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-[11px] text-slate-500">Page Views</p>
          <p
            data-testid="metric-page-views"
            className="mt-1 text-2xl font-extrabold font-mono text-slate-900 tabular-nums"
          >
            {t ? t.totalPageViews : '—'}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Refresh-deduplicated</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-[11px] text-slate-500">Enquiries</p>
          <p
            data-testid="metric-total-enquiries"
            className="mt-1 text-2xl font-extrabold font-mono text-blue-700 tabular-nums"
          >
            {t ? t.totalEnquiries : '—'}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Converted: {t ? t.convertedEnquiries : 0}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-[11px] text-slate-500">New Customers</p>
          <p className="mt-1 text-2xl font-extrabold font-mono text-slate-900 tabular-nums">
            {t ? t.newCustomers : '—'}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Registered accounts</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-[11px] text-slate-500">Conversion Rate</p>
          <p className="mt-1 text-2xl font-extrabold font-mono text-emerald-700 tabular-nums">
            {t ? `${t.conversionRate}%` : '—'}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Enquiries / Unique</p>
        </div>
      </div>
    </div>
  );
}

export function AdminAnalyticsView({
  summary,
  range,
  loading,
  ownAdminToken,
  onChangeRange,
  onRefresh,
}: {
  summary: AnalyticsSummary | null;
  range: AnalyticsRange;
  loading: boolean;
  ownAdminToken: string;
  onChangeRange: (next: AnalyticsRange) => void;
  onRefresh: () => void;
}) {
  const [exportErr, setExportErr] = useState('');

  const handleExport = async (path: string, filename: string) => {
    setExportErr('');
    try {
      await downloadAuthenticatedCsv(path, filename, ownAdminToken);
    } catch (err) {
      setExportErr(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  return (
    <div data-testid="admin-analytics-tab" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start">
          {(['daily', 'weekly', 'monthly'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => onChangeRange(r)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                range === r ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:border-blue-400 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            data-testid="export-visitors-csv-btn"
            onClick={() => void handleExport('/api/admin/analytics/export.csv', 'fixbyte-visitor-analytics.csv')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export Visitors CSV</span>
          </button>
          <button
            type="button"
            onClick={() => void handleExport('/api/admin/referrals/export.csv', 'fixbyte-referral-sources.csv')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export Referral CSV</span>
          </button>
        </div>
      </div>

      {exportErr && (
        <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-2.5">
          {exportErr}
        </p>
      )}

      {!summary ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-600">
          {loading ? 'Loading real-time analytics...' : 'Analytics data unavailable on static hosting.'}
        </div>
      ) : (
        <>
          <AdminOverviewAnalyticsStrip summary={summary} loading={loading} onRefresh={onRefresh} />
          <InteractiveVisitorChart summary={summary} />

          {/* Customer Discovery Survey Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <BreakdownList
              title={`"आपको FIXBYTE INDIA के बारे में कैसे पता चला?" (${summary.totals.totalReferralResponses} responses)`}
              items={summary.referralSources}
              emptyText="No customer discovery responses submitted yet."
            />
            <BreakdownList
              title="Traffic Sources (Referrer / UTM)"
              items={summary.trafficSources}
              emptyText="No traffic source records yet."
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <BreakdownList
              title="Devices (Mobile / Desktop / Tablet)"
              items={summary.devices}
              emptyText="No device data recorded yet."
            />
            <BreakdownList
              title="Browsers"
              items={summary.browsers}
              emptyText="No browser data recorded yet."
            />
            <BreakdownList
              title="Operating Systems"
              items={summary.operatingSystems}
              emptyText="No OS data recorded yet."
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <BreakdownList
              title="Most Visited Pages"
              items={summary.popularPages}
              emptyText="No page views yet."
            />
            <BreakdownList
              title="Landing Pages"
              items={summary.landingPages}
              emptyText="No landing pages recorded yet."
            />
            <BreakdownList
              title="Approximate Locations"
              items={summary.locations}
              emptyText="Location headers unavailable for current traffic."
            />
          </div>

          {/* Recent Visitor Log Table */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <MonitorSmartphone className="w-4 h-4 text-blue-700" aria-hidden="true" />
                <span>Recent Visitor Activity ({summary.recentVisits.length})</span>
              </h3>
              <span className="text-[11px] font-mono text-slate-500">Private · Owner Only</span>
            </div>
            {summary.recentVisits.length === 0 ? (
              <p className="p-6 text-xs text-slate-500">
                No consented visitor sessions logged yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <th className="py-2.5 px-4 whitespace-nowrap">Date &amp; Time</th>
                      <th className="py-2.5 px-4">Page</th>
                      <th className="py-2.5 px-4">Source</th>
                      <th className="py-2.5 px-4">Device / Browser / OS</th>
                      <th className="py-2.5 px-4">Approx Location</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {summary.recentVisits.map((v) => (
                      <tr key={v.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                          {new Date(v.createdAt).toLocaleString('en-IN')}
                        </td>
                        <td className="py-2.5 px-4 font-mono font-semibold text-blue-700">
                          {v.path}
                        </td>
                        <td className="py-2.5 px-4 text-slate-700">{v.trafficSource}</td>
                        <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">
                          {v.device} · {v.browser} · {v.os}
                        </td>
                        <td className="py-2.5 px-4 text-slate-600">{v.location}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function AdminEnquiriesView({
  enquiries,
  ownAdminToken,
  onUpdateStatus,
  onRefresh,
}: {
  enquiries: CustomerEnquiry[];
  ownAdminToken: string;
  onUpdateStatus: (id: string, status: EnquiryStatus) => Promise<void>;
  onRefresh: () => void;
}) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | EnquiryStatus>('ALL');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = enquiries.filter((e) => {
    if (statusFilter !== 'ALL' && e.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      e.customerName.toLowerCase().includes(q) ||
      e.phone.includes(q) ||
      e.serviceRequested.toLowerCase().includes(q) ||
      e.email.toLowerCase().includes(q)
    );
  });

  return (
    <div data-testid="admin-enquiries-tab" className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['ALL', 'NEW', 'CONTACTED', 'CONVERTED', 'REJECTED'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                statusFilter === st
                  ? 'bg-blue-700 text-white'
                  : 'bg-slate-100 text-slate-600 hover:text-slate-900'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, phone, service..."
            className="h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900 w-full sm:w-52"
          />
          <button
            type="button"
            onClick={onRefresh}
            className="px-3 h-9 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:border-blue-400 cursor-pointer"
          >
            Refresh
          </button>
          <button
            type="button"
            data-testid="export-enquiries-csv-btn"
            onClick={() =>
              void downloadAuthenticatedCsv(
                '/api/admin/enquiries/export.csv',
                'fixbyte-enquiries.csv',
                ownAdminToken,
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
          No customer enquiries match this filter yet.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((enq) => (
            <article
              key={enq.id}
              data-testid={`admin-enquiry-row-${enq.id}`}
              className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                  <span className="font-bold text-slate-900">{enq.customerName}</span>
                  <span>·</span>
                  <span className="font-mono text-slate-700">{enq.phone}</span>
                  {enq.email && (
                    <>
                      <span>·</span>
                      <span>{enq.email}</span>
                    </>
                  )}
                  <span>·</span>
                  <span className="font-mono text-[11px]">
                    {new Date(enq.createdAt).toLocaleString('en-IN')}
                  </span>
                </div>
                <p className="text-sm font-bold text-blue-700">{enq.serviceRequested}</p>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{enq.message}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <select
                  aria-label={`Status for ${enq.customerName}`}
                  data-testid={`enquiry-status-select-${enq.id}`}
                  value={enq.status}
                  disabled={busyId === enq.id}
                  onChange={async (e) => {
                    setBusyId(enq.id);
                    try {
                      await onUpdateStatus(enq.id, e.target.value as EnquiryStatus);
                    } finally {
                      setBusyId(null);
                    }
                  }}
                  className={`h-9 px-3 rounded-lg border text-xs font-bold ${
                    enq.status === 'CONVERTED'
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                      : enq.status === 'CONTACTED'
                        ? 'border-blue-300 bg-blue-50 text-blue-800'
                        : enq.status === 'REJECTED'
                          ? 'border-rose-300 bg-rose-50 text-rose-800'
                          : 'border-amber-300 bg-amber-50 text-amber-800'
                  }`}
                >
                  <option value="NEW">NEW</option>
                  <option value="CONTACTED">CONTACTED</option>
                  <option value="CONVERTED">CONVERTED</option>
                  <option value="REJECTED">REJECTED</option>
                </select>

                <a
                  href={buildGeneralWhatsAppUrl(
                    `Hello ${enq.customerName}, thank you for contacting FIXBYTE INDIA regarding ${enq.serviceRequested}.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 h-9 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:border-emerald-400 hover:text-emerald-700"
                >
                  <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminPortfolioManagementView({
  portfolioItems,
  demos,
  onSaveProject,
  onDeleteProject,
}: {
  portfolioItems: PortfolioItem[];
  demos: SoftwareDemoItem[];
  onSaveProject: (project: Partial<PortfolioItem>, editId?: string) => Promise<void>;
  onDeleteProject: (id: string) => Promise<void>;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Website Development');
  const [label, setLabel] = useState<PortfolioItem['label']>('Live Project');
  const [description, setDescription] = useState('');
  const [technologiesText, setTechnologiesText] = useState('React, TypeScript, Tailwind CSS');
  const [liveUrl, setLiveUrl] = useState('');
  const [demoId, setDemoId] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [imageUrl, setImageUrl] = useState(CMADD2_IMAGE_PATH);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('Website Development');
    setLabel('Live Project');
    setDescription('');
    setTechnologiesText('React, TypeScript, Tailwind CSS');
    setLiveUrl('');
    setDemoId('');
    setStatusNote('');
    setImageUrl(HERO_IMAGE_PATH);
    setError('');
  };

  const startEdit = (item: PortfolioItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category);
    setLabel(item.label);
    setDescription(item.description);
    setTechnologiesText((item.technologies || []).join(', '));
    setLiveUrl(item.liveUrl || '');
    setDemoId(item.demoId || '');
    setStatusNote(item.statusNote || '');
    setImageUrl(item.imageUrl);
    setError('');
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_200_000) {
      setError('Please upload an image under 1.2 MB (PNG, JPG, or WEBP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
        setError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const technologies = technologiesText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      await onSaveProject(
        {
          title,
          category,
          label,
          description,
          technologies,
          liveUrl,
          demoId,
          statusNote,
          imageUrl,
          highlights: ['Built by FIXBYTE INDIA', `Category: ${category}`],
        },
        editingId || undefined,
      );
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save portfolio project.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-testid="admin-portfolio-tab" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <FolderKanban className="w-4 h-4 text-blue-700" aria-hidden="true" />
            <span>{editingId ? 'Edit Portfolio Project' : 'Add Portfolio Project'}</span>
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Project Name (e.g., VTS – Client Website)"
          className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900"
        />

        <div className="grid grid-cols-2 gap-2.5">
          <input
            type="text"
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category"
            className="h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900"
          />
          <select
            aria-label="Project label"
            value={label}
            onChange={(e) => setLabel(e.target.value as PortfolioItem['label'])}
            className="h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
          >
            <option value="Live Project">Live Project</option>
            <option value="Approved Client Work">Approved Client Work</option>
            <option value="Prototype">Prototype</option>
            <option value="Demo Project">Demo Project</option>
            <option value="Concept Design">Concept Design</option>
          </select>
        </div>

        <textarea
          rows={3}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Honest project summary..."
          className="w-full p-2.5 rounded-lg border border-slate-300 text-xs text-slate-900"
        />

        <input
          type="text"
          value={technologiesText}
          onChange={(e) => setTechnologiesText(e.target.value)}
          placeholder="Technologies (comma-separated, e.g. React, TypeScript)"
          className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs font-mono text-slate-900"
        />

        <input
          type="text"
          value={liveUrl}
          onChange={(e) => setLiveUrl(e.target.value)}
          placeholder="Live Website URL (https://... or leave blank)"
          className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs font-mono text-slate-900"
        />

        <select
          aria-label="Linked interactive demo"
          value={demoId}
          onChange={(e) => setDemoId(e.target.value)}
          className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
        >
          <option value="">No Linked Interactive Demo</option>
          {demos.map((d) => (
            <option key={d.id} value={d.id}>
              Link Demo: {d.title}
            </option>
          ))}
        </select>

        <input
          type="text"
          value={statusNote}
          onChange={(e) => setStatusNote(e.target.value)}
          placeholder="Optional Status Note (e.g., Live URL verification pending)"
          className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900"
        />

        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-700">Project Screenshot</span>
            <label className="inline-flex items-center gap-1 text-blue-700 font-semibold cursor-pointer hover:underline">
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Upload File</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
          </div>
          <select
            aria-label="Preset screenshot"
            value={
              [
                CMADD2_IMAGE_PATH,
                FIXBYTE_SITE_IMAGE_PATH,
                VTS_SITE_IMAGE_PATH,
                BIZDESK_CRM_IMAGE_PATH,
                HERO_IMAGE_PATH,
              ].includes(imageUrl)
                ? imageUrl
                : ''
            }
            onChange={(e) => e.target.value && setImageUrl(e.target.value)}
            className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
          >
            <option value="">Custom / Uploaded Image</option>
            <option value={CMADD2_IMAGE_PATH}>Preset: CMADD2 Medical Visual</option>
            <option value={FIXBYTE_SITE_IMAGE_PATH}>Preset: FIXBYTE Agency Studio</option>
            <option value={VTS_SITE_IMAGE_PATH}>Preset: VTS Corporate Portal</option>
            <option value={BIZDESK_CRM_IMAGE_PATH}>Preset: BIZDESK CRM Visual</option>
            <option value={HERO_IMAGE_PATH}>Preset: FIXBYTE Hero Studio</option>
          </select>
        </div>

        {error && <p className="text-xs font-semibold text-rose-700">{error}</p>}

        <button
          type="submit"
          disabled={busy}
          data-testid="admin-portfolio-save-btn"
          className="w-full py-2.5 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
        >
          {busy ? 'Saving...' : editingId ? 'Update Project' : 'Add Project to Portfolio'}
        </button>
      </form>

      <div className="lg:col-span-7 space-y-3">
        {portfolioItems.map((item) => (
          <article
            key={item.id}
            className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row gap-4 items-start"
          >
            <img
              src={item.imageUrl}
              alt={item.title}
              className="w-full sm:w-32 aspect-[16/10] rounded-xl object-cover border border-slate-200 shrink-0"
            />
            <div className="flex-1 min-w-0 space-y-1">
              <p className="text-[11px] font-mono text-blue-700 font-semibold">
                {item.category} · {item.label}
              </p>
              <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
              <p className="text-xs text-slate-600 line-clamp-2">{item.description}</p>
              {item.liveUrl && (
                <p className="text-[11px] font-mono text-emerald-700 truncate flex items-center gap-1">
                  <Globe className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{item.liveUrl === 'SELF_ORIGIN' ? 'Official Site URL' : item.liveUrl}</span>
                </p>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => startEdit(item)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:border-blue-400 hover:text-blue-700 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => void onDeleteProject(item.id)}
                aria-label={`Delete ${item.title}`}
                className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function AdminDemosManagementView({
  demos,
  onAddDemo,
  onUpdateDemo,
  onDeleteDemo,
}: {
  demos: SoftwareDemoItem[];
  onAddDemo: (payload: Partial<SoftwareDemoItem>) => Promise<void>;
  onUpdateDemo: (id: string, payload: Partial<SoftwareDemoItem>) => Promise<void>;
  onDeleteDemo: (id: string) => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Business Software');
  const [badge, setBadge] = useState<'DEMO' | 'PROTOTYPE'>('DEMO');
  const [summary, setSummary] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [busy, setBusy] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) return;
    setBusy(true);
    try {
      await onAddDemo({
        title,
        category,
        badge,
        summary,
        externalUrl,
        builtInType: 'custom',
        active: true,
      });
      setTitle('');
      setSummary('');
      setExternalUrl('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-testid="admin-demos-tab" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleCreate}
        className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5"
      >
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <FlaskConical className="w-4 h-4 text-blue-700" aria-hidden="true" />
          <span>Add Software Demo</span>
        </h2>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Demo Application Name"
          className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category"
            className="h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900"
          />
          <select
            aria-label="Demo badge"
            value={badge}
            onChange={(e) => setBadge(e.target.value as 'DEMO' | 'PROTOTYPE')}
            className="h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
          >
            <option value="DEMO">DEMO</option>
            <option value="PROTOTYPE">PROTOTYPE</option>
          </select>
        </div>
        <textarea
          rows={3}
          required
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="Short description of what visitors can test..."
          className="w-full p-2.5 rounded-lg border border-slate-300 text-xs text-slate-900"
        />
        <input
          type="url"
          value={externalUrl}
          onChange={(e) => setExternalUrl(e.target.value)}
          placeholder="Optional External Demo URL (https://...)"
          className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs font-mono text-slate-900"
        />
        <button
          type="submit"
          disabled={busy}
          className="w-full py-2.5 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Add Demo Application</span>
        </button>
      </form>

      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            Interactive Software Demos ({demos.length})
          </h3>
          <span className="text-xs text-slate-500">Activate or deactivate live demos</span>
        </div>
        <ul className="divide-y divide-slate-100">
          {demos.map((demo) => (
            <li
              key={demo.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold text-slate-900 text-sm">{demo.title}</span>
                  <span className="font-mono text-blue-700 font-semibold">{demo.badge}</span>
                  {!demo.active && <span className="text-rose-600 font-semibold">(Hidden)</span>}
                </div>
                <p className="text-xs text-slate-600 line-clamp-1">{demo.summary}</p>
                {demo.externalUrl && (
                  <a
                    href={demo.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-mono text-blue-700 hover:underline"
                  >
                    <span>{demo.externalUrl}</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  data-testid={`toggle-demo-${demo.id}`}
                  onClick={() => void onUpdateDemo(demo.id, { active: !demo.active })}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                    demo.active
                      ? 'border-slate-300 text-slate-700 hover:bg-slate-50'
                      : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  }`}
                >
                  {demo.active ? 'Deactivate' : 'Activate'}
                </button>
                {demo.builtInType === 'custom' && (
                  <button
                    type="button"
                    onClick={() => void onDeleteDemo(demo.id)}
                    aria-label={`Delete ${demo.title}`}
                    className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function AdminReportsView({
  summary,
  range,
  ownAdminToken,
  onChangeRange,
}: {
  summary: AnalyticsSummary | null;
  range: AnalyticsRange;
  ownAdminToken: string;
  onChangeRange: (r: AnalyticsRange) => void;
}) {
  const [err, setErr] = useState('');

  const runDownload = async (endpoint: string, filename: string) => {
    setErr('');
    try {
      await downloadAuthenticatedCsv(endpoint, filename, ownAdminToken);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Download failed.');
    }
  };

  const topTraffic = summary?.trafficSources[0];
  const topReferral = summary?.referralSources.find((r) => r.count > 0);
  const topPage = summary?.popularPages[0];

  return (
    <div data-testid="admin-reports-tab" className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <span>Performance Reports &amp; CSV Exports</span>
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Switch between daily, weekly, and monthly periods and export clean CSV spreadsheets.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start">
            {(['daily', 'weekly', 'monthly'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => onChangeRange(r)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                  range === r ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <p className="text-slate-500">Top Traffic Source</p>
            <p className="text-base font-bold text-slate-900">{topTraffic?.label || 'No data yet'}</p>
            <p className="font-mono text-slate-600">
              {topTraffic ? `${topTraffic.count} sessions (${topTraffic.percentage}%)` : '—'}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <p className="text-slate-500">Top Discovery Answer</p>
            <p className="text-base font-bold text-slate-900">{topReferral?.label || 'No data yet'}</p>
            <p className="font-mono text-slate-600">
              {topReferral ? `${topReferral.count} replies (${topReferral.percentage}%)` : '—'}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <p className="text-slate-500">Most Visited Page</p>
            <p className="text-base font-bold font-mono text-blue-700">
              {topPage?.label || 'No data yet'}
            </p>
            <p className="font-mono text-slate-600">
              {topPage ? `${topPage.count} views (${topPage.percentage}%)` : '—'}
            </p>
          </div>
        </div>

        {err && <p className="text-xs font-semibold text-rose-700">{err}</p>}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2">
          <button
            type="button"
            onClick={() =>
              void runDownload('/api/admin/analytics/export.csv', 'fixbyte-visitor-analytics.csv')
            }
            className="p-4 rounded-xl border border-slate-200 bg-white hover:border-blue-400 text-left space-y-1.5 cursor-pointer"
          >
            <div className="flex items-center justify-between text-blue-700">
              <span className="text-xs font-bold">Visitor Analytics CSV</span>
              <Download className="w-4 h-4" aria-hidden="true" />
            </div>
            <p className="text-[11px] text-slate-500">
              Full timestamped visit log with device, browser, OS, location &amp; traffic source.
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              void runDownload('/api/admin/enquiries/export.csv', 'fixbyte-enquiries.csv')
            }
            className="p-4 rounded-xl border border-slate-200 bg-white hover:border-blue-400 text-left space-y-1.5 cursor-pointer"
          >
            <div className="flex items-center justify-between text-blue-700">
              <span className="text-xs font-bold">Customer Enquiries CSV</span>
              <Download className="w-4 h-4" aria-hidden="true" />
            </div>
            <p className="text-[11px] text-slate-500">
              Customer names, phone numbers, requested services, messages &amp; lead statuses.
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              void runDownload('/api/admin/referrals/export.csv', 'fixbyte-referral-sources.csv')
            }
            className="p-4 rounded-xl border border-slate-200 bg-white hover:border-blue-400 text-left space-y-1.5 cursor-pointer"
          >
            <div className="flex items-center justify-between text-blue-700">
              <span className="text-xs font-bold">Discovery Survey CSV</span>
              <Download className="w-4 h-4" aria-hidden="true" />
            </div>
            <p className="text-[11px] text-slate-500">
              All responses to &ldquo;आपको FIXBYTE INDIA के बारे में कैसे पता चला?&rdquo;
            </p>
          </button>
        </div>
      </div>
    </div>
  );
}
