import type { Metadata, Viewport } from 'next';
import { Toaster } from 'react-hot-toast';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Remote Classroom — Live Interactive Learning',
    template: '%s | Remote Classroom',
  },
  description:
    'Enterprise-grade live classroom platform with real-time video, collaborative whiteboard, and interactive chat. Built for organizations that demand excellence in online education.',
  keywords: ['online classroom', 'live learning', 'whiteboard', 'video conferencing', 'education platform'],
  authors: [{ name: 'Remote Classroom' }],
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: 'Remote Classroom',
    title: 'Remote Classroom — Live Interactive Learning',
    description: 'Enterprise-grade live classroom platform with real-time video, collaborative whiteboard, and interactive chat.',
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#4F46E5',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-surface-0 font-sans antialiased">
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#1c1917',
              color: '#fafaf9',
              borderRadius: '12px',
              fontSize: '14px',
              padding: '12px 16px',
            },
          }}
        />
        {children}
      </body>
    </html>
  );
}
