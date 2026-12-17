'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useCartStore } from '@/store/cartStore';
import { useRequireAuth } from '@/components/useRequireAuth';
import OrderSuccessModal, { SuccessData } from '@/components/OrderSuccessModal';
import PageShell, { Alert, HeaderLink, Loading } from '@/components/PageShell';
import { apiFetch, errorMessage, formatINR } from '@/lib/api';

export default function CheckoutPage() {
  const { ready, user } = useRequireAuth('USER');
  const { items, clearCart } = useCartStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState<SuccessData | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    address: '',
    city: '',
    state: '',
    pinCode: '',
    paymentMethod: 'CASH',
  });

  // Pre-fill name and email once the saved login has loaded.
  useEffect(() => {
    if (user) {
      setFormData((prev) => ({ ...prev, name: prev.name || user.name, email: prev.email || user.email }));
    }
  }, [user]);

  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const vendorCount = new Set(items.map((i) => i.vendorId)).size;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (items.length === 0) return setError('Your cart is empty');
    if (!/^\d{6}$/.test(formData.pinCode.trim())) return setError('Pin code must be 6 digits');

    setLoading(true);
    try {
      // One request: the server splits the cart per vendor and uses real prices.
      const response = await apiFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
          paymentMethod: formData.paymentMethod,
          shipping: {
            name: formData.name,
            email: formData.email,
            address: formData.address,
            city: formData.city,
            state: formData.state,
            pinCode: formData.pinCode.trim(),
          },
        }),
      });

      if (!response.ok) {
        setError(await errorMessage(response, 'Failed to place order'));
        return;
      }

      const data = await response.json();
      setSuccess({
        totalAmount: data.totalAmount,
        orderIds: data.orders.map((o: { id: number }) => o.id),
        shippingDetails: {
          name: formData.name,
          address: formData.address,
          city: formData.city,
          state: formData.state,
          pinCode: formData.pinCode.trim(),
          paymentMethod: formData.paymentMethod,
        },
      });
      clearCart();
    } catch (err) {
      console.error(err);
      setError('An error occurred while placing the order');
    } finally {
      setLoading(false);
    }
  };

  if (!ready) return <Loading />;

  if (success) return <OrderSuccessModal data={success} />;

  if (items.length === 0) {
    return (
      <PageShell title="Checkout" actions={<HeaderLink href="/user/home">Home</HeaderLink>}>
        <div className="card text-center py-12">
          <p className="text-gray-600 text-lg mb-4">Your cart is empty</p>
          <Link href="/user/marketplace" className="btn-primary inline-block">
            Continue Shopping
          </Link>
        </div>
      </PageShell>
    );
  }

  const field = (name: keyof typeof formData, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={name} className="block text-sm font-medium text-gray-700 mb-2">
        {label}
      </label>
      <input
        id={name}
        name={name}
        value={formData[name]}
        onChange={handleChange}
        className="input-field"
        required
        disabled={loading}
        {...props}
      />
    </div>
  );

  return (
    <PageShell title="Checkout" actions={<HeaderLink href="/user/cart">Back to Cart</HeaderLink>}>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <form onSubmit={handlePlaceOrder} className="space-y-6">
            {error && <Alert>{error}</Alert>}

            <div className="card">
              <h2 className="text-2xl font-bold text-gray-800 mb-6">Delivery Details</h2>
              <div className="space-y-4">
                {field('name', 'Full Name', { autoComplete: 'name' })}
                {field('email', 'Email', { type: 'email', autoComplete: 'email' })}
                {field('address', 'Address', { placeholder: 'Enter street address', autoComplete: 'street-address' })}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {field('city', 'City', { placeholder: 'City', autoComplete: 'address-level2' })}
                  {field('state', 'State', { placeholder: 'State', autoComplete: 'address-level1' })}
                </div>
                {field('pinCode', 'Pin Code', {
                  placeholder: '6-digit pin code',
                  inputMode: 'numeric',
                  pattern: '\\d{6}',
                  maxLength: 6,
                  autoComplete: 'postal-code',
                })}
              </div>
            </div>

            <div className="card">
              <h2 className="text-2xl font-bold text-gray-800 mb-6">Payment Method</h2>
              <div className="space-y-3">
                {[
                  ['CASH', 'Cash on Delivery'],
                  ['UPI', 'UPI Payment'],
                ].map(([value, label]) => (
                  <label key={value} className="flex items-center p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={value}
                      checked={formData.paymentMethod === value}
                      onChange={handleChange}
                      className="w-4 h-4"
                    />
                    <span className="ml-3 font-medium text-gray-700">{label}</span>
                  </label>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-3">Demo project: no real payment is taken.</p>
            </div>

            <button type="submit" className="btn-primary w-full py-3 text-lg disabled:opacity-50" disabled={loading}>
              {loading ? 'Placing Order...' : `Place Order · ${formatINR(total)}`}
            </button>
          </form>
        </div>

        <div>
          <div className="card lg:sticky lg:top-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Order Summary</h2>
            <div className="space-y-3 mb-6 border-b pb-4 max-h-96 overflow-y-auto">
              {items.map((item) => (
                <div key={item.productId} className="flex justify-between gap-3 text-sm">
                  <span className="text-gray-600">
                    {item.name} × {item.quantity}
                  </span>
                  <span className="font-semibold whitespace-nowrap">{formatINR(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between items-center mb-6 text-lg">
              <span className="font-bold text-gray-800">Total:</span>
              <span className="text-2xl font-bold text-primary">{formatINR(total)}</span>
            </div>
            {vendorCount > 1 && (
              <div className="bg-blue-50 p-4 rounded-lg text-sm text-blue-800">
                📦 Your cart has items from {vendorCount} vendors, so it will be split into {vendorCount} orders,
                one per vendor.
              </div>
            )}
          </div>
        </div>
      </div>
    </PageShell>
  );
}
