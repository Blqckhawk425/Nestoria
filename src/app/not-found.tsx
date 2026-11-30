import Link from 'next/link';
import { Logo } from '@/components/ui/logo';
import { buttonClasses } from '@/components/ui/button';

export default function NotFound() {
  return (
    <main id="main" className="flex min-h-dvh flex-col items-center justify-center px-4 text-center">
      <Logo />
      <h1 className="mt-10 text-4xl font-semibold">This room doesn’t exist</h1>
      <p className="mt-2 max-w-md text-muted">The page may have moved, or it belongs to a space you don’t have access to.</p>
      <Link href="/home" className={buttonClasses('primary', 'md', 'mt-6')}>Return home</Link>
    </main>
  );
}
