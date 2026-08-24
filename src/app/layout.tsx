import type { Metadata } from 'next';
import './globals.css';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/context/ToastContext';
import { AuthProvider } from '@/context/AuthContext';
import { AiAssistantProvider } from '@/context/AiAssistantContext';

export const metadata: Metadata = {
  title: 'Codenza Core — Enterprise Multi-Tenant SaaS Platform',
  description:
    'Building the Future, One Line of Code at a Time. Unified multi-tenant architecture powering ClientHub, Real Estate, School, and GreenHub.',
  keywords: ['Codenza', 'Enterprise SaaS', 'Multi-tenant', 'ClientHub', 'Real Estate', 'School', 'GreenHub'],
  authors: [{ name: 'Codenza Engineering Team' }],
  openGraph: {
    title: 'Codenza Core — Enterprise SaaS Ecosystem',
    description: 'Code with Purpose. Build with Excellence.',
    siteName: 'Codenza Core',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased min-h-screen bg-brand-charcoal-50 dark:bg-brand-charcoal-950 text-brand-charcoal-900 dark:text-white">
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <AiAssistantProvider>
                {children}
              </AiAssistantProvider>
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
