'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/auth-store';

interface RoleGuardProps {
  children: React.ReactNode;
  allowedRoles: Array<'org_owner' | 'teacher' | 'student'>;
  redirectTo?: string;
}

export function RoleGuard({ children, allowedRoles, redirectTo = '/dashboard' }: RoleGuardProps) {
  const { user, loading } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user && !allowedRoles.includes(user.role as any)) {
      router.replace(redirectTo);
    }
  }, [user, loading, allowedRoles, redirectTo, router]);

  // Show nothing while checking or if unauthorized
  if (loading || !user || !allowedRoles.includes(user.role as any)) {
    return null;
  }

  return <>{children}</>;
}
