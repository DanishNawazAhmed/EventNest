'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRequireAuth } from '@/components/useRequireAuth';
import PageShell, { Alert, HeaderLink, Loading } from '@/components/PageShell';
import { OrderTimeline, StatusBadge } from '@/components/OrderStatus';
import { apiFetch, errorMessage, formatINR } from '@/lib/api';

interface Order {
  id: number;
  status: string;
  totalAmount: number;
  paymentMethod: string | null;
  createdAt: string;
  shippingAddress: string | null;
  shippingCity: string | null;
  shippingState: string | null;
  shippingPinCode: string | null;
  vendor: { id: number; businessName: string };
  orderItems: { id: number; productName: string; quantity: number; priceAtPurchase: number }[];
}

type Filter = 'ALL' | 'ACTIVE' | 'DELIVERED' | 'CANCELLED';

export default function MyOrdersPage() {
  const { ready } = useRequireAuth('USER');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<Filter>('ALL');
  const [cancelling, setCancelling] = useState<number | null>(null);

  useEffect(() => {
    if (!ready) return;
    (async () => {
      try {
        const response = await apiFetch('/api/orders');
        if (!response.ok) throw new Error(await errorMessage(response, 'Failed to load orders'));
        setOrders(await response.json());
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load orders');
      } finally {
        setLoading(false);
      }
    })();
  }, [ready]);

  const cancelOrder = async (orderId: number) => {
    if (!confirm(`Cancel order #${orderId}?`)) return;
    setCancelling(orderId);
    setError('');
    try {
      const response = await apiFetch(`/api/orders/${orderId}`, {
        method: 'PUT',
        body: JSON.stringify({ status: 'CANCELLED' }),
      });
      if (!response.ok) {
        setError(await errorMessage(response, 'Could not cancel the order'));
        return;
      }
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: 'CANCELLED' } : o)));
    } finally {
      setCancelling(null);
    }
  };

  if (!ready) return <Loading />;

  const shown = orders.filter((o) => {
    if (filter === 'ALL') return true;
    if (filter === 'ACTIVE') return !['DELIVERED', 'CANCELLED'].includes(o.status);
    return o.status === filter;
  });

  return (
    <PageShell title="My Orders" actions={<HeaderLink href="/user/home">Back to Home</HeaderLink>}>
      {error && <Alert>{error}</Alert>}

      {loading ? (
        <Loading label="Loading orders..." />
      ) : orders.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-gray-600 text-lg mb-4">No orders yet</p>
          <Link href="/user/marketplace" className="btn-primary inline-block">
            Start Shopping
          </Link>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2 mb-6">
            {(['ALL', 'ACTIVE', 'DELIVERED', 'CANCELLED'] as Filter[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-1.5 rounded-full text-sm font-medium ${
                  filter === f ? 'bg-primary text-white' : 'bg-white text-gray-700 border hover:bg-gray-50'
                }`}
              >
                {f.charAt(0) + f.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          {shown.length === 0 && <p className="text-gray-600">No orders in this view.</p>}

          <div className="space-y-6">
            {shown.map((order) => (
              <div key={order.id} className="card">
                <div className="flex flex-wrap justify-between items-start gap-3 mb-6">
                  <div>
                    <h3 className="text-xl font-bold text-gray-800">Order #{order.id}</h3>
                    <p className="text-gray-600 text-sm">
                      {new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                    </p>
                  </div>
                  <StatusBadge status={order.status} />
                </div>

                <div className="mb-6">
                  <OrderTimeline status={order.status} />
                </div>

                <div className="border-y py-4 mb-4 grid sm:grid-cols-2 gap-2 text-sm text-gray-600">
                  <p>
                    <span className="font-semibold">Vendor:</span> {order.vendor.businessName}
                  </p>
                  <p>
                    <span className="font-semibold">Payment:</span>{' '}
                    {order.paymentMethod === 'UPI' ? 'UPI Payment' : 'Cash on Delivery'}
                  </p>
                  {order.shippingAddress && (
                    <p className="sm:col-span-2">
                      <span className="font-semibold">Deliver to:</span> {order.shippingAddress}, {order.shippingCity},{' '}
                      {order.shippingState} - {order.shippingPinCode}
                    </p>
                  )}
                </div>

                <div className="mb-4 space-y-2">
                  {order.orderItems.map((item) => (
                    <div key={item.id} className="flex justify-between gap-3 text-gray-600">
                      <span>
                        {item.productName} × {item.quantity}
                      </span>
                      <span>{formatINR(item.priceAtPurchase * item.quantity)}</span>
                    </div>
                  ))}
                </div>

                <div className="border-t pt-4 flex flex-wrap justify-between items-center gap-3">
                  <span className="text-lg font-bold text-gray-800">
                    Total <span className="text-primary text-2xl ml-2">{formatINR(order.totalAmount)}</span>
                  </span>
                  {order.status === 'PENDING' && (
                    <button
                      onClick={() => cancelOrder(order.id)}
                      disabled={cancelling === order.id}
                      className="px-4 py-2 rounded-lg font-semibold text-red-600 border border-red-200 hover:bg-red-50 disabled:opacity-50"
                    >
                      {cancelling === order.id ? 'Cancelling...' : 'Cancel order'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </PageShell>
  );
}
