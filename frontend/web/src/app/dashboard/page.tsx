'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuthStore } from '@/stores/auth-store';
import api from '@/lib/api';
import { Card, CardContent, Badge, Button } from '@/components/ui';
import {
  GraduationCap,
  Users,
  Calendar,
  TrendingUp,
  ArrowRight,
  BookOpen,
  CreditCard,
  Clock,
  Plus,
} from 'lucide-react';

interface DashboardStats {
  classes: number;
  students: number;
  sessions: number;
  revenue?: number;
  enrolled?: number;
  upcoming?: number;
}

export default function DashboardPage() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState<DashboardStats>({ classes: 0, students: 0, sessions: 0 });

  useEffect(() => {
    // In production, fetch real stats from respective services
    // For now, placeholder data
    setStats({ classes: 12, students: 148, sessions: 36, revenue: 45200, enrolled: 5, upcoming: 3 });
  }, []);

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* ── Header ──────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-2 text-surface-950">
            {greeting()}, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-body-sm text-surface-500 mt-1">
            Here&apos;s what&apos;s happening with your {user?.role === 'student' ? 'learning' : 'organization'} today.
          </p>
        </div>
        {user?.role !== 'student' && (
          <Link href="/dashboard/classes/create">
            <Button size="md">
              <Plus className="h-4 w-4" /> New Class
            </Button>
          </Link>
        )}
      </div>

      {/* ── Stats Grid ──────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {user?.role === 'org_owner' && (
          <>
            <StatCard icon={GraduationCap} label="Total Classes" value={stats.classes} trend="+3 this month" />
            <StatCard icon={Users} label="Active Students" value={stats.students} trend="+12 this week" />
            <StatCard icon={Calendar} label="Sessions Held" value={stats.sessions} trend="8 this week" />
            <StatCard icon={TrendingUp} label="Revenue" value={`₹${stats.revenue?.toLocaleString()}`} trend="+18% MoM" />
          </>
        )}
        {user?.role === 'teacher' && (
          <>
            <StatCard icon={GraduationCap} label="My Classes" value={stats.classes} />
            <StatCard icon={Users} label="Total Students" value={stats.students} />
            <StatCard icon={Calendar} label="Sessions This Week" value={stats.sessions} />
            <StatCard icon={Clock} label="Upcoming" value={stats.upcoming || 0} />
          </>
        )}
        {user?.role === 'student' && (
          <>
            <StatCard icon={BookOpen} label="Enrolled Classes" value={stats.enrolled || 0} />
            <StatCard icon={Calendar} label="Upcoming Sessions" value={stats.upcoming || 0} />
            <StatCard icon={Clock} label="Hours Learned" value="24.5" />
            <StatCard icon={CreditCard} label="Active Plan" value="Pro" />
          </>
        )}
      </div>

      {/* ── Quick Actions ───────────────────────────── */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-heading-4 text-surface-900">Upcoming Sessions</h2>
              <Link href="/dashboard/sessions" className="text-body-sm font-medium text-brand-600 hover:text-brand-700 transition-colors flex items-center gap-1">
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="space-y-3">
              {[
                { title: 'Advanced Mathematics', time: 'Today, 2:00 PM', status: 'Starting soon' as const },
                { title: 'Physics Lab Session', time: 'Today, 4:30 PM', status: 'Scheduled' as const },
                { title: 'English Literature', time: 'Tomorrow, 10:00 AM', status: 'Scheduled' as const },
              ].map((session, i) => (
                <div key={i} className="flex items-center justify-between rounded-lg border border-surface-200 p-3.5 hover:bg-surface-50 transition-colors">
                  <div>
                    <p className="text-body-sm font-medium text-surface-900">{session.title}</p>
                    <p className="text-caption text-surface-500">{session.time}</p>
                  </div>
                  <Badge variant={session.status === 'Starting soon' ? 'warning' : 'default'}>
                    {session.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-heading-4 text-surface-900">Recent Activity</h2>
            </div>

            <div className="space-y-4">
              {[
                { text: 'New student enrolled in Advanced Mathematics', time: '2 hours ago' },
                { text: 'Physics Lab Session completed — 18 attended', time: '5 hours ago' },
                { text: 'Whiteboard recording saved for English class', time: 'Yesterday' },
                { text: 'Payment received — ₹2,999 for Pro plan', time: 'Yesterday' },
              ].map((activity, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-400" />
                  <div>
                    <p className="text-body-sm text-surface-700">{activity.text}</p>
                    <p className="text-caption text-surface-400">{activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/* ── Stat Card Sub-component ────────────────────── */
function StatCard({
  icon: Icon,
  label,
  value,
  trend,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
  trend?: string;
}) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50">
            <Icon className="h-5 w-5 text-brand-600" />
          </div>
        </div>
        <p className="text-heading-2 text-surface-950 font-bold">{value}</p>
        <p className="text-body-sm text-surface-500 mt-0.5">{label}</p>
        {trend && (
          <p className="text-caption text-success-600 font-medium mt-1.5">{trend}</p>
        )}
      </CardContent>
    </Card>
  );
}
