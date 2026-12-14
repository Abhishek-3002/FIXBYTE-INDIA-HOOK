import { ShieldCheck, X } from 'lucide-react';

interface AnalyticsConsentBannerProps {
  visible: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

export function AnalyticsConsentBanner({
  visible,
  onAccept,
  onDecline,
}: AnalyticsConsentBannerProps) {
  if (!visible) return null;

  return (
    <aside
      role="region"
      aria-label="Privacy and analytics notice"
      data-testid="analytics-consent-banner"
      className="fixed bottom-16 md:bottom-4 left-3 right-3 sm:left-auto sm:right-5 sm:max-w-md z-40 bg-white border border-slate-200 rounded-2xl shadow-lg p-4 space-y-3"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-900">Privacy &amp; Visitor Analytics</p>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              FIXBYTE INDIA uses privacy-friendly first-party analytics (page visits, device type,
              and referral source) to improve our website. No ad trackers or third-party data
              selling.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDecline}
          aria-label="Decline analytics"
          className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          data-testid="consent-decline-btn"
          onClick={onDecline}
          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          Decline
        </button>
        <button
          type="button"
          data-testid="consent-accept-btn"
          onClick={onAccept}
          className="px-3.5 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 cursor-pointer"
        >
          Accept Analytics
        </button>
      </div>
    </aside>
  );
}
