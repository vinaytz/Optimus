'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/auth-store';
import { Card, CardContent, Button, Badge, Input, Spinner } from '@/components/ui';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui';
import { Plus, Search, Users, Calendar, GraduationCap, ArrowRight } from 'lucide-react';
import type { ClassItem } from '@/types';

export default function ClassesPage() {
  const { user } = useAuthStore();
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadClasses();
  }, []);

  const loadClasses = async () => {
    try {
      const { data } = await api.get('/api/classes/classes');
      setClasses(data.data?.classes || data.data || []);
    } catch {
      // If service is down, show empty
      setClasses([]);
    } finally {
      setLoading(false);
    }
  };

  const filtered = classes.filter(
    (c) =>
      c.title?.toLowerCase().includes(search.toLowerCase()) ||
      c.subject?.toLowerCase().includes(search.toLowerCase()),
  );

  const statusColor = (s: string) => {
    switch (s) {
      case 'active': return 'success';
      case 'draft': return 'default';
      case 'completed': return 'info';
      case 'archived': return 'default';
      default: return 'default' as const;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-2 text-surface-950">Classes</h1>
          <p className="text-body-sm text-surface-500 mt-1">
            {user?.role === 'student' ? 'Browse and enroll in classes' : 'Manage your classes and schedules'}
          </p>
        </div>
        {user?.role !== 'student' && (
          <Link href="/dashboard/classes/create">
            <Button>
              <Plus className="h-4 w-4" /> Create Class
            </Button>
          </Link>
        )}
      </div>

      {/* Search */}
      <Input
        placeholder="Search classes by name or subject..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        leftIcon={<Search className="h-4 w-4" />}
      />

      {/* Tabs */}
      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="active">Active</TabsTrigger>
          <TabsTrigger value="draft">Draft</TabsTrigger>
          <TabsTrigger value="completed">Completed</TabsTrigger>
        </TabsList>

        {['all', 'active', 'draft', 'completed'].map((tab) => (
          <TabsContent key={tab} value={tab}>
            {loading ? (
              <div className="flex justify-center py-16"><Spinner /></div>
            ) : (
              <ClassGrid
                classes={tab === 'all' ? filtered : filtered.filter((c) => c.status === tab)}
                role={user?.role}
              />
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

function ClassGrid({ classes, role }: { classes: ClassItem[]; role?: string }) {
  const statusColor = (s: string) => {
    switch (s) {
      case 'active': return 'success';
      case 'draft': return 'default';
      case 'completed': return 'info';
      case 'archived': return 'default';
      default: return 'default' as const;
    }
  };

  if (classes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <GraduationCap className="h-12 w-12 text-surface-300 mb-4" />
        <h3 className="text-heading-4 text-surface-700 mb-1">No classes found</h3>
        <p className="text-body-sm text-surface-500">
          {role !== 'student' ? 'Create your first class to get started.' : 'Check back soon for new classes.'}
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {classes.map((cls) => (
        <Link key={cls.id} href={`/dashboard/classes/${cls.id}`}>
          <Card className="group hover:shadow-elevated hover:border-surface-300 transition-all duration-200 h-full">
            {/* Thumbnail placeholder */}
            <div className="h-36 rounded-t-xl bg-gradient-to-br from-brand-50 to-brand-100 flex items-center justify-center">
              <GraduationCap className="h-10 w-10 text-brand-300" />
            </div>
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-2 mb-2">
                <h3 className="text-body font-semibold text-surface-900 group-hover:text-brand-600 transition-colors line-clamp-1">
                  {cls.title}
                </h3>
                <Badge variant={statusColor(cls.status) as any} className="shrink-0">
                  {cls.status}
                </Badge>
              </div>
              {cls.subject && (
                <p className="text-caption text-surface-500 mb-3">{cls.subject}</p>
              )}
              <div className="flex items-center gap-4 text-caption text-surface-400">
                <span className="flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" />
                  {cls.stats?.enrolledCount || 0}/{cls.settings?.maxStudents || '∞'}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  {cls.stats?.sessionsCompleted || 0} sessions
                </span>
              </div>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}
