'use client';

import { AuthGuard } from '@/components/auth/auth-guard';
import { DashboardSidebar } from '@/components/layouts/sidebar';
import { useAuthStore } from '@/stores/auth-store';

export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <DashboardShellInner>{children}</DashboardShellInner>
    </AuthGuard>
  );
}

function DashboardShellInner({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-surface-50">
      <DashboardSidebar />
      {/* Main content — offset by sidebar width */}
      <main className="lg:pl-64 min-h-screen transition-all duration-200">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 pt-16 lg:pt-6">
          {children}
        </div>
      </main>
    </div>
  );
}
