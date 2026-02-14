'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { RoleGuard } from '@/components/auth/role-guard';
import { Card, CardContent, Button, Badge, Input, Spinner } from '@/components/ui';
import { Building2, Search, Users, GraduationCap, Check, Plus } from 'lucide-react';
import toast from 'react-hot-toast';

interface Organization {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  stats?: {
    teacherCount: number;
    classCount: number;
    studentCount: number;
  };
  isSubscribed?: boolean;
}

export default function OrganizationsPage() {
  return (
    <RoleGuard allowedRoles={['student']}>
      <OrganizationsPageContent />
    </RoleGuard>
  );
}

function OrganizationsPageContent() {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [subscribedOrgs, setSubscribedOrgs] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadOrganizations();
  }, []);

  const loadOrganizations = async () => {
    try {
      // Fetch all organizations
      const { data } = await api.get('/api/organizations');
      const orgs = data.data || [];
      
      // Fetch user's subscriptions
      const { data: userData } = await api.get('/api/auth/me');
      const subscribedIds = (userData.data?.subscribedOrganizations || []) as string[];
      const subscribed = new Set<string>(subscribedIds);
      
      setOrganizations(orgs);
      setSubscribedOrgs(subscribed);
    } catch (error) {
      console.error('Failed to load organizations:', error);
      setOrganizations([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubscribe = async (orgId: string, orgName: string) => {
    try {
      // Call payment service to create subscription
      await api.post(`/api/payments/subscribe`, { organizationId: orgId });
      
      // Update local state
      setSubscribedOrgs(prev => new Set([...prev, orgId]));
      toast.success(`Subscribed to ${orgName}!`);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to subscribe');
    }
  };

  const handleUnsubscribe = async (orgId: string, orgName: string) => {
    try {
      await api.post(`/api/payments/unsubscribe`, { organizationId: orgId });
      
      setSubscribedOrgs(prev => {
        const updated = new Set(prev);
        updated.delete(orgId);
        return updated;
      });
      toast.success(`Unsubscribed from ${orgName}`);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to unsubscribe');
    }
  };

  const filtered = organizations.filter(org =>
    org.name.toLowerCase().includes(search.toLowerCase()) ||
    org.description?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-heading-2 text-surface-950">Browse Organizations</h1>
        <p className="text-body-sm text-surface-500 mt-1">
          Subscribe to organizations to access their classes and content
        </p>
      </div>

      {/* Search */}
      <Input
        placeholder="Search organizations..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        leftIcon={<Search className="h-4 w-4" />}
      />

      {/* My Subscriptions */}
      {subscribedOrgs.size > 0 && (
        <div>
          <h2 className="text-heading-4 text-surface-900 mb-4 flex items-center gap-2">
            <Check className="h-5 w-5 text-success-600" />
            My Subscriptions ({subscribedOrgs.size})
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered
              .filter(org => subscribedOrgs.has(org._id))
              .map(org => (
                <OrganizationCard
                  key={org._id}
                  organization={org}
                  isSubscribed={true}
                  onSubscribe={handleSubscribe}
                  onUnsubscribe={handleUnsubscribe}
                />
              ))}
          </div>
        </div>
      )}

      {/* All Organizations */}
      <div>
        <h2 className="text-heading-4 text-surface-900 mb-4">
          {subscribedOrgs.size > 0 ? 'Other Organizations' : 'All Organizations'}
        </h2>
        {loading ? (
          <div className="flex justify-center py-16">
            <Spinner />
          </div>
        ) : filtered.filter(org => !subscribedOrgs.has(org._id)).length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center">
              <Building2 className="h-12 w-12 text-surface-300 mx-auto mb-4" />
              <h3 className="text-heading-4 text-surface-700 mb-1">No organizations found</h3>
              <p className="text-body-sm text-surface-500">
                {search ? 'Try a different search term' : 'Check back later for new organizations'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered
              .filter(org => !subscribedOrgs.has(org._id))
              .map(org => (
                <OrganizationCard
                  key={org._id}
                  organization={org}
                  isSubscribed={false}
                  onSubscribe={handleSubscribe}
                  onUnsubscribe={handleUnsubscribe}
                />
              ))}
          </div>
        )}
      </div>
    </div>
  );
}

function OrganizationCard({
  organization,
  isSubscribed,
  onSubscribe,
  onUnsubscribe,
}: {
  organization: Organization;
  isSubscribed: boolean;
  onSubscribe: (id: string, name: string) => void;
  onUnsubscribe: (id: string, name: string) => void;
}) {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    try {
      if (isSubscribed) {
        await onUnsubscribe(organization._id, organization.name);
      } else {
        await onSubscribe(organization._id, organization.name);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className={`group hover:shadow-elevated transition-all duration-200 ${isSubscribed ? 'border-success-200 bg-success-50/30' : ''}`}>
      <CardContent className="p-5">
        {/* Org Icon */}
        <div className={`flex h-12 w-12 items-center justify-center rounded-xl mb-4 ${isSubscribed ? 'bg-success-100' : 'bg-brand-50'}`}>
          <Building2 className={`h-6 w-6 ${isSubscribed ? 'text-success-600' : 'text-brand-600'}`} />
        </div>

        {/* Org Info */}
        <div className="mb-4">
          <div className="flex items-start justify-between gap-2 mb-1">
            <h3 className="text-body font-semibold text-surface-900 line-clamp-1">
              {organization.name}
            </h3>
            {isSubscribed && (
              <Badge variant="success" className="shrink-0">
                <Check className="h-3 w-3" /> Subscribed
              </Badge>
            )}
          </div>
          <p className="text-caption text-surface-500 line-clamp-2 mb-3">
            {organization.description || 'No description available'}
          </p>
          <div className="flex items-center gap-4 text-caption text-surface-400">
            <span className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              {organization.stats?.teacherCount || 0} teachers
            </span>
            <span className="flex items-center gap-1">
              <GraduationCap className="h-3.5 w-3.5" />
              {organization.stats?.classCount || 0} classes
            </span>
          </div>
        </div>

        {/* Action Button */}
        <Button
          variant={isSubscribed ? 'outline' : 'primary'}
          className="w-full"
          onClick={handleClick}
          loading={loading}
        >
          {isSubscribed ? 'Unsubscribe' : <><Plus className="h-4 w-4" /> Subscribe</>}
        </Button>
      </CardContent>
    </Card>
  );
}
