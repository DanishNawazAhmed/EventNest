'use client';

import Link from 'next/link';
import { ReactNode } from 'react';

interface PageShellProps {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Buttons/links shown on the right of the header. */
  actions?: ReactNode;
  /** Extra row under the title (tabs, nav). */
  nav?: ReactNode;
  children: ReactNode;
  maxWidth?: string;
}

/** Shared page layout: blue header bar plus a centred content area. */
export default function PageShell({
  title,
  subtitle,
  actions,
  nav,
  children,
  maxWidth = 'max-w-7xl',
}: PageShellProps) {
  return (
    <div className="container-page">
      <header className="bg-primary text-white shadow-md">
        <div className={`${maxWidth} mx-auto px-4 sm:px-6 py-5`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl font-bold truncate">{title}</h1>
              {subtitle && <p className="text-blue-100 text-sm mt-1">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
          </div>
          {nav && <div className="mt-5 flex flex-wrap gap-2">{nav}</div>}
        </div>
      </header>
      <main className={`${maxWidth} mx-auto px-4 sm:px-6 py-8 sm:py-12`}>{children}</main>
    </div>
  );
}

export function HeaderLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-block px-4 sm:px-6 py-2 bg-white text-primary rounded-lg font-medium hover:bg-gray-100 transition-colors"
    >
      {children}
    </Link>
  );
}

export function HeaderButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className="px-4 sm:px-6 py-2 bg-white text-primary rounded-lg font-medium hover:bg-gray-100 transition-colors"
    >
      {children}
    </button>
  );
}

export function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-4 sm:px-6 py-2 rounded-lg font-medium transition-colors ${
        active ? 'bg-white text-primary' : 'bg-blue-600 text-white hover:bg-blue-700'
      }`}
    >
      {children}
    </button>
  );
}

export function Loading({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-10 text-gray-600">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      {label}
    </div>
  );
}

export function Alert({ kind = 'error', children }: { kind?: 'error' | 'success'; children: ReactNode }) {
  const style =
    kind === 'error'
      ? 'bg-red-50 border-red-200 text-red-700'
      : 'bg-green-50 border-green-200 text-green-700';
  return <div className={`mb-4 p-4 border rounded-lg text-sm ${style}`}>{children}</div>;
}
