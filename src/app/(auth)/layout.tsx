import Link from 'next/link';
import { Logo } from '@/components/ui/logo';
import { Notice } from '@/components/ui/primitives';
import { isSupabaseConfigured } from '@/lib/env';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center px-4 py-10">
      <Link href="/" aria-label="Our Eden home"><Logo /></Link>
      <main id="main" className="mt-10 w-full max-w-md">
        {!isSupabaseConfigured() && (
          <div className="mb-4">
            <Notice tone="error">
              The backend is not configured. Set the Supabase environment variables described in <code>.env.example</code>.
            </Notice>
          </div>
        )}
        <div className="card animate-rise p-6 sm:p-8">{children}</div>
      </main>
    </div>
  );
}
