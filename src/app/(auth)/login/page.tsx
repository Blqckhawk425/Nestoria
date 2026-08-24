'use client';

/**
 * Codenza Core - Login Authentication Page
 * Section 8: Sign in, Demo Role Quick Access, OAuth placeholders.
 */

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mail, Lock, ArrowRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export default function LoginPage() {
  const [email, setEmail] = useState('alex.morgan@codenza.io');
  const [password, setPassword] = useState('password123');
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const toast = useToast();
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await login({ email, password, rememberMe });
      toast.success('Welcome Back', 'Signed in successfully.');
      router.push('/dashboard');
    } catch (err: any) {
      toast.error('Authentication Failed', err.message || 'Invalid credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading font-bold text-2xl sm:text-3xl text-brand-charcoal-900 dark:text-white">
          Sign in to Nestora
        </h1>
        <p className="text-xs sm:text-sm text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1">
          Secure property operations — sign in to your organization workspace.
        </p>
      </div>

      <form onSubmit={handleLogin} className="space-y-4">
        <Input
          label="Work Email Address"
          type="email"
          leftIcon={<Mail className="w-4 h-4" />}
          placeholder="name@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <div className="space-y-1.5">
          <Input
            label="Password"
            type="password"
            leftIcon={<Lock className="w-4 h-4" />}
            placeholder="••••••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <div className="flex items-center justify-between text-xs pt-1">
            <label className="flex items-center gap-2 cursor-pointer select-none text-brand-charcoal-600 dark:text-brand-charcoal-400">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-brand-charcoal-300 text-brand-blue-600 focus:ring-brand-blue-500"
              />
              <span>Remember me</span>
            </label>
            <Link
              href="/forgot-password"
              className="text-brand-blue-600 dark:text-brand-blue-400 font-semibold hover:underline"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="w-full mt-2"
          isLoading={isLoading}
          rightIcon={<ArrowRight className="w-4 h-4" />}
        >
          Sign In to Workspace
        </Button>
      </form>

      <div className="text-center text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400 pt-4 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800">
        Don&apos;t have an organization workspace yet?{' '}
        <Link href="/register" className="font-semibold text-brand-blue-600 dark:text-brand-blue-400 hover:underline">
          Register new organization
        </Link>
      </div>
    </div>
  );
}
