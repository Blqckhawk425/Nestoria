'use client';

/**
 * Codenza Core - Multi-Tenant Registration Page
 * Creates both the user identity and the root tenant organization workspace.
 */

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mail, Lock, Building, User, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export default function RegisterPage() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { register } = useAuth();
  const toast = useToast();
  const router = useRouter();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName || !email || !organizationName || !password) {
      toast.error('Validation Error', 'Please complete all required fields.');
      return;
    }

    setIsLoading(true);
    try {
      await register({
        firstName,
        lastName,
        email,
        organizationName,
        password,
      });
      toast.success('Organization Created', `Welcome to Codenza Core, ${firstName}!`);
      router.push('/dashboard');
    } catch (err: any) {
      toast.error('Registration Failed', err.message || 'Unable to register.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading font-bold text-2xl sm:text-3xl text-brand-charcoal-900 dark:text-white">
          Create Enterprise Workspace
        </h1>
        <p className="text-xs sm:text-sm text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1">
          Set up your organization tenant and access all 4 Codenza product hubs.
        </p>
      </div>

      <form onSubmit={handleRegister} className="space-y-4">
        <Input
          label="Organization / Company Name"
          placeholder="e.g. Apex Global Ventures"
          leftIcon={<Building className="w-4 h-4" />}
          value={organizationName}
          onChange={(e) => setOrganizationName(e.target.value)}
          required
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="First Name"
            placeholder="Alex"
            leftIcon={<User className="w-4 h-4" />}
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            required
          />
          <Input
            label="Last Name"
            placeholder="Morgan"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            required
          />
        </div>

        <Input
          label="Work Email Address"
          type="email"
          placeholder="alex@company.com"
          leftIcon={<Mail className="w-4 h-4" />}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <Input
          label="Secure Password"
          type="password"
          placeholder="Minimum 8 characters"
          leftIcon={<Lock className="w-4 h-4" />}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <div className="pt-1">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full"
            isLoading={isLoading}
            rightIcon={<ArrowRight className="w-4 h-4" />}
          >
            Create Organization & Launch
          </Button>
        </div>
      </form>

      <div className="text-center text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400 pt-4 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800">
        Already have an organization account?{' '}
        <Link href="/login" className="font-semibold text-brand-blue-600 dark:text-brand-blue-400 hover:underline">
          Sign in
        </Link>
      </div>
    </div>
  );
}
