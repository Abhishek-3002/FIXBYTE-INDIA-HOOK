import {
  Bell,
  ClipboardList,
  Headphones,
  Home,
  LayoutGrid,
  LogIn,
  UserCircle2,
} from 'lucide-react';
import type { AppSection } from '../types/fixbyte.ts';

interface TopBarProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  unreadNotifications: number;
  userEmail: string | null;
  userDisplayName: string | null;
  activeOrdersCount: number;
  onOpenAccount: () => void;
}

const DESKTOP_NAV: { id: AppSection; label: string }[] = [
  { id: 'dashboard', label: 'Home' },
  { id: 'services', label: 'Services' },
  { id: 'orders', label: 'My Projects' },
  { id: 'payments', label: 'Payments' },
  { id: 'maya', label: 'Maya Help' },
  { id: 'support', label: 'Support' },
];

export function TopBar({
  activeSection,
  onNavigate,
  unreadNotifications,
  userEmail,
  userDisplayName,
  activeOrdersCount,
  onOpenAccount,
}: TopBarProps) {
  const shortName =
    (userDisplayName?.trim().split(/\s+/)[0] || userEmail?.split('@')[0] || 'Profile').slice(0, 14);

  return (
    <>
      <header className="sticky top-0 z-40 h-14 md:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sm:gap-6">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="text-lg md:text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 cursor-pointer"
          >
            FIXBYTE <span className="text-blue-700">INDIA</span>
          </button>

          {/* Zone 2: Clean single-line customer navigation links (NO Admin Desk) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            {DESKTOP_NAV.map((item) => {
              const isActive =
                activeSection === item.id ||
                (item.id === 'services' && activeSection === 'book');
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

          {/* Zone 3: Top-Right Customer Login / Register & Profile / Order Status Hub */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              data-testid="topbar-account-btn"
              onClick={onOpenAccount}
              className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                userEmail
                  ? 'bg-slate-900 text-white hover:bg-slate-800'
                  : 'bg-blue-700 text-white hover:bg-blue-800'
              }`}
            >
              {userEmail ? (
                <>
                  <UserCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{shortName}</span>
                  {activeOrdersCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-md bg-blue-600 text-[10px] font-mono font-bold tabular-nums">
                      {activeOrdersCount}
                    </span>
                  )}
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Login / Register</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar (56px height; 5 customer-only tabs: Home, Services, My Projects, Support, Account) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 items-center"
      >
        {(
          [
            { id: 'dashboard', label: 'Home', icon: Home },
            { id: 'services', label: 'Services', icon: LayoutGrid },
            { id: 'orders', label: 'My Projects', icon: ClipboardList },
            { id: 'support', label: 'Support', icon: unreadNotifications > 0 ? Bell : Headphones },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const isActive =
            activeSection === tab.id || (tab.id === 'services' && activeSection === 'book');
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

        <button
          type="button"
          onClick={onOpenAccount}
          className="flex flex-col items-center justify-center h-full min-h-[44px] gap-0.5 text-slate-500 hover:text-blue-700 transition-colors cursor-pointer"
        >
          <UserCircle2 className="w-5 h-5" aria-hidden="true" />
          <span className="text-[11px] leading-none whitespace-nowrap">Account</span>
        </button>
      </nav>
    </>
  );
}
