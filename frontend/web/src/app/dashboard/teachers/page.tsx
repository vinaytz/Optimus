'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { RoleGuard } from '@/components/auth/role-guard';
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
  return (
    <RoleGuard allowedRoles={['org_owner']}>
      <TeachersPageContent />
    </RoleGuard>
  );
}

function TeachersPageContent() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [invitePassword, setInvitePassword] = useState('');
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
    if (!inviteName || !inviteEmail || !invitePassword) {
      toast.error('Please fill all fields');
      return;
    }
    if (invitePassword.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    setInviting(true);
    try {
      const { data } = await api.post('/api/auth/invite-teacher', { 
        name: inviteName,
        email: inviteEmail,
        password: invitePassword
      });
      toast.success(`Teacher ${inviteName} created successfully!`);
      setInviteName('');
      setInviteEmail('');
      setInvitePassword('');
      setShowInvite(false);
      loadTeachers(); // Reload the list
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create teacher');
    } finally {
      setInviting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-2 text-surface-950">Teachers</h1>
          <p className="text-body-sm text-surface-500 mt-1">Create and manage teachers in your organization</p>
        </div>
        <Button onClick={() => setShowInvite(!showInvite)}>
          <UserPlus className="h-4 w-4" /> Create Teacher
        </Button>
      </div>

      {/* Invite form */}
      {showInvite && (
        <Card className="border-brand-200 bg-brand-50/30">
          <CardContent className="p-5">
            <h3 className="text-heading-4 text-surface-900 mb-4">Create New Teacher Account</h3>
            <form onSubmit={inviteTeacher} className="space-y-4">
              <Input
                label="Full Name"
                placeholder="John Doe"
                type="text"
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                leftIcon={<UserPlus className="h-4 w-4" />}
                required
              />
              <Input
                label="Email"
                placeholder="teacher@example.com"
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                leftIcon={<Mail className="h-4 w-4" />}
                required
              />
              <Input
                label="Password"
                placeholder="Minimum 8 characters"
                type="password"
                value={invitePassword}
                onChange={(e) => setInvitePassword(e.target.value)}
                leftIcon={<Shield className="h-4 w-4" />}
                hint="Teacher will use this to login"
                required
              />
              <div className="flex gap-3">
                <Button type="submit" loading={inviting} className="flex-1">
                  Create Teacher
                </Button>
                <Button type="button" variant="outline" onClick={() => setShowInvite(false)}>
                  Cancel
                </Button>
              </div>
            </form>
            <p className="text-caption text-surface-500 mt-3">
              The teacher can login immediately with the provided email and password. They'll be able to create and manage classes in your organization.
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
