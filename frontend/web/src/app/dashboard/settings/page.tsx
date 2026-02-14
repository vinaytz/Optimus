'use client';

import { useState } from 'react';
import { useAuthStore } from '@/stores/auth-store';
import { Card, CardContent, CardHeader, CardTitle, Button, Input, Separator, Badge } from '@/components/ui';
import { User, Lock, Shield, Mail } from 'lucide-react';
import api from '@/lib/api';
import toast from 'react-hot-toast';

export default function SettingsPage() {
  const { user, fetchProfile } = useAuthStore();

  const [profileForm, setProfileForm] = useState({ name: user?.name || '' });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api.put('/api/auth/profile', { name: profileForm.name });
      await fetchProfile();
      toast.success('Profile updated');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    setSavingPassword(true);
    try {
      await api.post('/api/auth/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      toast.success('Password changed successfully');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-heading-2 text-surface-950">Settings</h1>
        <p className="text-body-sm text-surface-500 mt-1">Manage your account preferences</p>
      </div>

      {/* Profile */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <User className="h-5 w-5 text-surface-500" />
            <CardTitle>Profile</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveProfile} className="space-y-4">
            <div className="flex items-center gap-4 p-3 rounded-lg bg-surface-50 border border-surface-200">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-heading-4 font-bold text-brand-600">
                {user?.name?.[0]?.toUpperCase() || '?'}
              </div>
              <div>
                <p className="text-body font-medium text-surface-900">{user?.name}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <p className="text-caption text-surface-500">{user?.email}</p>
                  <Badge variant="brand">{user?.role?.replace('_', ' ')}</Badge>
                </div>
              </div>
            </div>

            <Input
              label="Full Name"
              value={profileForm.name}
              onChange={(e) => setProfileForm({ name: e.target.value })}
              required
            />

            <div className="flex justify-end">
              <Button type="submit" loading={savingProfile}>Save Changes</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Password */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-surface-500" />
            <CardTitle>Change Password</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={changePassword} className="space-y-4">
            <Input
              label="Current Password"
              type="password"
              value={passwordForm.currentPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
              required
            />
            <Input
              label="New Password"
              type="password"
              value={passwordForm.newPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
              hint="Minimum 8 characters"
              required
            />
            <Input
              label="Confirm New Password"
              type="password"
              value={passwordForm.confirmPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
              required
            />

            <div className="flex justify-end">
              <Button type="submit" loading={savingPassword}>Change Password</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Account info */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-surface-500" />
            <CardTitle>Account</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between rounded-lg border border-surface-200 p-3.5">
            <div>
              <p className="text-body-sm font-medium text-surface-900">Email Verified</p>
              <p className="text-caption text-surface-500">{user?.email}</p>
            </div>
            <Badge variant={user?.isVerified ? 'success' : 'warning'}>
              {user?.isVerified ? 'Verified' : 'Not verified'}
            </Badge>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-surface-200 p-3.5">
            <div>
              <p className="text-body-sm font-medium text-surface-900">Account Role</p>
              <p className="text-caption text-surface-500">Your access level in the platform</p>
            </div>
            <Badge variant="brand">{user?.role?.replace('_', ' ')}</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
