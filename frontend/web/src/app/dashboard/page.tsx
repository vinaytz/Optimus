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
  Building2,
  UserPlus,
} from 'lucide-react';

interface DashboardStats {
  teachers?: number;
  classes?: number;
  students?: number;
  sessions?: number;
  revenue?: number;
  enrolled?: number;
  upcoming?: number;
  organizations?: number;
}

export default function DashboardPage() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState<DashboardStats>({});

  useEffect(() => {
    // Fetch role-specific stats
    loadStats();
  }, [user?.role]);

  const loadStats = async () => {
    // Placeholder - in production, fetch from respective services
    if (user?.role === 'org_owner') {
      setStats({ teachers: 8, classes: 12, students: 148, revenue: 45200 });
    } else if (user?.role === 'teacher') {
      setStats({ classes: 5, students: 67, sessions: 24, upcoming: 3 });
    } else {
      setStats({ organizations: 2, enrolled: 5, upcoming: 3 });
    }
  };

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  if (user?.role === 'org_owner') {
    return <OrgOwnerDashboard user={user} stats={stats} greeting={greeting()} />;
  }

  if (user?.role === 'teacher') {
    return <TeacherDashboard user={user} stats={stats} greeting={greeting()} />;
  }

  return <StudentDashboard user={user} stats={stats} greeting={greeting()} />;
}

/* ── Organization Owner Dashboard ────────────────── */
function OrgOwnerDashboard({ user, stats, greeting }: any) {
  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-2 text-surface-950">
            {greeting}, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-body-sm text-surface-500 mt-1">
            Manage your organization and teachers from here
          </p>
        </div>
        <Link href="/dashboard/teachers">
          <Button size="md">
            <UserPlus className="h-4 w-4" /> Invite Teacher
          </Button>
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} label="Teachers" value={stats.teachers || 0} trend="+2 this month" />
        <StatCard icon={GraduationCap} label="Total Classes" value={stats.classes || 0} trend="By all teachers" />
        <StatCard icon={Users} label="Active Students" value={stats.students || 0} trend="+12 this week" />
        <StatCard icon={TrendingUp} label="Revenue" value={`₹${stats.revenue?.toLocaleString() || 0}`} trend="+18% MoM" />
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-heading-4 text-surface-900">Quick Actions</h2>
            </div>
            <div className="space-y-3">
              <Link href="/dashboard/teachers">
                <div className="flex items-center justify-between rounded-lg border border-surface-200 p-4 hover:bg-surface-50 transition-colors cursor-pointer">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50">
                      <UserPlus className="h-5 w-5 text-brand-600" />
                    </div>
                    <div>
                      <p className="text-body-sm font-medium text-surface-900">Invite Teacher</p>
                      <p className="text-caption text-surface-500">Add teachers to your organization</p>
                    </div>
                  </div>
                  <ArrowRight className="h-5 w-5 text-surface-400" />
                </div>
              </Link>
              
              <Link href="/dashboard/organization">
                <div className="flex items-center justify-between rounded-lg border border-surface-200 p-4 hover:bg-surface-50 transition-colors cursor-pointer">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50">
                      <Building2 className="h-5 w-5 text-brand-600" />
                    </div>
                    <div>
                      <p className="text-body-sm font-medium text-surface-900">Manage Organization</p>
                      <p className="text-caption text-surface-500">Update settings and details</p>
                    </div>
                  </div>
                  <ArrowRight className="h-5 w-5 text-surface-400" />
                </div>
              </Link>

              <Link href="/dashboard/billing">
                <div className="flex items-center justify-between rounded-lg border border-surface-200 p-4 hover:bg-surface-50 transition-colors cursor-pointer">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50">
                      <TrendingUp className="h-5 w-5 text-brand-600" />
                    </div>
                    <div>
                      <p className="text-body-sm font-medium text-surface-900">View Revenue</p>
                      <p className="text-caption text-surface-500">Check billing and payments</p>
                    </div>
                  </div>
                  <ArrowRight className="h-5 w-5 text-surface-400" />
                </div>
              </Link>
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
                { text: 'New teacher "John Smith" joined', time: '2 hours ago' },
                { text: 'Teacher created "Advanced Math" class', time: '5 hours ago' },
                { text: 'Payment received — ₹5,999 for subscriptions', time: 'Yesterday' },
                { text: '12 new students subscribed', time: 'Yesterday' },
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

/* ── Teacher Dashboard ───────────────────────────── */
function TeacherDashboard({ user, stats, greeting }: any) {
  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-2 text-surface-950">
            {greeting}, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-body-sm text-surface-500 mt-1">
            Manage your classes and track student progress
          </p>
        </div>
        <Link href="/dashboard/classes/create">
          <Button size="md">
            <Plus className="h-4 w-4" /> Create Class
          </Button>
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={GraduationCap} label="My Classes" value={stats.classes || 0} />
        <StatCard icon={Users} label="Total Students" value={stats.students || 0} />
        <StatCard icon={Calendar} label="Sessions This Month" value={stats.sessions || 0} />
        <StatCard icon={Clock} label="Upcoming" value={stats.upcoming || 0} />
      </div>

      {/* Quick Actions */}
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
              <h2 className="text-heading-4 text-surface-900">My Classes</h2>
              <Link href="/dashboard/classes" className="text-body-sm font-medium text-brand-600 hover:text-brand-700 transition-colors flex items-center gap-1">
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="space-y-3">
              {[
                { name: 'Advanced Mathematics', students: 24, status: 'active' },
                { name: 'Physics Lab', students: 18, status: 'active' },
                { name: 'English Literature', students: 25, status: 'active' },
              ].map((cls, i) => (
                <div key={i} className="flex items-center justify-between rounded-lg border border-surface-200 p-3.5 hover:bg-surface-50 transition-colors">
                  <div>
                    <p className="text-body-sm font-medium text-surface-900">{cls.name}</p>
                    <p className="text-caption text-surface-500">{cls.students} students enrolled</p>
                  </div>
                  <Badge variant="success">{cls.status}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/* ── Student Dashboard ───────────────────────────── */
function StudentDashboard({ user, stats, greeting }: any) {
  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-2 text-surface-950">
            {greeting}, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-body-sm text-surface-500 mt-1">
            Your learning dashboard
          </p>
        </div>
        <Link href="/dashboard/organizations">
          <Button size="md">
            <Building2 className="h-4 w-4" /> Browse Organizations
          </Button>
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Building2} label="Subscribed Orgs" value={stats.organizations || 0} />
        <StatCard icon={BookOpen} label="Enrolled Classes" value={stats.enrolled || 0} />
        <StatCard icon={Calendar} label="Upcoming Sessions" value={stats.upcoming || 0} />
        <StatCard icon={Clock} label="Hours Learned" value="24.5" />
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-heading-4 text-surface-900">Upcoming Sessions</h2>
              <Link href="/dashboard/enrolled" className="text-body-sm font-medium text-brand-600 hover:text-brand-700 transition-colors flex items-center gap-1">
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="space-y-3">
              {stats.enrolled ? (
                [
                  { title: 'Advanced Mathematics', time: 'Today, 2:00 PM', org: 'ABC Academy' },
                  { title: 'Physics Lab Session', time: 'Today, 4:30 PM', org: 'Science Institute' },
                  { title: 'English Literature', time: 'Tomorrow, 10:00 AM', org: 'ABC Academy' },
                ].map((session, i) => (
                  <div key={i} className="flex items-center justify-between rounded-lg border border-surface-200 p-3.5 hover:bg-surface-50 transition-colors">
                    <div>
                      <p className="text-body-sm font-medium text-surface-900">{session.title}</p>
                      <p className="text-caption text-surface-500">{session.time} • {session.org}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <GraduationCap className="h-10 w-10 text-surface-300 mx-auto mb-3" />
                  <p className="text-body-sm text-surface-500 mb-4">
                    You haven&apos;t enrolled in any classes yet
                  </p>
                  <Link href="/dashboard/organizations">
                    <Button variant="outline" size="sm">
                      Browse Organizations
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-heading-4 text-surface-900">My Organizations</h2>
              <Link href="/dashboard/organizations" className="text-body-sm font-medium text-brand-600 hover:text-brand-700 transition-colors flex items-center gap-1">
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="space-y-3">
              {stats.organizations ? (
                [
                  { name: 'ABC Academy', classes: 3, students: 148 },
                  { name: 'Science Institute', classes: 2, students: 89 },
                ].map((org, i) => (
                  <div key={i} className="flex items-center justify-between rounded-lg border border-surface-200 p-3.5 hover:bg-surface-50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50">
                        <Building2 className="h-5 w-5 text-brand-600" />
                      </div>
                      <div>
                        <p className="text-body-sm font-medium text-surface-900">{org.name}</p>
                        <p className="text-caption text-surface-500">{org.classes} classes • {org.students} students</p>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <Building2 className="h-10 w-10 text-surface-300 mx-auto mb-3" />
                  <p className="text-body-sm text-surface-500 mb-4">
                    Subscribe to organizations to access their classes
                  </p>
                  <Link href="/dashboard/organizations">
                    <Button variant="outline" size="sm">
                      Browse Organizations
                    </Button>
                  </Link>
                </div>
              )}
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
