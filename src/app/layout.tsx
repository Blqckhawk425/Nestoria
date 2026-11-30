import type { Metadata, Viewport } from 'next';
import { cookies, headers } from 'next/headers';
import { Cormorant_Garamond, DM_Sans } from 'next/font/google';
import './globals.css';

// Fonts are downloaded at build time and served from our own origin,
// so visitors' IP addresses are never sent to a font CDN.
const serif = Cormorant_Garamond({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--font-serif', display: 'swap' });
const sans = DM_Sans({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-sans', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Our Eden', template: '%s · Our Eden' },
  description: 'A home for every family. Rooted in faith. Growing in love. Built for generations.',
  robots: { index: false, follow: false },
  icons: { icon: '/icon.svg' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F7F2E9' },
    { media: '(prefers-color-scheme: dark)', color: '#1C1512' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  headers(); // per-request rendering so the CSP nonce applies to every page
  const theme = cookies().get('oe_theme')?.value;
  const dataTheme = theme === 'light' || theme === 'dark' ? theme : undefined;
  return (
    <html lang="en" data-theme={dataTheme} className={`${serif.variable} ${sans.variable}`}>
      <body className="min-h-dvh">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-pill focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-fg">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
