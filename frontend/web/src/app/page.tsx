import Link from 'next/link';
import {
  ArrowRight,
  Monitor,
  Users,
  Pen,
  MessageSquare,
  Shield,
  Zap,
  CheckCircle2,
  ChevronRight,
} from 'lucide-react';

/* ═══════════════════════════════════════════════════════
   LANDING PAGE — clean, structured, enterprise-grade
   ═══════════════════════════════════════════════════════ */

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-surface-0">
      {/* ── Navbar ──────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-surface-200/60 bg-surface-0/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-container items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white font-bold text-body-sm">
              RC
            </div>
            <span className="text-heading-4 font-bold text-surface-900">Classroom</span>
          </Link>

          <nav className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-body-sm font-medium text-surface-600 hover:text-surface-900 transition-colors">Features</a>
            <a href="#how-it-works" className="text-body-sm font-medium text-surface-600 hover:text-surface-900 transition-colors">How it Works</a>
            <a href="#pricing" className="text-body-sm font-medium text-surface-600 hover:text-surface-900 transition-colors">Pricing</a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center px-4 py-2 text-body-sm font-medium text-surface-700 hover:text-surface-900 transition-colors"
            >
              Log in
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-body-sm font-medium text-white shadow-sm hover:bg-brand-700 transition-colors"
            >
              Get Started <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* ── Hero ────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        {/* Subtle background gradient */}
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-brand-50/40 via-surface-0 to-surface-0" />
        <div className="mx-auto max-w-container px-6 pt-24 pb-20 lg:pt-32 lg:pb-28">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1.5 text-caption font-medium text-brand-700">
              <Zap className="h-3.5 w-3.5" /> Now with real-time collaborative whiteboard
            </div>

            <h1 className="text-display text-balance text-surface-950 mb-6 leading-tight">
              The classroom experience,{' '}
              <span className="text-brand-600">reimagined</span> for remote teams
            </h1>

            <p className="text-body-lg text-surface-500 text-pretty mb-10 max-w-2xl mx-auto">
              Live video, interactive whiteboard, real-time chat — everything your organization needs
              to deliver world-class education online. No compromises.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-7 py-3.5 text-body font-semibold text-white shadow-md hover:bg-brand-700 hover:shadow-lg transition-all duration-200"
              >
                Start Free Trial <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="#how-it-works"
                className="inline-flex items-center gap-2 rounded-xl border border-surface-300 px-7 py-3.5 text-body font-semibold text-surface-700 hover:bg-surface-50 transition-all duration-200"
              >
                See How It Works
              </Link>
            </div>
          </div>

          {/* Hero visual — minimal dashboard mockup */}
          <div className="mt-16 lg:mt-20 mx-auto max-w-5xl">
            <div className="rounded-2xl border border-surface-200 bg-surface-50 shadow-xl overflow-hidden">
              <div className="flex items-center gap-2 border-b border-surface-200 bg-surface-0 px-4 py-3">
                <div className="flex gap-1.5">
                  <div className="h-3 w-3 rounded-full bg-surface-300" />
                  <div className="h-3 w-3 rounded-full bg-surface-300" />
                  <div className="h-3 w-3 rounded-full bg-surface-300" />
                </div>
                <div className="flex-1 mx-12">
                  <div className="mx-auto h-6 max-w-xs rounded-md bg-surface-100" />
                </div>
              </div>
              <div className="grid grid-cols-12 gap-0 min-h-[360px]">
                {/* Sidebar mockup */}
                <div className="col-span-2 border-r border-surface-200 bg-surface-0 p-3 space-y-2">
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className={`h-8 rounded-md ${i === 0 ? 'bg-brand-50' : 'bg-surface-100'}`} />
                  ))}
                </div>
                {/* Main content mockup */}
                <div className="col-span-7 p-6 space-y-4">
                  <div className="h-8 w-48 rounded-md bg-surface-200" />
                  <div className="grid grid-cols-3 gap-4">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="h-24 rounded-xl bg-surface-100 border border-surface-200" />
                    ))}
                  </div>
                  <div className="h-48 rounded-xl bg-surface-100 border border-surface-200" />
                </div>
                {/* Chat mockup */}
                <div className="col-span-3 border-l border-surface-200 bg-surface-0 p-3 space-y-3">
                  <div className="h-6 w-20 rounded bg-surface-200" />
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className={`h-10 rounded-lg ${i % 2 === 0 ? 'bg-brand-50 ml-4' : 'bg-surface-100 mr-4'}`} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Features ────────────────────────────────── */}
      <section id="features" className="section-padding bg-surface-0">
        <div className="mx-auto max-w-container px-6">
          <div className="mx-auto max-w-2xl text-center mb-16">
            <p className="text-overline uppercase text-brand-600 mb-3">Features</p>
            <h2 className="text-heading-1 text-surface-950 mb-4">
              Everything you need to teach effectively
            </h2>
            <p className="text-body-lg text-surface-500">
              Purpose-built tools that work together seamlessly. No plugins, no hacks.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: Monitor, title: 'Live Video', desc: 'WebRTC-powered HD video with SFU architecture. Low-latency, high-quality, scales to hundreds.' },
              { icon: Pen, title: 'Collaborative Whiteboard', desc: 'Real-time shared whiteboard powered by tldraw + Yjs CRDT. Draw, annotate, and teach together.' },
              { icon: MessageSquare, title: 'Real-time Chat', desc: 'Instant messaging with reactions, DMs, typing indicators, and full message history.' },
              { icon: Users, title: 'Organization Management', desc: 'Create your org, invite teachers, manage subscriptions. Full multi-tenant architecture.' },
              { icon: Shield, title: 'Enterprise Security', desc: 'JWT + refresh token rotation, OTP verification, role-based access, account lockout protection.' },
              { icon: Zap, title: 'Instant Sessions', desc: 'Schedule or start live sessions with one click. Auto-provisioned video, chat, and whiteboard rooms.' },
            ].map((f, i) => (
              <div
                key={i}
                className="group rounded-2xl border border-surface-200 bg-surface-0 p-6 hover:shadow-elevated hover:border-surface-300 transition-all duration-200"
              >
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 group-hover:bg-brand-100 transition-colors">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="text-heading-4 text-surface-900 mb-2">{f.title}</h3>
                <p className="text-body-sm text-surface-500 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How It Works ────────────────────────────── */}
      <section id="how-it-works" className="section-padding bg-surface-50">
        <div className="mx-auto max-w-container px-6">
          <div className="mx-auto max-w-2xl text-center mb-16">
            <p className="text-overline uppercase text-brand-600 mb-3">How it works</p>
            <h2 className="text-heading-1 text-surface-950 mb-4">
              Up and running in three steps
            </h2>
          </div>

          <div className="grid gap-8 md:grid-cols-3 max-w-4xl mx-auto">
            {[
              { step: '01', title: 'Create your organization', desc: 'Register as an org owner, set up your profile, and configure your first subscription plan.' },
              { step: '02', title: 'Invite teachers & create classes', desc: 'Add teachers via email invite, create classes with schedules, and set enrollment limits.' },
              { step: '03', title: 'Go live', desc: 'Start a session with one click. Video, whiteboard, and chat spin up instantly. Students join via link.' },
            ].map((s, i) => (
              <div key={i} className="relative">
                <div className="text-display-xl font-bold text-brand-100 mb-4">{s.step}</div>
                <h3 className="text-heading-3 text-surface-900 mb-2">{s.title}</h3>
                <p className="text-body-sm text-surface-500 leading-relaxed">{s.desc}</p>
                {i < 2 && (
                  <ChevronRight className="hidden md:block absolute -right-5 top-8 h-6 w-6 text-surface-300" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing (placeholder) ───────────────────── */}
      <section id="pricing" className="section-padding bg-surface-0">
        <div className="mx-auto max-w-container px-6">
          <div className="mx-auto max-w-2xl text-center mb-16">
            <p className="text-overline uppercase text-brand-600 mb-3">Pricing</p>
            <h2 className="text-heading-1 text-surface-950 mb-4">
              Simple, transparent pricing
            </h2>
            <p className="text-body-lg text-surface-500">
              Start free. Scale as you grow. No hidden fees.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3 max-w-4xl mx-auto">
            {[
              { name: 'Starter', price: 'Free', period: 'forever', features: ['Up to 5 classes', '10 students per class', 'Basic video & chat', 'Shared whiteboard'] },
              { name: 'Professional', price: '₹2,999', period: '/month', features: ['Unlimited classes', '100 students per class', 'HD video & recording', 'Priority support', 'Custom branding'], popular: true },
              { name: 'Enterprise', price: 'Custom', period: '', features: ['Unlimited everything', 'Dedicated infrastructure', 'SSO & SAML', 'SLA guarantee', 'Account manager'] },
            ].map((plan, i) => (
              <div
                key={i}
                className={`rounded-2xl border p-8 ${
                  plan.popular
                    ? 'border-brand-300 bg-brand-50/30 shadow-elevated relative'
                    : 'border-surface-200 bg-surface-0'
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-600 px-3 py-1 text-caption font-medium text-white">
                    Most Popular
                  </div>
                )}
                <h3 className="text-heading-4 text-surface-900 mb-1">{plan.name}</h3>
                <div className="mb-6">
                  <span className="text-heading-1 text-surface-950">{plan.price}</span>
                  {plan.period && <span className="text-body-sm text-surface-500">{plan.period}</span>}
                </div>
                <ul className="space-y-3 mb-8">
                  {plan.features.map((f, j) => (
                    <li key={j} className="flex items-start gap-2.5 text-body-sm text-surface-600">
                      <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-success-500" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/register"
                  className={`block w-full text-center rounded-lg py-2.5 text-body-sm font-semibold transition-colors ${
                    plan.popular
                      ? 'bg-brand-600 text-white hover:bg-brand-700'
                      : 'border border-surface-300 text-surface-700 hover:bg-surface-50'
                  }`}
                >
                  {plan.price === 'Custom' ? 'Contact Sales' : 'Get Started'}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ─────────────────────────────────────── */}
      <section className="section-padding bg-surface-950">
        <div className="mx-auto max-w-container px-6 text-center">
          <h2 className="text-heading-1 text-white mb-4">
            Ready to transform your teaching?
          </h2>
          <p className="text-body-lg text-surface-400 mb-10 max-w-2xl mx-auto">
            Join thousands of organizations already using Remote Classroom to deliver
            exceptional live learning experiences.
          </p>
          <Link
            href="/register"
            className="inline-flex items-center gap-2 rounded-xl bg-white px-8 py-4 text-body font-semibold text-surface-900 shadow-lg hover:bg-surface-50 transition-colors"
          >
            Start Your Free Trial <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────── */}
      <footer className="border-t border-surface-200 bg-surface-0">
        <div className="mx-auto max-w-container px-6 py-12">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-brand-600 text-white font-bold text-caption">
                RC
              </div>
              <span className="text-body-sm font-semibold text-surface-900">Remote Classroom</span>
            </div>
            <p className="text-caption text-surface-500">
              &copy; {new Date().getFullYear()} Remote Classroom. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
