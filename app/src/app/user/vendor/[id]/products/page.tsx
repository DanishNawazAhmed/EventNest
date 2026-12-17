'use client';

import { use, useEffect, useState } from 'react';
import { useRequireAuth } from '@/components/useRequireAuth';
import PageShell, { HeaderLink, Loading } from '@/components/PageShell';
import ProductCard, { Product } from '@/components/ProductCard';
import { CATEGORY_LABELS } from '@/lib/status';
import { useCartStore } from '@/store/cartStore';

interface Vendor {
  id: number;
  businessName: string;
  category: string;
  address: string;
}

export default function VendorProducts({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { ready } = useRequireAuth('USER');
  const cartCount = useCartStore((s) => s.items.reduce((n, i) => n + i.quantity, 0));
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [sort, setSort] = useState('newest');
  const [filter, setFilter] = useState('');

  useEffect(() => {
    if (!ready) return;
    const vendorId = Number(id);
    if (!Number.isInteger(vendorId) || vendorId <= 0) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    (async () => {
      try {
        const [vendorRes, productsRes] = await Promise.all([
          fetch(`/api/vendors?id=${vendorId}`),
          fetch(`/api/products?vendorId=${vendorId}&sort=${sort}`),
        ]);
        const vendors: Vendor[] = vendorRes.ok ? await vendorRes.json() : [];
        if (!vendors[0]) {
          setNotFound(true);
          return;
        }
        setVendor(vendors[0]);
        setProducts(productsRes.ok ? await productsRes.json() : []);
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    })();
  }, [ready, id, sort]);

  if (!ready || loading) return <Loading label="Loading vendor products..." />;

  if (notFound || !vendor) {
    return (
      <PageShell title="Vendor not found" actions={<HeaderLink href="/user/marketplace">Back to Vendors</HeaderLink>}>
        <p className="text-gray-600">This vendor does not exist or was removed.</p>
      </PageShell>
    );
  }

  const shown = filter.trim()
    ? products.filter((p) =>
        `${p.name} ${p.description ?? ''}`.toLowerCase().includes(filter.trim().toLowerCase())
      )
    : products;
  const category = CATEGORY_LABELS[vendor.category];

  return (
    <PageShell
      title={vendor.businessName}
      subtitle={`${category ? `${category.icon} ${category.label} · ` : ''}📍 ${vendor.address}`}
      actions={
        <>
          <HeaderLink href="/user/marketplace">← Vendors</HeaderLink>
          <HeaderLink href="/user/cart">Cart ({cartCount})</HeaderLink>
        </>
      }
    >
      {products.length === 0 ? (
        <p className="text-gray-600 text-center py-10">No products available from this vendor.</p>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row gap-3 mb-8">
            <input
              type="search"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter this vendor's products"
              className="input-field flex-1"
              aria-label="Filter products"
            />
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="input-field sm:w-48" aria-label="Sort">
              <option value="newest">Newest</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="name">Name A–Z</option>
            </select>
          </div>
          {shown.length === 0 ? (
            <p className="text-gray-600">No products match “{filter}”.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {shown.map((product) => (
                <ProductCard key={product.id} product={{ ...product, vendor: product.vendor ?? { ...vendor } }} />
              ))}
            </div>
          )}
        </>
      )}
    </PageShell>
  );
}
