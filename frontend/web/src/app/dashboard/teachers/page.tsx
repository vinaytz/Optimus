'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { Card, CardContent, Button, Badge, Input, Spinner, Separator } from '@/components/ui';
import { UserPlus, Mail, Shield, Trash2, Users, Copy, CheckCheck } from 'lucide-react';
import toast from 'react-hot-toast';

interface Teacher {
  _id: string;
  name: string;
  email: string;
  status: string;
  joinedAt?: string;
}

export default function TeachersPage() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviting, setInviting] = useState(false);
  const [showInvite, setShowInvite] = useState(false);

  useEffect(() => {
    loadTeachers();
  }, []);

  const loadTeachers = async () => {
    try {
      const { data } = await api.get('/api/organizations/mine');
      const members = data.data?.members || [];
      setTeachers(
        members.filter((m: any) => m.role === 'teacher').map((m: any, i: number) => ({
          _id: m.user || `teacher-${i}`,
          name: m.name || 'Teacher',
          email: m.email || '-',
          status: 'active',
          joinedAt: m.joinedAt,
        })),
      );
    } catch {
      setTeachers([]);
    } finally {
      setLoading(false);
    }
  };

  const inviteTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail) return;
    setInviting(true);
    try {
      await api.post('/api/auth/invite-teacher', { email: inviteEmail });
      toast.success(`Invitation sent to ${inviteEmail}`);
      setInviteEmail('');
      setShowInvite(false);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to send invite');
    } finally {
      setInviting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-2 text-surface-950">Teachers</h1>
          <p className="text-body-sm text-surface-500 mt-1">Manage teachers in your organization</p>
        </div>
        <Button onClick={() => setShowInvite(!showInvite)}>
          <UserPlus className="h-4 w-4" /> Invite Teacher
        </Button>
      </div>

      {/* Invite form */}
      {showInvite && (
        <Card className="border-brand-200 bg-brand-50/30">
          <CardContent className="p-5">
            <form onSubmit={inviteTeacher} className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <Input
                  placeholder="teacher@example.com"
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  leftIcon={<Mail className="h-4 w-4" />}
                  required
                />
              </div>
              <Button type="submit" loading={inviting} className="shrink-0">
                Send Invite
              </Button>
            </form>
            <p className="text-caption text-surface-500 mt-2">
              An email with registration instructions will be sent to the teacher.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Teacher list */}
      {loading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : teachers.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Users className="h-12 w-12 text-surface-300 mx-auto mb-4" />
            <h3 className="text-heading-4 text-surface-700 mb-1">No teachers yet</h3>
            <p className="text-body-sm text-surface-500">Invite your first teacher to get started.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {teachers.map((teacher) => (
            <Card key={teacher._id} className="hover:shadow-elevated transition-shadow">
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-50 text-body-sm font-semibold text-brand-600">
                    {teacher.name[0]?.toUpperCase() || 'T'}
                  </div>
                  <div>
                    <p className="text-body-sm font-medium text-surface-900">{teacher.name}</p>
                    <p className="text-caption text-surface-500">{teacher.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant={teacher.status === 'active' ? 'success' : 'warning'}>
                    {teacher.status}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
