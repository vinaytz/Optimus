import Link from 'next/link';

/** Shared auth page shell — centered card with brand mark */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      {/* Left — branding panel (desktop only) */}
      <div className="hidden lg:flex lg:w-[45%] bg-surface-950 flex-col justify-between p-12">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-brand-600 font-bold text-body-sm">
            RC
          </div>
          <span className="text-heading-4 font-bold text-white">Remote Classroom</span>
        </Link>

        <div className="max-w-md">
          <h2 className="text-heading-1 text-white mb-4 leading-tight">
            The classroom experience, built for the modern world.
          </h2>
          <p className="text-body text-surface-400 leading-relaxed">
            Live video, collaborative whiteboard, real-time chat — everything your organization
            needs to deliver world-class education online.
          </p>
        </div>

        <p className="text-caption text-surface-600">
          &copy; {new Date().getFullYear()} Remote Classroom
        </p>
      </div>

      {/* Right — form area */}
      <div className="flex flex-1 items-center justify-center px-6 py-12 bg-surface-50">
        <div className="w-full max-w-[420px]">
          {/* Mobile brand mark */}
          <Link href="/" className="flex items-center gap-2.5 mb-10 lg:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white font-bold text-body-sm">
              RC
            </div>
            <span className="text-heading-4 font-bold text-surface-900">Classroom</span>
          </Link>

          {children}
        </div>
      </div>
    </div>
  );
}
