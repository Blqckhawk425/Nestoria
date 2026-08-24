import React from 'react';
import Link from 'next/link';
import { BRAND } from '@/lib/constants';
import { ShieldCheck, Sparkles, CheckCircle2 } from 'lucide-react';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white dark:bg-brand-charcoal-950">
      {/* Left Brand Showcase Column */}
      <div className="hidden lg:flex lg:col-span-5 xl:col-span-5 bg-gradient-to-br from-brand-charcoal-950 via-brand-charcoal-900 to-brand-blue-950 text-white p-12 flex-col justify-between relative overflow-hidden border-r border-brand-charcoal-800">
        {/* Glow decoration */}
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-brand-blue-600/25 blur-3xl rounded-full pointer-events-none" />
        <div className="absolute top-1/4 right-0 w-64 h-64 bg-brand-emerald-500/15 blur-3xl rounded-full pointer-events-none" />

        {/* Top Logo */}
        <Link href="/" className="flex items-center gap-3 relative z-10">
          <div className="w-9 h-9 rounded-xl bg-brand-blue-600 text-white flex items-center justify-center font-heading font-black text-sm shadow-md">
            C
          </div>
          <div>
            <span className="font-heading font-bold text-base tracking-wider text-white">
              {BRAND.name}
            </span>
            <span className="block text-[9px] uppercase font-bold tracking-widest text-brand-blue-400 -mt-1">
              CORE SUITE
            </span>
          </div>
        </Link>

        {/* Center Quote & Vision */}
        <div className="space-y-6 relative z-10 max-w-md">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-blue-900/60 border border-brand-blue-700/60 text-brand-blue-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Enterprise Multi-Tenancy</span>
          </div>

          <h2 className="font-heading font-bold text-2xl sm:text-3xl text-white leading-tight">
            &quot;{BRAND.brandPromise}&quot;
          </h2>

          <p className="text-xs sm:text-sm text-brand-charcoal-300 leading-relaxed">
            {BRAND.vision}
          </p>

          <div className="space-y-3 pt-4 border-t border-brand-charcoal-800/80">
            <div className="flex items-center gap-2.5 text-xs text-brand-charcoal-200">
              <CheckCircle2 className="w-4 h-4 text-brand-emerald-400 shrink-0" />
              <span>Multi-tenant tenant isolation with role-based access control</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-brand-charcoal-200">
              <CheckCircle2 className="w-4 h-4 text-brand-emerald-400 shrink-0" />
              <span>Integrated with ClientHub, Real Estate, School & GreenHub</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-brand-charcoal-200">
              <CheckCircle2 className="w-4 h-4 text-brand-emerald-400 shrink-0" />
              <span>Enterprise-grade security and zero-trust API architecture</span>
            </div>
          </div>
        </div>

        {/* Bottom Motto */}
        <div className="relative z-10 text-xs text-brand-charcoal-400 flex items-center justify-between">
          <span>&copy; 2026 CODENZA</span>
          <span className="italic font-medium">&quot;{BRAND.motto}&quot;</span>
        </div>
      </div>

      {/* Right Form Slot */}
      <div className="lg:col-span-7 xl:col-span-7 flex flex-col justify-center items-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-6">
          {children}
        </div>
      </div>
    </div>
  );
}
