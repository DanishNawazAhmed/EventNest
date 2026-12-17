'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useCartStore } from '@/store/cartStore';
import { useRequireAuth } from '@/components/useRequireAuth';
import PageShell, { HeaderButton, Loading } from '@/components/PageShell';
import { apiFetch } from '@/lib/api';

interface Summary {
  activeOrders: number;
  guests: number;
  attending: number;
}

export default function UserHome() {
  const { ready, user, signOut } = useRequireAuth('USER');
  const cartCount = useCartStore((s) => s.items.reduce((n, i) => n + i.quantity, 0));
  const [summary, setSummary] = useState<Summary | null>(null);

  useEffect(() => {
    if (!ready) return;
    (async () => {
      try {
        const [ordersRes, guestsRes] = await Promise.all([apiFetch('/api/orders'), apiFetch('/api/guests')]);
        const orders = ordersRes.ok ? await ordersRes.json() : [];
        const guests = guestsRes.ok ? await guestsRes.json() : [];
        setSummary({
          activeOrders: orders.filter((o: { status: string }) => !['DELIVERED', 'CANCELLED'].includes(o.status)).length,
          guests: guests.length,
          attending: guests.filter((g: { rsvp: string }) => g.rsvp === 'ATTENDING').length,
        });
      } catch {
        setSummary(null);
      }
    })();
  }, [ready]);

  if (!ready) return <Loading />;

  const cards = [
    {
      href: '/user/marketplace',
      title: '🎉 Browse Vendors',
      text: 'Explore vendors by category or search all products',
      cta: 'Get Started →',
    },
    {
      href: '/user/cart',
      title: '🛒 Shopping Cart',
      text: 'View items in your cart and checkout',
      cta: `${cartCount} item${cartCount !== 1 ? 's' : ''} in cart →`,
    },
    {
      href: '/user/my-orders',
      title: '📦 Order Status',
      text: 'Track your orders step by step',
      cta: summary ? `${summary.activeOrders} active order${summary.activeOrders !== 1 ? 's' : ''} →` : 'Check Status →',
    },
    {
      href: '/user/guest-list',
      title: '📋 Guest List',
      text: 'Invite guests and track who is coming',
      cta: summary ? `${summary.attending}/${summary.guests} attending →` : 'Manage Guests →',
    },
  ];

  return (
    <PageShell
      title="Event Marketplace"
      subtitle={`Welcome, ${user?.name}!`}
      actions={<HeaderButton onClick={signOut}>Logout</HeaderButton>}
      nav={
        <>
          {[
            ['/user/marketplace', 'Browse Vendors'],
            ['/user/cart', `Cart (${cartCount})`],
            ['/user/my-orders', 'Order Status'],
            ['/user/guest-list', 'Guest List'],
          ].map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className="px-4 sm:px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
            >
              {label}
            </Link>
          ))}
        </>
      }
    >
      <p className="text-gray-600 mb-8">Browse through vendors and find the perfect items for your event.</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card) => (
          <Link key={card.href} href={card.href} className="card block hover:shadow-lg transition-shadow">
            <h3 className="text-xl font-bold text-gray-800 mb-2">{card.title}</h3>
            <p className="text-gray-600 mb-4">{card.text}</p>
            <p className="text-primary font-semibold">{card.cta}</p>
          </Link>
        ))}
      </div>
    </PageShell>
  );
}
