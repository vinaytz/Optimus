import type { Metadata } from 'next';
import { Suspense } from 'react';
import { OtpForm } from './otp-form';

export const metadata: Metadata = { title: 'Verify Email' };

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={<div className="flex justify-center py-12"><div className="h-6 w-6 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" /></div>}>
      <OtpForm />
    </Suspense>
  );
}
