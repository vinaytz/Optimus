'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuthStore } from '@/stores/auth-store';
import { Button, Input } from '@/components/ui';
import { Mail, ArrowLeft, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

export function ForgotPasswordForm() {
  const { forgotPassword } = useAuthStore();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await forgotPassword(email);
      setSent(true);
    } catch {
      // Still show success to prevent email enumeration
      setSent(true);
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div className="animate-fade-in text-center">
        <div className="mb-6 mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-success-50">
          <CheckCircle2 className="h-7 w-7 text-success-500" />
        </div>
        <h1 className="text-heading-2 text-surface-950 mb-2">Check your email</h1>
        <p className="text-body-sm text-surface-500 mb-8">
          If an account exists for <span className="font-medium text-surface-700">{email}</span>, we&apos;ve sent password reset instructions.
        </p>
        <Link
          href="/login"
          className="inline-flex items-center gap-2 text-body-sm font-medium text-brand-600 hover:text-brand-700 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to login
        </Link>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h1 className="text-heading-2 text-surface-950 mb-2">Forgot password?</h1>
        <p className="text-body-sm text-surface-500">
          Enter your email and we&apos;ll send you reset instructions
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <Input
          label="Email address"
          type="email"
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          leftIcon={<Mail className="h-4 w-4" />}
          required
          autoFocus
        />

        <Button type="submit" loading={loading} className="w-full" size="lg">
          Send reset link
        </Button>
      </form>

      <p className="mt-6 text-center">
        <Link
          href="/login"
          className="inline-flex items-center gap-2 text-body-sm font-medium text-surface-600 hover:text-surface-900 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to login
        </Link>
      </p>
    </div>
  );
}
