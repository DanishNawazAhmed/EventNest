'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRequireAuth } from '@/components/useRequireAuth';
import PageShell, { Alert, HeaderButton, Loading, TabButton } from '@/components/PageShell';
import ProductForm, { ProductFormValues } from '@/components/ProductForm';
import { StatusBadge } from '@/components/OrderStatus';
import { apiFetch, errorMessage, formatINR } from '@/lib/api';
import { CATEGORY_LABELS, ORDER_STATUS_OPTIONS, statusLabel } from '@/lib/status';

type TabType = 'items' | 'add-item' | 'transactions';

interface VendorInfo {
  vendor: { id: number; businessName: string; category: string; address: string };
  stats: { productCount: number; totalOrders: number; ordersByStatus: Record<string, number>; revenue: number };
}

interface VendorProduct {
  id: number;
  name: string;
  price: number;
  imageUrl: string | null;
  description: string | null;
}

interface VendorOrder {
  id: number;
  status: string;
  totalAmount: number;
  paymentMethod: string | null;
  createdAt: string;
  shippingName: string | null;
  shippingAddress: string | null;
  shippingCity: string | null;
  shippingState: string | null;
  shippingPinCode: string | null;
  user: { name: string; email: string };
  orderItems: { id: number; productName: string; quantity: number; priceAtPurchase: number }[];
}

export default function VendorDashboard() {
  const { ready, user, signOut } = useRequireAuth('VENDOR');
  const [activeTab, setActiveTab] = useState<TabType>('items');
  const [info, setInfo] = useState<VendorInfo | null>(null);
  const [infoError, setInfoError] = useState('');

  const loadInfo = useCallback(async () => {
    const res = await apiFetch('/api/vendors/me');
    if (res.ok) setInfo(await res.json());
    else setInfoError(await errorMessage(res, 'Could not load your shop'));
  }, []);

  useEffect(() => {
    if (ready) loadInfo();
  }, [ready, loadInfo]);

  if (!ready) return <Loading />;

  const cat = info ? CATEGORY_LABELS[info.vendor.category] : undefined;
  const pending = info?.stats.ordersByStatus.PENDING ?? 0;

  return (
    <PageShell
      title={`Welcome ${user?.name}!`}
      subtitle={info ? `${cat?.icon ?? ''} ${info.vendor.businessName} · ${cat?.label ?? info.vendor.category}` : undefined}
      actions={<HeaderButton onClick={signOut}>Logout</HeaderButton>}
      nav={
        <>
          <TabButton active={activeTab === 'items'} onClick={() => setActiveTab('items')}>
            Your Items
          </TabButton>
          <TabButton active={activeTab === 'add-item'} onClick={() => setActiveTab('add-item')}>
            Add New Item
          </TabButton>
          <TabButton active={activeTab === 'transactions'} onClick={() => setActiveTab('transactions')}>
            Orders{pending > 0 ? ` (${pending} new)` : ''}
          </TabButton>
        </>
      }
    >
      {infoError && <Alert>{infoError}</Alert>}
      {info && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Stat label="Products" value={info.stats.productCount} />
          <Stat label="Total orders" value={info.stats.totalOrders} />
          <Stat label="Waiting for you" value={pending} highlight={pending > 0} />
          <Stat label="Revenue" value={formatINR(info.stats.revenue)} />
        </div>
      )}

      {activeTab === 'items' && <YourItemsTab vendorId={info?.vendor.id} onChange={loadInfo} />}
      {activeTab === 'add-item' && <AddNewItemTab onAdded={loadInfo} />}
      {activeTab === 'transactions' && <TransactionsTab onChange={loadInfo} />}
    </PageShell>
  );
}

function Stat({ label, value, highlight = false }: { label: string; value: React.ReactNode; highlight?: boolean }) {
  return (
    <div className={`card ${highlight ? 'ring-2 ring-yellow-300' : ''}`}>
      <p className="text-gray-600 text-sm font-semibold mb-1">{label}</p>
      <p className="text-2xl sm:text-3xl font-bold text-primary break-words">{value}</p>
    </div>
  );
}

function YourItemsTab({ vendorId, onChange }: { vendorId?: number; onChange: () => void }) {
  const [products, setProducts] = useState<VendorProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!vendorId) return;
    (async () => {
      try {
        const res = await apiFetch(`/api/products?vendorId=${vendorId}`);
        if (!res.ok) throw new Error(await errorMessage(res, 'Failed to load products'));
        setProducts(await res.json());
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load products');
      } finally {
        setLoading(false);
      }
    })();
  }, [vendorId]);

  const handleDelete = async (productId: number) => {
    if (!confirm('Delete this product? Past orders keep their details.')) return;
    setError('');
    const res = await apiFetch(`/api/products/${productId}`, { method: 'DELETE' });
    if (!res.ok) {
      setError(await errorMessage(res, 'Failed to delete product'));
      return;
    }
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    onChange();
  };

  if (!vendorId || loading) return <Loading label="Loading your items..." />;

  return (
    <>
      {error && <Alert>{error}</Alert>}
      {products.length === 0 ? (
        <div className="card text-center py-10">
          <p className="text-gray-600 mb-2">No products added yet.</p>
          <p className="text-gray-500">Open &quot;Add New Item&quot; to add your first product.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => (
            <div key={product.id} className="card flex flex-col">
              {product.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="w-full h-48 object-cover rounded-lg mb-4"
                  onError={(e) => (e.currentTarget.style.display = 'none')}
                />
              )}
              <h3 className="text-xl font-bold text-gray-800 mb-2">{product.name}</h3>
              {product.description && <p className="text-gray-600 mb-2 flex-1">{product.description}</p>}
              <p className="text-2xl font-bold text-primary mb-4">{formatINR(product.price)}</p>
              <div className="flex gap-3 mt-auto">
                <Link href={`/vendor/dashboard/edit-product/${product.id}`} className="flex-1 btn-primary text-center">
                  Update
                </Link>
                <button onClick={() => handleDelete(product.id)} className="flex-1 btn-secondary">
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function AddNewItemTab({ onAdded }: { onAdded: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (values: ProductFormValues) => {
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      const res = await apiFetch('/api/products', { method: 'POST', body: JSON.stringify(values) });
      if (!res.ok) {
        setError(await errorMessage(res, 'Failed to add product'));
        return false;
      }
      setSuccess('Product added successfully!');
      onAdded();
      setTimeout(() => setSuccess(''), 3000);
      return true;
    } catch {
      setError('Something went wrong. Please try again.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card max-w-2xl">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Add New Item</h2>
      {error && <Alert>{error}</Alert>}
      {success && <Alert kind="success">{success}</Alert>}
      <ProductForm submitLabel="Add Product" busyLabel="Adding..." busy={busy} onSubmit={handleSubmit} />
    </div>
  );
}

function TransactionsTab({ onChange }: { onChange: () => void }) {
  const [orders, setOrders] = useState<VendorOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<number | null>(null);
  const [statusMap, setStatusMap] = useState<Record<number, string>>({});
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('ALL');

  useEffect(() => {
    (async () => {
      try {
        const res = await apiFetch('/api/orders');
        if (!res.ok) throw new Error(await errorMessage(res, 'Failed to load orders'));
        const data: VendorOrder[] = await res.json();
        setOrders(data);
        setStatusMap(Object.fromEntries(data.map((o) => [o.id, o.status])));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load orders');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleUpdateStatus = async (orderId: number) => {
    const status = statusMap[orderId];
    if (status === 'CANCELLED' && !confirm(`Cancel order #${orderId}? This cannot be undone.`)) return;
    setUpdating(orderId);
    setError('');
    try {
      const res = await apiFetch(`/api/orders/${orderId}`, { method: 'PUT', body: JSON.stringify({ status }) });
      if (!res.ok) {
        setError(await errorMessage(res, 'Failed to update status'));
        return;
      }
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
      onChange();
    } catch {
      setError('Something went wrong while updating the status');
    } finally {
      setUpdating(null);
    }
  };

  if (loading) return <Loading label="Loading orders..." />;

  if (orders.length === 0) {
    return (
      <div className="card text-center py-10">
        <p className="text-gray-600">No orders yet.</p>
      </div>
    );
  }

  const shown = filter === 'ALL' ? orders : orders.filter((o) => o.status === filter);

  return (
    <div className="space-y-6">
      {error && <Alert>{error}</Alert>}

      <div className="flex flex-wrap gap-2">
        {['ALL', ...ORDER_STATUS_OPTIONS].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium ${
              filter === s ? 'bg-primary text-white' : 'bg-white text-gray-700 border hover:bg-gray-50'
            }`}
          >
            {s === 'ALL' ? 'All' : statusLabel(s)}
          </button>
        ))}
      </div>

      {shown.length === 0 && <p className="text-gray-600">No orders with this status.</p>}

      {shown.map((order) => {
        const final = order.status === 'DELIVERED' || order.status === 'CANCELLED';
        return (
          <div key={order.id} className="card">
            <div className="flex flex-wrap justify-between items-start gap-3 mb-4">
              <div className="min-w-0">
                <h3 className="text-xl font-bold text-gray-800">Order #{order.id}</h3>
                <p className="text-gray-600 text-sm break-words">
                  Customer: {order.user.name} ({order.user.email})
                </p>
                <p className="text-gray-500 text-xs mt-1">
                  {new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })} ·{' '}
                  {order.paymentMethod === 'UPI' ? 'UPI' : 'Cash on Delivery'}
                </p>
              </div>
              <div className="text-right space-y-2">
                <StatusBadge status={order.status} />
                <p className="text-xl font-bold text-primary">{formatINR(order.totalAmount)}</p>
              </div>
            </div>

            <div className="border-y py-4 mb-4 grid md:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="font-semibold text-gray-800 mb-2">Items</p>
                <ul className="space-y-1 text-gray-600">
                  {order.orderItems.map((item) => (
                    <li key={item.id} className="flex justify-between gap-3">
                      <span>
                        {item.productName} × {item.quantity}
                      </span>
                      <span>{formatINR(item.priceAtPurchase * item.quantity)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              {order.shippingAddress && (
                <div>
                  <p className="font-semibold text-gray-800 mb-2">Deliver to</p>
                  <p className="text-gray-600">
                    {order.shippingName}
                    <br />
                    {order.shippingAddress}
                    <br />
                    {order.shippingCity}, {order.shippingState} - {order.shippingPinCode}
                  </p>
                </div>
              )}
            </div>

            {final ? (
              <p className="text-sm text-gray-500">This order is {statusLabel(order.status).toLowerCase()} and can no longer change.</p>
            ) : (
              <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
                <label htmlFor={`status-${order.id}`} className="font-semibold text-gray-800">
                  Update status
                </label>
                <select
                  id={`status-${order.id}`}
                  value={statusMap[order.id] ?? order.status}
                  onChange={(e) => setStatusMap((prev) => ({ ...prev, [order.id]: e.target.value }))}
                  disabled={updating === order.id}
                  className="input-field sm:max-w-xs"
                >
                  {ORDER_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {statusLabel(s)}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => handleUpdateStatus(order.id)}
                  disabled={updating === order.id || statusMap[order.id] === order.status}
                  className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {updating === order.id ? 'Updating...' : 'Save'}
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
