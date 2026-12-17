'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/store/authStore';
import { homeFor } from '@/components/useRequireAuth';
import { Alert } from '@/components/PageShell';

// Public demo accounts created by `npm run db:seed` (sample data only).
const DEMO_ACCOUNTS = [
  { label: 'Demo shopper', email: 'demo.user@eventnest.test', password: 'demo1234' },
  { label: 'Demo vendor', email: 'demo.vendor@eventnest.test', password: 'demo1234' },
];

export default function LoginPage() {
  const router = useRouter();
  const { user, token, hasHydrated, login } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Already signed in? Go straight to the right dashboard.
  useEffect(() => {
    if (hasHydrated && user && token) router.replace(homeFor(user.role));
  }, [hasHydrated, user, token, router]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('success')) setNotice('Account created. Please sign in.');
    if (params.get('expired')) setNotice('Your session expired. Please sign in again.');
  }, []);

  const signIn = async (loginEmail: string, loginPassword: string) => {
    setError('');
    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(data.message || 'Login failed');
        return;
      }

      login(data.user, data.token);
      router.push(homeFor(data.user.role));
    } catch {
      setError('An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    signIn(email, password);
  };

  return (
    <div className="container-page flex items-center justify-center px-4 py-12">
      <div className="card w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800">Login</h1>
          <p className="text-gray-600 mt-2">Sign in to your account</p>
        </div>

        {notice && <Alert kind="success">{notice}</Alert>}
        {error && <Alert>{error}</Alert>}

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-field"
              autoComplete="email"
              required
              disabled={isLoading}
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="input-field"
              autoComplete="current-password"
              required
              disabled={isLoading}
            />
          </div>

          <button
            type="submit"
            className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={isLoading}
          >
            {isLoading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 border-t pt-6">
          <p className="text-sm text-gray-600 text-center mb-3">Just looking around? Try a demo account:</p>
          <div className="grid grid-cols-2 gap-3">
            {DEMO_ACCOUNTS.map((demo) => (
              <button
                key={demo.email}
                type="button"
                onClick={() => signIn(demo.email, demo.password)}
                disabled={isLoading}
                className="btn-secondary text-sm disabled:opacity-50"
              >
                {demo.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 text-center text-sm text-gray-600">
          Don&apos;t have an account?{' '}
          <Link href="/sign-up/user" className="text-primary font-medium hover:underline">
            Sign up
          </Link>{' '}
          or{' '}
          <Link href="/sign-up/vendor" className="text-primary font-medium hover:underline">
            become a vendor
          </Link>
        </div>
      </div>
    </div>
  );
}
