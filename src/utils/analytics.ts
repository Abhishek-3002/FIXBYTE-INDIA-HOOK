import type {
  AnalyticsBucketPoint,
  AnalyticsBreakdownItem,
  AnalyticsRange,
  AnalyticsSummary,
  CustomerEnquiry,
  ReferralResponseRecord,
  ReferralSourceOption,
  VisitorEventRecord,
} from '../types/fixbyte.ts';

export const REFERRAL_SOURCES: readonly ReferralSourceOption[] = [
  'Google Search',
  'Justdial',
  'Instagram',
  'Facebook',
  'YouTube',
  'WhatsApp',
  'Friends / Referral',
  'Existing Customer',
  'Other',
] as const;

export interface ParsedUserAgent {
  device: 'Mobile' | 'Tablet' | 'Desktop';
  browser: string;
  os: string;
}

export function parseUserAgent(uaRaw: string): ParsedUserAgent {
  const ua = (uaRaw || '').trim();
  const lower = ua.toLowerCase();

  let device: 'Mobile' | 'Tablet' | 'Desktop' = 'Desktop';
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua)) {
    device = 'Tablet';
  } else if (/mobile|iphone|ipod|android|blackberry|iemobile|opera mini/i.test(ua)) {
    device = 'Mobile';
  }

  let os = 'Other OS';
  if (lower.includes('windows')) os = 'Windows';
  else if (lower.includes('android')) os = 'Android';
  else if (lower.includes('iphone') || lower.includes('ipad') || lower.includes('ios')) os = 'iOS';
  else if (lower.includes('mac os') || lower.includes('macintosh')) os = 'macOS';
  else if (lower.includes('linux')) os = 'Linux';
  else if (lower.includes('cros')) os = 'ChromeOS';

  let browser = 'Other';
  if (lower.includes('edg/') || lower.includes('edge/')) browser = 'Edge';
  else if (lower.includes('opr/') || lower.includes('opera')) browser = 'Opera';
  else if (lower.includes('samsungbrowser')) browser = 'Samsung Internet';
  else if (lower.includes('firefox/') || lower.includes('fxios')) browser = 'Firefox';
  else if (lower.includes('chrome/') || lower.includes('crios')) browser = 'Chrome';
  else if (lower.includes('safari/')) browser = 'Safari';

  return { device, browser, os };
}

export function classifyTrafficSource(referrerRaw: string, utmSourceRaw?: string): string {
  const utm = (utmSourceRaw || '').trim().toLowerCase();
  if (utm) {
    if (utm.includes('google')) return 'Google Search';
    if (utm.includes('justdial')) return 'Justdial';
    if (utm.includes('insta')) return 'Instagram';
    if (utm.includes('fb') || utm.includes('facebook')) return 'Facebook';
    if (utm.includes('youtube') || utm.includes('yt')) return 'YouTube';
    if (utm.includes('whatsapp') || utm.includes('wa')) return 'WhatsApp';
    return utm.slice(0, 32);
  }

  const ref = (referrerRaw || '').trim();
  if (!ref) return 'Direct';

  try {
    const host = new URL(ref).hostname.toLowerCase();
    if (host.includes('google.')) return 'Google Search';
    if (host.includes('justdial.')) return 'Justdial';
    if (host.includes('instagram.')) return 'Instagram';
    if (host.includes('facebook.') || host.includes('fb.com')) return 'Facebook';
    if (host.includes('youtube.') || host.includes('youtu.be')) return 'YouTube';
    if (host.includes('whatsapp.') || host.includes('wa.me')) return 'WhatsApp';
    if (host.includes('bing.') || host.includes('duckduckgo.') || host.includes('yahoo.')) {
      return 'Search Engine';
    }
    return host.replace(/^www\./, '').slice(0, 40) || 'Referral';
  } catch {
    return 'Direct';
  }
}

export function sanitizePagePath(pathRaw: string): string {
  const cleaned = (pathRaw || '/').trim().split('?')[0].split('#')[0];
  if (!cleaned.startsWith('/')) return `/${cleaned.slice(0, 80)}`;
  return cleaned.slice(0, 80) || '/';
}

function toBreakdown(counts: Map<string, number>, totalBase: number, maxItems = 10): AnalyticsBreakdownItem[] {
  const denom = totalBase > 0 ? totalBase : 1;
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, maxItems)
    .map(([label, count]) => ({
      label,
      count,
      percentage: Math.round((count / denom) * 1000) / 10,
    }));
}

function getDateKeyUtc(iso: string): string {
  return iso.slice(0, 10);
}

function buildTimeSeries(
  visits: VisitorEventRecord[],
  range: AnalyticsRange,
  nowMs: number,
): AnalyticsBucketPoint[] {
  const buckets: { key: string; label: string; startMs: number; endMs: number }[] = [];
  const dayMs = 24 * 60 * 60 * 1000;
  const nowDate = new Date(nowMs);
  const startOfTodayUtc = Date.UTC(
    nowDate.getUTCFullYear(),
    nowDate.getUTCMonth(),
    nowDate.getUTCDate(),
  );

  if (range === 'daily') {
    for (let i = 13; i >= 0; i -= 1) {
      const start = startOfTodayUtc - i * dayMs;
      const d = new Date(start);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        timeZone: 'UTC',
      });
      buckets.push({ key, label, startMs: start, endMs: start + dayMs });
    }
  } else if (range === 'weekly') {
    for (let i = 7; i >= 0; i -= 1) {
      const end = startOfTodayUtc + dayMs - i * 7 * dayMs;
      const start = end - 7 * dayMs;
      const dStart = new Date(start);
      const key = `W-${dStart.toISOString().slice(0, 10)}`;
      const label = `Wk ${dStart.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        timeZone: 'UTC',
      })}`;
      buckets.push({ key, label, startMs: start, endMs: end });
    }
  } else {
    for (let i = 5; i >= 0; i -= 1) {
      const dt = new Date(Date.UTC(nowDate.getUTCFullYear(), nowDate.getUTCMonth() - i, 1));
      const nextDt = new Date(
        Date.UTC(nowDate.getUTCFullYear(), nowDate.getUTCMonth() - i + 1, 1),
      );
      const key = dt.toISOString().slice(0, 7);
      const label = dt.toLocaleDateString('en-IN', {
        month: 'short',
        year: '2-digit',
        timeZone: 'UTC',
      });
      buckets.push({ key, label, startMs: dt.getTime(), endMs: nextDt.getTime() });
    }
  }

  return buckets.map((b) => {
    const inBucket = visits.filter((v) => {
      const t = Date.parse(v.createdAt);
      return Number.isFinite(t) && t >= b.startMs && t < b.endMs;
    });
    const uniqueVisitors = new Set(inBucket.map((v) => v.visitorId)).size;
    const uniqueSessions = new Set(inBucket.map((v) => v.sessionId)).size;
    return {
      key: b.key,
      label: b.label,
      visitors: uniqueSessions,
      uniqueVisitors,
      pageViews: inBucket.length,
    };
  });
}

export function aggregateAnalytics(params: {
  visits: VisitorEventRecord[];
  activeHeartbeats: Record<string, { lastSeenAt: number; visitorId: string; path: string }>;
  referrals: ReferralResponseRecord[];
  enquiries: CustomerEnquiry[];
  registeredCustomersCount: number;
  range: AnalyticsRange;
  nowMs?: number;
}): AnalyticsSummary {
  const nowMs = params.nowMs ?? Date.now();
  const todayKey = new Date(nowMs).toISOString().slice(0, 10);
  const fiveMinAgo = nowMs - 5 * 60 * 1000;

  const visits = params.visits;
  const totalPageViews = visits.length;
  const uniqueVisitorSet = new Set(visits.map((v) => v.visitorId));
  const uniqueSessionSet = new Set(visits.map((v) => v.sessionId));
  const totalVisitors = uniqueSessionSet.size;
  const uniqueVisitors = uniqueVisitorSet.size;

  const todayVisits = visits.filter((v) => getDateKeyUtc(v.createdAt) === todayKey);
  const todayVisitors = new Set(todayVisits.map((v) => v.visitorId)).size;

  const liveVisitorIds = new Set<string>();
  for (const hb of Object.values(params.activeHeartbeats)) {
    if (hb.lastSeenAt >= fiveMinAgo) {
      liveVisitorIds.add(hb.visitorId);
    }
  }
  // Also count visits within the last 5 minutes in case heartbeat hasn't fired yet
  for (const v of visits) {
    const ts = Date.parse(v.createdAt);
    if (Number.isFinite(ts) && ts >= fiveMinAgo) {
      liveVisitorIds.add(v.visitorId);
    }
  }
  const liveActiveVisitors = liveVisitorIds.size;

  // Deduplicate session-level attributes so page refreshes don't skew device/browser/landing/source
  const sessionFirstVisit = new Map<string, VisitorEventRecord>();
  for (const v of visits) {
    const existing = sessionFirstVisit.get(v.sessionId);
    if (!existing || v.createdAt < existing.createdAt) {
      sessionFirstVisit.set(v.sessionId, v);
    }
  }
  const sessions = Array.from(sessionFirstVisit.values());

  const deviceCounts = new Map<string, number>();
  const browserCounts = new Map<string, number>();
  const osCounts = new Map<string, number>();
  const locationCounts = new Map<string, number>();
  const landingCounts = new Map<string, number>();
  const trafficCounts = new Map<string, number>();

  for (const s of sessions) {
    deviceCounts.set(s.device, (deviceCounts.get(s.device) ?? 0) + 1);
    browserCounts.set(s.browser, (browserCounts.get(s.browser) ?? 0) + 1);
    osCounts.set(s.os, (osCounts.get(s.os) ?? 0) + 1);
    locationCounts.set(s.location, (locationCounts.get(s.location) ?? 0) + 1);
    landingCounts.set(s.landingPage, (landingCounts.get(s.landingPage) ?? 0) + 1);
    trafficCounts.set(s.trafficSource, (trafficCounts.get(s.trafficSource) ?? 0) + 1);
  }

  const pageCounts = new Map<string, number>();
  for (const v of visits) {
    pageCounts.set(v.path, (pageCounts.get(v.path) ?? 0) + 1);
  }

  const referralCounts = new Map<string, number>();
  for (const src of REFERRAL_SOURCES) {
    referralCounts.set(src, 0);
  }
  for (const r of params.referrals) {
    referralCounts.set(r.source, (referralCounts.get(r.source) ?? 0) + 1);
  }
  const totalReferrals = params.referrals.length;
  const referralBreakdown: AnalyticsBreakdownItem[] = REFERRAL_SOURCES.map((src) => {
    const count = referralCounts.get(src) ?? 0;
    return {
      label: src,
      count,
      percentage: totalReferrals > 0 ? Math.round((count / totalReferrals) * 1000) / 10 : 0,
    };
  }).sort((a, b) => b.count - a.count);

  const totalEnquiries = params.enquiries.length;
  const convertedEnquiries = params.enquiries.filter((e) => e.status === 'CONVERTED').length;
  const conversionRate =
    uniqueVisitors > 0 ? Math.round((totalEnquiries / uniqueVisitors) * 1000) / 10 : 0;

  return {
    range: params.range,
    generatedAt: new Date(nowMs).toISOString(),
    totals: {
      totalVisitors,
      uniqueVisitors,
      todayVisitors,
      liveActiveVisitors,
      totalPageViews,
      totalEnquiries,
      convertedEnquiries,
      newCustomers: params.registeredCustomersCount,
      conversionRate,
      totalReferralResponses: totalReferrals,
    },
    series: buildTimeSeries(visits, params.range, nowMs),
    devices: toBreakdown(deviceCounts, sessions.length, 6),
    browsers: toBreakdown(browserCounts, sessions.length, 8),
    operatingSystems: toBreakdown(osCounts, sessions.length, 8),
    locations: toBreakdown(locationCounts, sessions.length, 10),
    landingPages: toBreakdown(landingCounts, sessions.length, 10),
    popularPages: toBreakdown(pageCounts, visits.length, 10),
    trafficSources: toBreakdown(trafficCounts, sessions.length, 10),
    referralSources: referralBreakdown,
    recentVisits: [...visits]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 40),
  };
}

/**
 * Escapes CSV cell values and neutralizes spreadsheet formula injection (=, +, -, @, tab, CR).
 */
export function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildCsv(headers: string[], rows: unknown[][]): string {
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const row of rows) {
    lines.push(row.map(escapeCsvCell).join(','));
  }
  return lines.join('\r\n');
}
