'use client';

import { useEffect, useState } from 'react';
import { useRequireAuth } from '@/components/useRequireAuth';
import PageShell, { Alert, HeaderButton, Loading, TabButton } from '@/components/PageShell';
import { StatusBadge } from '@/components/OrderStatus';
import { apiFetch, errorMessage, formatINR } from '@/lib/api';
import { CATEGORY_LABELS } from '@/lib/status';

type TabType = 'users' | 'vendors' | 'orders';

interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: 'ADMIN' | 'VENDOR' | 'USER';
  createdAt: string;
  _count: { orders: number };
}

interface AdminVendor {
  id: number;
  businessName: string;
  category: string;
  address: string;
  user: { id: number; name: string; email: string };
  _count: { products: number; orders: number };
}

interface AdminOrder {
  id: number;
  status: string;
  totalAmount: number;
  createdAt: string;
  user: { name: string; email: string };
  vendor: { businessName: string };
}

const ROLE_STYLES: Record<AdminUser['role'], string> = {
  ADMIN: 'bg-red-100 text-red-800',
  VENDOR: 'bg-blue-100 text-blue-800',
  USER: 'bg-green-100 text-green-800',
};

export default function AdminDashboard() {
  const { ready, user, signOut } = useRequireAuth('ADMIN');
  const [activeTab, setActiveTab] = useState<TabType>('users');
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [vendors, setVendors] = useState<AdminVendor[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!ready) return;
    (async () => {
      try {
        const [usersRes, vendorsRes, ordersRes] = await Promise.all([
          apiFetch('/api/admin/users'),
          apiFetch('/api/admin/vendors'),
          apiFetch('/api/orders'),
        ]);
        if (!usersRes.ok) throw new Error(await errorMessage(usersRes, 'Failed to fetch users'));
        if (!vendorsRes.ok) throw new Error(await errorMessage(vendorsRes, 'Failed to fetch vendors'));
        if (!ordersRes.ok) throw new Error(await errorMessage(ordersRes, 'Failed to fetch orders'));
        setUsers(await usersRes.json());
        setVendors(await vendorsRes.json());
        setOrders(await ordersRes.json());
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data');
      } finally {
        setLoading(false);
      }
    })();
  }, [ready]);

  const handleDeleteUser = async (target: AdminUser) => {
    if (!confirm(`Delete ${target.name} (${target.email})? Their orders and data are removed too.`)) return;
    setError('');
    const res = await apiFetch(`/api/admin/users?id=${target.id}`, { method: 'DELETE' });
    if (!res.ok) return setError(await errorMessage(res, 'Failed to delete user'));
    setUsers((prev) => prev.filter((u) => u.id !== target.id));
    setVendors((prev) => prev.filter((v) => v.user.id !== target.id));
  };

  const handleDeleteVendor = async (vendor: AdminVendor) => {
    if (!confirm(`Delete vendor ${vendor.businessName}? Their login, products and orders are removed too.`)) return;
    setError('');
    const res = await apiFetch(`/api/admin/vendors?id=${vendor.id}`, { method: 'DELETE' });
    if (!res.ok) return setError(await errorMessage(res, 'Failed to delete vendor'));
    setVendors((prev) => prev.filter((v) => v.id !== vendor.id));
    setUsers((prev) => prev.filter((u) => u.id !== vendor.user.id));
  };

  if (!ready) return <Loading />;

  const q = search.trim().toLowerCase();
  const shownUsers = q ? users.filter((u) => `${u.name} ${u.email} ${u.role}`.toLowerCase().includes(q)) : users;
  const shownVendors = q
    ? vendors.filter((v) => `${v.businessName} ${v.category} ${v.user.email} ${v.address}`.toLowerCase().includes(q))
    : vendors;
  const shownOrders = q
    ? orders.filter((o) => `#${o.id} ${o.user.name} ${o.vendor.businessName} ${o.status}`.toLowerCase().includes(q))
    : orders;
  const revenue = orders.filter((o) => o.status !== 'CANCELLED').reduce((sum, o) => sum + o.totalAmount, 0);

  const th = 'text-left py-3 px-4 font-semibold text-gray-800 whitespace-nowrap';
  const td = 'py-3 px-4';

  return (
    <PageShell
      title="Admin Dashboard"
      subtitle={user ? `Signed in as ${user.name}` : undefined}
      actions={<HeaderButton onClick={signOut}>Logout</HeaderButton>}
      nav={
        <>
          <TabButton active={activeTab === 'users'} onClick={() => setActiveTab('users')}>
            Maintain Users
          </TabButton>
          <TabButton active={activeTab === 'vendors'} onClick={() => setActiveTab('vendors')}>
            Maintain Vendors
          </TabButton>
          <TabButton active={activeTab === 'orders'} onClick={() => setActiveTab('orders')}>
            All Orders
          </TabButton>
        </>
      }
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          ['Total users', users.length],
          ['Total vendors', vendors.length],
          ['Total orders', orders.length],
          ['Order value', formatINR(revenue)],
        ].map(([label, value]) => (
          <div key={label} className="card">
            <p className="text-gray-600 text-sm font-semibold mb-1">{label}</p>
            <p className="text-2xl sm:text-3xl font-bold text-primary break-words">{value}</p>
          </div>
        ))}
      </div>

      {error && <Alert>{error}</Alert>}

      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search by name, email, status..."
        className="input-field mb-6 sm:max-w-md"
        aria-label="Search"
      />

      {loading ? (
        <Loading />
      ) : (
        <div className="card">
          {activeTab === 'users' && (
            <>
              <h2 className="text-2xl font-bold text-gray-800 mb-6">All Users</h2>
              {shownUsers.length === 0 ? (
                <p className="text-center py-10 text-gray-600">No users found</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className={th}>ID</th>
                        <th className={th}>Name</th>
                        <th className={th}>Email</th>
                        <th className={th}>Role</th>
                        <th className={th}>Orders</th>
                        <th className={th}>Joined</th>
                        <th className={`${th} text-right`}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shownUsers.map((u) => (
                        <tr key={u.id} className="border-b hover:bg-gray-50">
                          <td className={td}>#{u.id}</td>
                          <td className={`${td} font-medium text-gray-800`}>{u.name}</td>
                          <td className={`${td} text-gray-600`}>{u.email}</td>
                          <td className={td}>
                            <span className={`px-3 py-1 rounded-full text-sm font-semibold ${ROLE_STYLES[u.role]}`}>
                              {u.role}
                            </span>
                          </td>
                          <td className={td}>{u._count.orders}</td>
                          <td className={`${td} text-gray-600 text-sm`}>
                            {new Date(u.createdAt).toLocaleDateString('en-IN')}
                          </td>
                          <td className={`${td} text-right`}>
                            {u.id === user?.id ? (
                              <span className="text-sm text-gray-400">You</span>
                            ) : (
                              <button
                                onClick={() => handleDeleteUser(u)}
                                className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded transition-colors"
                              >
                                Delete
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {activeTab === 'vendors' && (
            <>
              <h2 className="text-2xl font-bold text-gray-800 mb-6">All Vendors</h2>
              {shownVendors.length === 0 ? (
                <p className="text-center py-10 text-gray-600">No vendors found</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className={th}>ID</th>
                        <th className={th}>Business Name</th>
                        <th className={th}>Category</th>
                        <th className={th}>Owner Email</th>
                        <th className={th}>Address</th>
                        <th className={th}>Products</th>
                        <th className={th}>Orders</th>
                        <th className={`${th} text-right`}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shownVendors.map((v) => (
                        <tr key={v.id} className="border-b hover:bg-gray-50">
                          <td className={td}>#{v.id}</td>
                          <td className={`${td} font-medium text-gray-800`}>{v.businessName}</td>
                          <td className={td}>
                            <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm whitespace-nowrap">
                              {CATEGORY_LABELS[v.category]?.icon} {CATEGORY_LABELS[v.category]?.label ?? v.category}
                            </span>
                          </td>
                          <td className={`${td} text-gray-600`}>{v.user.email}</td>
                          <td className={`${td} text-gray-600 text-sm`}>{v.address}</td>
                          <td className={td}>{v._count.products}</td>
                          <td className={td}>{v._count.orders}</td>
                          <td className={`${td} text-right`}>
                            <button
                              onClick={() => handleDeleteVendor(v)}
                              className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded transition-colors"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {activeTab === 'orders' && (
            <>
              <h2 className="text-2xl font-bold text-gray-800 mb-6">All Orders</h2>
              {shownOrders.length === 0 ? (
                <p className="text-center py-10 text-gray-600">No orders found</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className={th}>Order</th>
                        <th className={th}>Customer</th>
                        <th className={th}>Vendor</th>
                        <th className={th}>Date</th>
                        <th className={th}>Status</th>
                        <th className={`${th} text-right`}>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shownOrders.map((o) => (
                        <tr key={o.id} className="border-b hover:bg-gray-50">
                          <td className={td}>#{o.id}</td>
                          <td className={`${td} text-gray-800`}>{o.user.name}</td>
                          <td className={`${td} text-gray-600`}>{o.vendor.businessName}</td>
                          <td className={`${td} text-gray-600 text-sm`}>
                            {new Date(o.createdAt).toLocaleDateString('en-IN')}
                          </td>
                          <td className={td}>
                            <StatusBadge status={o.status} />
                          </td>
                          <td className={`${td} text-right font-semibold`}>{formatINR(o.totalAmount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </PageShell>
  );
}
