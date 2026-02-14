'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/auth-store';
import { Card, CardContent, Button, Badge, Input, Spinner } from '@/components/ui';
import { Calendar, Plus, Play, Clock, Users, Video } from 'lucide-react';
import type { ClassSession } from '@/types';
import toast from 'react-hot-toast';

export default function SessionsPage() {
  const { user } = useAuthStore();
  const [sessions, setSessions] = useState<ClassSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    try {
      const { data } = await api.get('/api/classes/sessions');
      setSessions(data.data?.sessions || data.data || []);
    } catch {
      setSessions([]);
    } finally {
      setLoading(false);
    }
  };

  const statusColor = (status: string): 'danger' | 'warning' | 'success' | 'default' => {
    switch (status) {
      case 'live': return 'danger';
      case 'scheduled': return 'warning';
      case 'completed': return 'success';
      default: return 'default';
    }
  };

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  const grouped = {
    live: sessions.filter((s) => s.status === 'live'),
    upcoming: sessions.filter((s) => s.status === 'scheduled'),
    completed: sessions.filter((s) => s.status === 'completed'),
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-2 text-surface-950">Sessions</h1>
          <p className="text-body-sm text-surface-500 mt-1">Manage and join class sessions</p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : sessions.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Calendar className="h-12 w-12 text-surface-300 mx-auto mb-4" />
            <h3 className="text-heading-4 text-surface-700 mb-1">No sessions yet</h3>
            <p className="text-body-sm text-surface-500">Sessions will appear once classes are scheduled.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {/* Live now */}
          {grouped.live.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-3">
                <div className="h-2 w-2 rounded-full bg-danger-500 animate-pulse" />
                <h2 className="text-heading-4 text-surface-900 font-semibold">Live Now</h2>
              </div>
              <div className="space-y-3">
                {grouped.live.map((s) => (
                  <SessionCard key={s.id} session={s} statusColor={statusColor} formatDate={formatDate} />
                ))}
              </div>
            </section>
          )}

          {/* Upcoming */}
          {grouped.upcoming.length > 0 && (
            <section>
              <h2 className="text-heading-4 text-surface-900 font-semibold mb-3">Upcoming</h2>
              <div className="space-y-3">
                {grouped.upcoming.map((s) => (
                  <SessionCard key={s.id} session={s} statusColor={statusColor} formatDate={formatDate} />
                ))}
              </div>
            </section>
          )}

          {/* Completed */}
          {grouped.completed.length > 0 && (
            <section>
              <h2 className="text-heading-4 text-surface-900 font-semibold mb-3">Completed</h2>
              <div className="space-y-3">
                {grouped.completed.map((s) => (
                  <SessionCard key={s.id} session={s} statusColor={statusColor} formatDate={formatDate} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

function SessionCard({
  session,
  statusColor,
  formatDate,
}: {
  session: ClassSession;
  statusColor: (s: string) => 'danger' | 'warning' | 'success' | 'default';
  formatDate: (d: string) => string;
}) {
  return (
    <Card className="hover:shadow-elevated transition-shadow">
      <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 shrink-0">
            <Video className="h-5 w-5 text-brand-600" />
          </div>
          <div>
            <p className="text-body-sm font-medium text-surface-900">{session.title}</p>
            <div className="flex items-center gap-3 text-caption text-surface-500 mt-0.5">
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" /> {formatDate(session.scheduledStart)}
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3 sm:ml-auto">
          <Badge variant={statusColor(session.status)}>
            {session.status === 'live' ? '● Live' : session.status}
          </Badge>
          {session.status === 'live' && (
            <Link href={`/classroom/${session.id}`}>
              <Button size="sm"><Play className="h-3.5 w-3.5" /> Join</Button>
            </Link>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
