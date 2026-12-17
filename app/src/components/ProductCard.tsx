'use client';

import { useState } from 'react';
import { useCartStore } from '@/store/cartStore';
import { formatINR } from '@/lib/api';
import { CATEGORY_LABELS } from '@/lib/status';

export interface Product {
  id: number;
  vendorId: number;
  name: string;
  price: number;
  imageUrl: string | null;
  description: string | null;
  vendor?: { id: number; businessName: string; category: string };
}

/** A product tile with an "Add to Cart" button. */
export default function ProductCard({ product, showVendor = false }: { product: Product; showVendor?: boolean }) {
  const addItem = useCartStore((s) => s.addItem);
  const inCart = useCartStore((s) => s.items.find((i) => i.productId === product.id)?.quantity ?? 0);
  const [added, setAdded] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const handleAdd = () => {
    addItem({
      productId: product.id,
      vendorId: product.vendorId,
      vendorName: product.vendor?.businessName,
      name: product.name,
      price: product.price,
      quantity: 1,
      imageUrl: product.imageUrl,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 900);
  };

  const icon = CATEGORY_LABELS[product.vendor?.category ?? '']?.icon ?? '🎁';

  return (
    <div className="card flex flex-col">
      {product.imageUrl && !imageFailed ? (
        // eslint-disable-next-line @next/next/no-img-element -- vendors paste any image URL
        <img
          src={product.imageUrl}
          alt={product.name}
          onError={() => setImageFailed(true)}
          className="w-full h-48 object-cover rounded-lg mb-4"
        />
      ) : (
        <div className="w-full h-48 rounded-lg mb-4 bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center text-6xl">
          {icon}
        </div>
      )}
      <h3 className="text-lg font-bold text-gray-800 mb-1">{product.name}</h3>
      {showVendor && product.vendor && (
        <p className="text-xs text-gray-500 mb-2">by {product.vendor.businessName}</p>
      )}
      {product.description && (
        <p className="text-gray-600 text-sm mb-3">
          {product.description.length > 100 ? `${product.description.slice(0, 100)}...` : product.description}
        </p>
      )}
      <p className="text-2xl font-bold text-primary mb-4 mt-auto">{formatINR(product.price)}</p>
      <button
        onClick={handleAdd}
        className={`btn-primary w-full transition-transform duration-150 ${added ? 'scale-95' : ''}`}
      >
        {added ? '✓ Added' : inCart > 0 ? `Add another (${inCart} in cart)` : 'Add to Cart'}
      </button>
    </div>
  );
}
