'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/stores/auth-store';
import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';

const OTP_LENGTH = 6;

export function OtpForm() {
  const router = useRouter();
  const params = useSearchParams();
  const email = params.get('email') || '';
  const { verifyOtp, requestOtp } = useAuthStore();

  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    inputsRef.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (resendCooldown > 0) {
      const t = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [resendCooldown]);

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const next = [...digits];
    next[index] = value.slice(-1);
    setDigits(next);
    if (value && index < OTP_LENGTH - 1) inputsRef.current[index + 1]?.focus();
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    const next = [...digits];
    pasted.split('').forEach((ch, i) => { next[i] = ch; });
    setDigits(next);
    inputsRef.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const otp = digits.join('');
    if (otp.length !== OTP_LENGTH) { setError('Please enter the full code'); return; }
    setError('');
    setLoading(true);
    try {
      await verifyOtp(email, otp);
      toast.success('Email verified!');
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Invalid code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0) return;
    try {
      await requestOtp(email);
      setResendCooldown(60);
      toast.success('New code sent!');
    } catch {
      toast.error('Failed to resend code');
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h1 className="text-heading-2 text-surface-950 mb-2">Verify your email</h1>
        <p className="text-body-sm text-surface-500">
          We sent a 6-digit code to <span className="font-medium text-surface-700">{email}</span>
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="rounded-lg bg-danger-50 border border-red-200 px-4 py-3 text-body-sm text-danger-700">
            {error}
          </div>
        )}

        {/* OTP input grid */}
        <div className="flex justify-center gap-3" onPaste={handlePaste}>
          {digits.map((digit, i) => (
            <input
              key={i}
              ref={(el) => { inputsRef.current[i] = el; }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              className={cn(
                'h-14 w-12 rounded-xl border text-center text-heading-3 font-semibold text-surface-900',
                'transition-all duration-150',
                'focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500',
                error ? 'border-danger-300' : 'border-surface-300 hover:border-surface-400',
              )}
              aria-label={`Digit ${i + 1}`}
            />
          ))}
        </div>

        <Button type="submit" loading={loading} className="w-full" size="lg">
          Verify email
        </Button>
      </form>

      <p className="mt-6 text-center text-body-sm text-surface-500">
        Didn&apos;t receive the code?{' '}
        <button
          onClick={handleResend}
          disabled={resendCooldown > 0}
          className="font-medium text-brand-600 hover:text-brand-700 disabled:text-surface-400 disabled:cursor-not-allowed transition-colors"
        >
          {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
        </button>
      </p>
    </div>
  );
}
