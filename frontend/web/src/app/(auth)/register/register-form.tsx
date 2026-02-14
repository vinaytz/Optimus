'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/stores/auth-store';
import { Button, Input, Separator } from '@/components/ui';
import { User, Mail, Lock, Eye, EyeOff, Building2, GraduationCap } from 'lucide-react';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';

type RoleOption = 'org_owner' | 'student';

export function RegisterForm() {
  const router = useRouter();
  const { register } = useAuthStore();
  const [role, setRole] = useState<RoleOption>('student');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) { setError('Password must be at least 8 characters'); return; }
    setLoading(true);
    try {
      await register({ name, email, password, role });
      toast.success('Account created! Please verify your email.');
      router.push(`/verify-otp?email=${encodeURIComponent(email)}`);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h1 className="text-heading-2 text-surface-950 mb-2">Create your account</h1>
        <p className="text-body-sm text-surface-500">
          Choose your role and fill in your details
        </p>
      </div>

      {/* Role selector */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        {([
          { value: 'student' as RoleOption, label: 'Student', desc: 'Join & learn', icon: GraduationCap },
          { value: 'org_owner' as RoleOption, label: 'Organization', desc: 'Teach & manage', icon: Building2 },
        ]).map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setRole(opt.value)}
            className={cn(
              'flex flex-col items-center gap-1.5 rounded-xl border p-4 transition-all duration-150',
              role === opt.value
                ? 'border-brand-500 bg-brand-50/50 ring-2 ring-brand-500/20'
                : 'border-surface-200 hover:border-surface-300 hover:bg-surface-50',
            )}
          >
            <opt.icon className={cn('h-5 w-5', role === opt.value ? 'text-brand-600' : 'text-surface-400')} />
            <span className={cn('text-body-sm font-medium', role === opt.value ? 'text-brand-700' : 'text-surface-700')}>
              {opt.label}
            </span>
            <span className="text-caption text-surface-500">{opt.desc}</span>
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="rounded-lg bg-danger-50 border border-red-200 px-4 py-3 text-body-sm text-danger-700">
            {error}
          </div>
        )}

        <Input
          label="Full name"
          placeholder="John Doe"
          value={name}
          onChange={(e) => setName(e.target.value)}
          leftIcon={<User className="h-4 w-4" />}
          required
          autoFocus
        />

        <Input
          label="Email address"
          type="email"
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          leftIcon={<Mail className="h-4 w-4" />}
          required
          autoComplete="email"
        />

        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          placeholder="Min 8 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          leftIcon={<Lock className="h-4 w-4" />}
          rightIcon={
            <button type="button" onClick={() => setShowPassword(!showPassword)} tabIndex={-1} className="hover:text-surface-600">
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
          hint="Must be at least 8 characters"
          required
        />

        <Button type="submit" loading={loading} className="w-full" size="lg">
          Create account
        </Button>
      </form>

      <Separator className="my-8" />

      <p className="text-center text-body-sm text-surface-500">
        Already have an account?{' '}
        <Link href="/login" className="font-medium text-brand-600 hover:text-brand-700 transition-colors">
          Sign in
        </Link>
      </p>
    </div>
  );
}
