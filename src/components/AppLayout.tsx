import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  Bookmark,
  CalendarDays,
  CheckSquare,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import type { UserNotificationRecord } from '../types/jevild';

export type NavSection =
  | 'dashboard'
  | 'discover'
  | 'safety-centre'
  | 'saved'
  | 'applications'
  | 'calendar'
  | 'analytics'
  | 'profile'
  | 'settings';

const NAV_ITEMS: { id: NavSection; label: string; Icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { id: 'discover', label: 'Discover', Icon: Compass },
  { id: 'safety-centre', label: 'Safety Centre', Icon: ShieldCheck },
  { id: 'saved', label: 'Saved', Icon: Bookmark },
  { id: 'applications', label: 'Applications', Icon: CheckSquare },
  { id: 'calendar', label: 'Calendar', Icon: CalendarDays },
  { id: 'analytics', label: 'Analytics', Icon: BarChart3 },
  { id: 'profile', label: 'Profile', Icon: User },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

export function AppLayout({
  activeSection,
  onNavigate,
  searchQuery,
  onSearchChange,
  userDisplayName,
  userEmail,
  notifications,
  onMarkNotificationRead,
  onSignOut,
  children,
}: {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  userDisplayName: string;
  userEmail: string;
  notifications: UserNotificationRecord[];
  onMarkNotificationRead: (id: string) => void;
  onSignOut: () => void;
  children: React.ReactNode;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const initials = userDisplayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'JV';

  const handleSelectNav = (id: NavSection) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[#FAFAFA] text-[#111111]">
      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#111111] text-white flex flex-col justify-between transition-transform duration-150 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="h-16 px-6 flex items-center justify-between border-b border-white/10">
            <button
              type="button"
              onClick={() => handleSelectNav('dashboard')}
              className="flex items-center gap-2.5 text-left focus:outline-none"
            >
              <Shield className="w-6 h-6 text-white shrink-0" />
              <span className="font-heading text-xl font-bold tracking-tight text-white whitespace-nowrap">
                Jevild
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 text-neutral-400 hover:text-white"
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-3 space-y-1" aria-label="Primary navigation">
            {NAV_ITEMS.map(({ id, label, Icon }) => {
              const active = activeSection === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelectNav(id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white/12 text-white'
                      : 'text-neutral-400 hover:text-white hover:bg-white/6'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-3 border-t border-white/10">
          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-neutral-400 hover:text-white hover:bg-white/6 transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 bg-white border-b border-neutral-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 flex-1 max-w-xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-neutral-700 hover:text-[#111111]"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search scans, saved roles, or companies..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-neutral-100 border border-neutral-200 rounded-lg text-[#111111] placeholder:text-neutral-500 focus:outline-none focus:bg-white focus:border-neutral-400"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Real Notifications Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative p-2 text-neutral-700 hover:text-[#111111] hover:bg-neutral-100 rounded-lg transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-neutral-200 rounded-xl shadow-lg z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-neutral-200 flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#111111]">
                      Alerts & Reminders
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-neutral-500 hover:text-[#111111]"
                    >
                      Close
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-neutral-100">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-xs text-neutral-500">
                        No alerts recorded yet. High-risk scan alerts will appear here when detected.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => onMarkNotificationRead(n.id)}
                          className={`w-full text-left p-3.5 hover:bg-neutral-50 transition-colors ${
                            n.read ? 'opacity-70' : 'bg-red-50/40'
                          }`}
                        >
                          <div className="text-xs font-semibold text-[#111111]">
                            {n.title}
                          </div>
                          <div className="text-xs text-neutral-600 mt-0.5 line-clamp-2">
                            {n.message}
                          </div>
                          {!n.read && (
                            <div className="text-[11px] font-medium text-red-700 mt-1">
                              Unread · Click to acknowledge
                            </div>
                          )}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleSelectNav('profile')}
              className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-lg hover:bg-neutral-100 transition-colors"
              title={userEmail}
            >
              <span className="w-8 h-8 rounded-full bg-[#111111] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                {initials}
              </span>
              <span className="hidden sm:inline text-sm font-medium text-[#111111] max-w-[140px] truncate">
                {userDisplayName}
              </span>
            </button>
          </div>
        </header>

        {/* Viewport Content */}
        <main className="flex-1 p-4 sm:p-8 max-w-[1280px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
