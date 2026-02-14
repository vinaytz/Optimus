'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { RoleGuard } from '@/components/auth/role-guard';
import { Card, CardContent, Button, Badge, Input, Spinner, Separator } from '@/components/ui';
import { Building2, Users, Mail, Plus, Trash2, Shield, Copy } from 'lucide-react';
import toast from 'react-hot-toast';

interface Org {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  members: { user: string; role: string; joinedAt: string }[];
  subscription?: { plan: string; status: string };
}

export default function OrganizationPage() {
  return (
    <RoleGuard allowedRoles={['org_owner']}>
      <OrganizationPageContent />
    </RoleGuard>
  );
}

function OrganizationPageContent() {
  const [org, setOrg] = useState<Org | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrg();
  }, []);

  const loadOrg = async () => {
    try {
      const { data } = await api.get('/api/organizations/mine');
      setOrg(data.data);
    } catch {
      setOrg(null);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner /></div>;

  if (!org) {
    return (
      <div className="space-y-6 animate-fade-in">
        <h1 className="text-heading-2 text-surface-950">Organization</h1>
        <Card>
          <CardContent className="py-16 text-center">
            <Building2 className="h-12 w-12 text-surface-300 mx-auto mb-4" />
            <h3 className="text-heading-4 text-surface-700 mb-1">No organization found</h3>
            <p className="text-body-sm text-surface-500 mb-6">You haven&apos;t created an organization yet.</p>
            <Button>
              <Plus className="h-4 w-4" /> Create Organization
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-heading-2 text-surface-950">Organization</h1>
        <p className="text-body-sm text-surface-500 mt-1">Manage your organization settings and members</p>
      </div>

      {/* Org Info */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-brand-50 shrink-0">
              <Building2 className="h-7 w-7 text-brand-600" />
            </div>
            <div className="flex-1">
              <h2 className="text-heading-3 text-surface-950">{org.name}</h2>
              <p className="text-body-sm text-surface-500 mt-0.5">{org.description || 'No description'}</p>
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="brand">{org.slug}</Badge>
                {org.subscription && (
                  <Badge variant={org.subscription.status === 'active' ? 'success' : 'default'}>
                    {org.subscription.plan} — {org.subscription.status}
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Members */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-surface-500" />
              <h3 className="text-heading-4 text-surface-900">Members</h3>
              <Badge variant="default">{org.members.length}</Badge>
            </div>
          </div>

          <div className="space-y-2">
            {org.members.map((member, i) => (
              <div key={i} className="flex items-center justify-between rounded-lg border border-surface-200 p-3.5">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-100 text-body-sm font-medium text-surface-600">
                    {member.role[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="text-body-sm font-medium text-surface-900">{member.user}</p>
                    <p className="text-caption text-surface-500">Joined {new Date(member.joinedAt).toLocaleDateString()}</p>
                  </div>
                </div>
                <Badge variant={member.role === 'owner' ? 'brand' : member.role === 'teacher' ? 'info' : 'default'}>
                  {member.role}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
