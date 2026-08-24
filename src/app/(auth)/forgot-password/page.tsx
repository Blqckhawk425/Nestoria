'use client';

/**
 * Codenza Core - Password Recovery Flow Page
 */

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, ArrowLeft, Send, CheckCircle2 } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setIsSubmitted(true);
    }, 600);
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs text-brand-charcoal-500 hover:text-brand-charcoal-900 dark:hover:text-white font-medium mb-3 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Sign In</span>
        </Link>
        <h1 className="font-heading font-bold text-2xl sm:text-3xl text-brand-charcoal-900 dark:text-white">
          Reset your password
        </h1>
        <p className="text-xs sm:text-sm text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1">
          Enter your organization email address to receive password recovery instructions.
        </p>
      </div>

      {isSubmitted ? (
        <div className="p-6 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-3 text-center">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400 mx-auto" />
          <h3 className="font-heading font-bold text-base text-emerald-950 dark:text-emerald-200">
            Recovery Email Sent
          </h3>
          <p className="text-xs text-emerald-800 dark:text-emerald-300">
            We sent a secure password reset link to <b>{email}</b>. Please check your inbox and spam folders.
          </p>
          <div className="pt-2">
            <Link href="/login">
              <Button variant="outline" size="sm">
                Return to Login
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Work Email Address"
            type="email"
            placeholder="name@company.com"
            leftIcon={<Mail className="w-4 h-4" />}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full"
            isLoading={isLoading}
            rightIcon={<Send className="w-4 h-4" />}
          >
            Send Recovery Instructions
          </Button>
        </form>
      )}
    </div>
  );
}
