'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth-store';
import { useNotificationStore } from '@/stores/notification-store';
import { Avatar, Badge } from '@/components/ui';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui';
import {
  LayoutDashboard,
  GraduationCap,
  Building2,
  Users,
  CreditCard,
  Bell,
  Settings,
  LogOut,
  ChevronLeft,
  Menu,
  BookOpen,
  BarChart3,
  Calendar,
} from 'lucide-react';
import { useEffect, useState } from 'react';

/* ── Navigation Items by Role ────────────────────── */
const getNavItems = (role?: string) => {
  const base = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  ];

  if (role === 'org_owner') {
    return [
      ...base,
      { href: '/dashboard/organization', label: 'Organization', icon: Building2 },
      { href: '/dashboard/teachers', label: 'Teachers', icon: Users },
      { href: '/dashboard/classes', label: 'Classes', icon: GraduationCap },
      { href: '/dashboard/sessions', label: 'Sessions', icon: Calendar },
      { href: '/dashboard/billing', label: 'Billing & Revenue', icon: BarChart3 },
    ];
  }
  if (role === 'teacher') {
    return [
      ...base,
      { href: '/dashboard/classes', label: 'My Classes', icon: GraduationCap },
      { href: '/dashboard/sessions', label: 'Sessions', icon: Calendar },
      { href: '/dashboard/materials', label: 'Materials', icon: BookOpen },
    ];
  }
  // student
  return [
    ...base,
    { href: '/dashboard/classes', label: 'Browse Classes', icon: GraduationCap },
    { href: '/dashboard/enrolled', label: 'My Enrollment', icon: BookOpen },
    { href: '/dashboard/payments', label: 'Payments', icon: CreditCard },
  ];
};

export function DashboardSidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuthStore();
  const { unreadCount, fetchUnreadCount } = useNotificationStore();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = getNavItems(user?.role);

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, [fetchUnreadCount]);

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* ── Logo ──────────────────────────────────── */}
      <div className={cn('flex items-center gap-3 border-b border-surface-200 px-4 h-16', collapsed && 'justify-center px-2')}>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white font-bold text-body-sm">
          RC
        </div>
        {!collapsed && <span className="text-heading-4 font-bold text-surface-900 truncate">Classroom</span>}
      </div>

      {/* ── Nav links ─────────────────────────────── */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-body-sm font-medium transition-all duration-150',
                collapsed && 'justify-center px-2',
                isActive
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-surface-600 hover:bg-surface-50 hover:text-surface-900',
              )}
            >
              <item.icon className={cn('h-[18px] w-[18px] shrink-0', isActive ? 'text-brand-600' : 'text-surface-400')} />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* ── Bottom section ────────────────────────── */}
      <div className="border-t border-surface-200 p-3 space-y-1">
        <Link
          href="/dashboard/notifications"
          onClick={() => setMobileOpen(false)}
          className={cn(
            'flex items-center gap-3 rounded-lg px-3 py-2.5 text-body-sm font-medium text-surface-600 hover:bg-surface-50 transition-colors',
            collapsed && 'justify-center px-2',
          )}
        >
          <div className="relative">
            <Bell className="h-[18px] w-[18px] text-surface-400" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-danger-500 text-[10px] font-bold text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </div>
          {!collapsed && <span>Notifications</span>}
        </Link>

        <Link
          href="/dashboard/settings"
          onClick={() => setMobileOpen(false)}
          className={cn(
            'flex items-center gap-3 rounded-lg px-3 py-2.5 text-body-sm font-medium text-surface-600 hover:bg-surface-50 transition-colors',
            collapsed && 'justify-center px-2',
          )}
        >
          <Settings className="h-[18px] w-[18px] text-surface-400" />
          {!collapsed && <span>Settings</span>}
        </Link>
      </div>

      {/* ── User menu ─────────────────────────────── */}
      <div className="border-t border-surface-200 p-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className={cn(
                'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-surface-50 transition-colors',
                collapsed && 'justify-center px-2',
              )}
            >
              <Avatar src={user?.avatar} fallback={user?.name || 'U'} size="sm" />
              {!collapsed && (
                <div className="flex-1 truncate">
                  <p className="text-body-sm font-medium text-surface-900 truncate">{user?.name}</p>
                  <p className="text-caption text-surface-500 truncate">{user?.email}</p>
                </div>
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-56">
            <DropdownMenuLabel className="font-normal">
              <p className="text-body-sm font-medium">{user?.name}</p>
              <p className="text-caption text-surface-500">{user?.email}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/dashboard/settings">
                <Settings className="mr-2 h-4 w-4" /> Settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={logout} className="text-danger-600 focus:text-danger-600">
              <LogOut className="mr-2 h-4 w-4" /> Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setMobileOpen(true)}
        className="fixed left-4 top-4 z-40 rounded-lg border border-surface-200 bg-surface-0 p-2 shadow-sm lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5 text-surface-700" />
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-surface-950/40 backdrop-blur-sm lg:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* Mobile sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-64 bg-surface-0 border-r border-surface-200 transition-transform duration-200 lg:hidden',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {sidebarContent}
      </aside>

      {/* Desktop sidebar */}
      <aside
        className={cn(
          'hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 border-r border-surface-200 bg-surface-0 transition-all duration-200',
          collapsed ? 'lg:w-[72px]' : 'lg:w-64',
        )}
      >
        {sidebarContent}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-20 z-40 flex h-6 w-6 items-center justify-center rounded-full border border-surface-200 bg-surface-0 shadow-xs hover:bg-surface-50 transition-colors"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <ChevronLeft className={cn('h-3.5 w-3.5 text-surface-500 transition-transform', collapsed && 'rotate-180')} />
        </button>
      </aside>
    </>
  );
}
