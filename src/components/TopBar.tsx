import {
  Bell,
  Calculator,
  ClipboardList,
  CreditCard,
  Headphones,
  MessageSquareText,
  Send,
} from 'lucide-react';
import type { AppSection } from '../types/fixbyte.ts';

interface TopBarProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  unreadNotifications: number;
}

const DESKTOP_NAV: { id: AppSection; label: string }[] = [
  { id: 'home', label: 'Services' },
  { id: 'book', label: 'Book' },
  { id: 'orders', label: 'My Orders' },
  { id: 'payments', label: 'Payments' },
  { id: 'support', label: 'Support' },
  { id: 'admin', label: 'Admin Desk' },
];

export function TopBar({ activeSection, onNavigate, unreadNotifications }: TopBarProps) {
  return (
    <>
      <header className="sticky top-0 z-40 h-14 md:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="text-lg md:text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 cursor-pointer"
          >
            FIXBYTE <span className="text-blue-700">INDIA</span>
          </button>

          {/* Zone 2: Clean single-line text navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            {DESKTOP_NAV.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 ${
                    isActive
                      ? 'text-blue-700 font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {item.id === 'support' && unreadNotifications > 0 && (
                    <span className="ml-1 text-xs font-mono font-semibold text-blue-700 tabular-nums">
                      ({unreadNotifications})
                    </span>
                  )}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-[21px] h-0.5 bg-blue-700"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action button */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('maya')}
              aria-current={activeSection === 'maya' ? 'page' : undefined}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                activeSection === 'maya'
                  ? 'bg-slate-900 text-white'
                  : 'bg-blue-700 text-white hover:bg-blue-800'
              }`}
            >
              <MessageSquareText className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Maya Help</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar (56px height; total sticky <= 112px / 13.2% of 844px) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 items-center"
      >
        {(
          [
            { id: 'home', label: 'Pricing', icon: Calculator },
            { id: 'book', label: 'Book', icon: Send },
            { id: 'orders', label: 'Orders', icon: ClipboardList },
            { id: 'payments', label: 'Payments', icon: CreditCard },
            { id: 'support', label: 'Support', icon: unreadNotifications > 0 ? Bell : Headphones },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center h-full min-h-[44px] gap-0.5 transition-colors cursor-pointer ${
                isActive ? 'text-blue-700 font-semibold' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" aria-hidden="true" />
                {tab.id === 'support' && unreadNotifications > 0 && (
                  <span className="sr-only">{unreadNotifications} unread notifications</span>
                )}
              </div>
              <span className="text-[11px] leading-none whitespace-nowrap">
                {tab.label}
                {tab.id === 'support' && unreadNotifications > 0 ? ` (${unreadNotifications})` : ''}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
