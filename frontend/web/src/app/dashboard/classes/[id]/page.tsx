'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/auth-store';
import { Card, CardContent, Button, Badge, Spinner, Separator } from '@/components/ui';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui';
import { ArrowLeft, Users, Calendar, Play, Clock, BookOpen, Settings } from 'lucide-react';
import type { ClassItem, ClassSession } from '@/types';
import toast from 'react-hot-toast';

export default function ClassDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const [cls, setCls] = useState<ClassItem | null>(null);
  const [sessions, setSessions] = useState<ClassSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadClass();
  }, [params.id]);

  const loadClass = async () => {
    try {
      const [classRes, sessionsRes] = await Promise.all([
        api.get(`/api/classes/classes/${params.id}`),
        api.get(`/api/classes/sessions/class/${params.id}`).catch(() => ({ data: { data: [] } })),
      ]);
      setCls(classRes.data.data);
      setSessions(sessionsRes.data.data?.sessions || sessionsRes.data.data || []);
    } catch {
      toast.error('Failed to load class');
    } finally {
      setLoading(false);
    }
  };

  const startSession = async () => {
    try {
      const { data } = await api.post(`/api/classes/sessions/${sessions[0]?.id}/start`);
      const session = data.data;
      router.push(`/classroom/${session.id || session._id}`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to start session');
    }
  };

  const joinSession = (sessionId: string) => {
    router.push(`/classroom/${sessionId}`);
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  if (!cls) return <div className="text-center py-20 text-surface-500">Class not found</div>;

  const liveSession = sessions.find((s) => s.status === 'live');
  const upcomingSessions = sessions.filter((s) => s.status === 'scheduled');

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Back + Header */}
      <div className="flex items-start gap-3">
        <Link href="/dashboard/classes" className="mt-1 rounded-lg p-2 hover:bg-surface-100 transition-colors">
          <ArrowLeft className="h-5 w-5 text-surface-600" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-heading-2 text-surface-950">{cls.title}</h1>
            <Badge variant={cls.status === 'active' ? 'success' : 'default'}>{cls.status}</Badge>
          </div>
          {cls.subject && <p className="text-body-sm text-surface-500 mt-1">{cls.subject}</p>}
        </div>
        {liveSession && (
          <Button onClick={() => joinSession(liveSession.id)} className="shrink-0">
            <Play className="h-4 w-4" /> Join Live
          </Button>
        )}
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <MiniStat icon={Users} label="Enrolled" value={cls.stats?.enrolledCount || 0} />
        <MiniStat icon={Calendar} label="Sessions" value={cls.stats?.sessionsCompleted || 0} />
        <MiniStat icon={Clock} label="Schedule" value={cls.schedule?.startTime || '-'} />
        <MiniStat icon={BookOpen} label="Max Students" value={cls.settings?.maxStudents || '-'} />
      </div>

      {/* Tabs */}
      <Tabs defaultValue="sessions">
        <TabsList>
          <TabsTrigger value="sessions">Sessions</TabsTrigger>
          <TabsTrigger value="details">Details</TabsTrigger>
          {user?.role !== 'student' && <TabsTrigger value="settings">Settings</TabsTrigger>}
        </TabsList>

        <TabsContent value="sessions">
          <div className="space-y-3">
            {sessions.length === 0 ? (
              <Card><CardContent className="py-12 text-center text-surface-500">No sessions yet</CardContent></Card>
            ) : (
              sessions.map((session) => (
                <Card key={session.id} className="hover:shadow-elevated transition-shadow">
                  <CardContent className="p-4 flex items-center justify-between">
                    <div>
                      <p className="text-body-sm font-medium text-surface-900">{session.title}</p>
                      <p className="text-caption text-surface-500">
                        {new Date(session.scheduledStart).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant={
                        session.status === 'live' ? 'danger' :
                        session.status === 'scheduled' ? 'warning' :
                        session.status === 'completed' ? 'success' : 'default'
                      }>
                        {session.status === 'live' ? '● Live' : session.status}
                      </Badge>
                      {session.status === 'live' && (
                        <Button size="sm" onClick={() => joinSession(session.id)}>Join</Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="details">
          <Card>
            <CardContent className="p-6 space-y-4">
              <div>
                <p className="text-caption font-medium text-surface-500 uppercase">Description</p>
                <p className="text-body-sm text-surface-700 mt-1">{cls.description || 'No description provided.'}</p>
              </div>
              <Separator />
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-caption font-medium text-surface-500 uppercase">Category</p>
                  <p className="text-body-sm text-surface-700 mt-1">{cls.category || '-'}</p>
                </div>
                <div>
                  <p className="text-caption font-medium text-surface-500 uppercase">Teacher</p>
                  <p className="text-body-sm text-surface-700 mt-1">{cls.teacherName || '-'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {user?.role !== 'student' && (
          <TabsContent value="settings">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-3 text-surface-500">
                  <Settings className="h-5 w-5" />
                  <p className="text-body-sm">Class settings and configuration will be available here.</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}

function MiniStat({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string | number }) {
  return (
    <Card>
      <CardContent className="p-4 flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-100">
          <Icon className="h-4 w-4 text-surface-500" />
        </div>
        <div>
          <p className="text-heading-4 text-surface-900 font-semibold">{value}</p>
          <p className="text-caption text-surface-500">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}
