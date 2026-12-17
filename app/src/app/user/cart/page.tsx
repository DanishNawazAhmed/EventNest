'use client';

import Link from 'next/link';
import { useCartStore } from '@/store/cartStore';
import { useRequireAuth } from '@/components/useRequireAuth';
import PageShell, { HeaderLink, Loading } from '@/components/PageShell';
import { formatINR } from '@/lib/api';

export default function CartPage() {
  const { ready } = useRequireAuth('USER');
  const { items, removeItem, updateQuantity, clearCart } = useCartStore();
  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  if (!ready) return <Loading />;

  return (
    <PageShell title="Shopping Cart" actions={<HeaderLink href="/user/home">Back to Home</HeaderLink>}>
      {items.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-gray-600 text-lg mb-4">Your cart is empty</p>
          <Link href="/user/marketplace" className="btn-primary inline-block">
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => (
              <div key={item.productId} className="card flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-800">{item.name}</p>
                  {item.vendorName && <p className="text-xs text-gray-500">by {item.vendorName}</p>}
                  <p className="text-sm text-gray-600 mt-1">{formatINR(item.price)} each</p>
                </div>
                <div className="flex items-center gap-2" aria-label={`Quantity for ${item.name}`}>
                  <button
                    onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                    className="w-8 h-8 bg-gray-200 rounded hover:bg-gray-300"
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <span className="w-10 text-center font-medium">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                    className="w-8 h-8 bg-gray-200 rounded hover:bg-gray-300"
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
                <p className="font-semibold sm:w-28 sm:text-right">{formatINR(item.price * item.quantity)}</p>
                <button
                  onClick={() => removeItem(item.productId)}
                  className="text-red-600 hover:text-red-800 font-semibold text-sm"
                >
                  Remove
                </button>
              </div>
            ))}

            <div className="flex flex-wrap gap-3 pt-2">
              <Link href="/user/marketplace" className="btn-secondary">
                Continue Shopping
              </Link>
              <button
                onClick={() => confirm('Remove all items from your cart?') && clearCart()}
                className="px-4 py-2 rounded-lg font-semibold text-red-600 hover:bg-red-50"
              >
                Empty cart
              </button>
            </div>
          </div>

          <div>
            <div className="card lg:sticky lg:top-6">
              <h2 className="text-2xl font-bold text-gray-800 mb-6">Order Summary</h2>
              <div className="space-y-3 mb-6 border-b pb-4">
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
                <span className="font-bold text-gray-800">Grand Total:</span>
                <span className="text-2xl font-bold text-primary">{formatINR(total)}</span>
              </div>
              <Link href="/user/checkout" className="btn-primary block w-full text-center">
                Proceed to Checkout
              </Link>
            </div>
          </div>
        </div>
      )}
    </PageShell>
  );
}
