'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRequireAuth } from '@/components/useRequireAuth';
import PageShell, { HeaderLink, Loading } from '@/components/PageShell';
import ProductCard, { Product } from '@/components/ProductCard';
import { CATEGORY_LABELS } from '@/lib/status';
import { useCartStore } from '@/store/cartStore';

interface VendorSummary {
  id: number;
  businessName: string;
  category: string;
  address: string;
  _count: { products: number };
}

export default function Marketplace() {
  const { ready } = useRequireAuth('USER');
  const cartCount = useCartStore((s) => s.items.reduce((n, i) => n + i.quantity, 0));
  const [vendors, setVendors] = useState<VendorSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('newest');
  const [results, setResults] = useState<Product[] | null>(null);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!ready) return;
    fetch('/api/vendors')
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then(setVendors)
      .catch(() => setError('Could not load vendors. Please refresh.'))
      .finally(() => setLoading(false));
  }, [ready]);

  // Search all products (debounced).
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults(null);
      return;
    }
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/products?q=${encodeURIComponent(q)}&sort=${sort}`);
        setResults(res.ok ? await res.json() : []);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query, sort]);

  if (!ready) return <Loading />;

  const countFor = (category: string) => vendors.filter((v) => v.category === category).length;
  const shownVendors = selectedCategory ? vendors.filter((v) => v.category === selectedCategory) : [];

  return (
    <PageShell
      title="Browse Vendors"
      actions={
        <>
          <HeaderLink href="/user/cart">Cart ({cartCount})</HeaderLink>
          <HeaderLink href="/user/home">Home</HeaderLink>
        </>
      }
    >
      <div className="flex flex-col sm:flex-row gap-3 mb-10">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="🔍 Search all products, e.g. roses, buffet, fairy lights"
          className="input-field flex-1"
          aria-label="Search products"
        />
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="input-field sm:w-48" aria-label="Sort">
          <option value="newest">Newest</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
          <option value="name">Name A–Z</option>
        </select>
      </div>

      {error && <p className="text-red-600 mb-6">{error}</p>}

      {results !== null || searching ? (
        <section>
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Search results for “{query.trim()}”</h2>
          {searching ? (
            <Loading label="Searching..." />
          ) : results && results.length === 0 ? (
            <p className="text-gray-600">No products match your search.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {results?.map((p) => <ProductCard key={p.id} product={p} showVendor />)}
            </div>
          )}
        </section>
      ) : !selectedCategory ? (
        <section>
          <h2 className="text-2xl font-bold text-gray-800 mb-8">Select a Category</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {Object.entries(CATEGORY_LABELS).map(([category, { icon, label }]) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className="card hover:shadow-lg transition-shadow text-center p-6 sm:p-8"
              >
                <p className="text-5xl mb-4">{icon}</p>
                <h3 className="text-xl font-bold text-gray-800">{label}</h3>
                <p className="text-sm text-gray-500 mt-1">
                  {loading ? '…' : `${countFor(category)} vendor${countFor(category) !== 1 ? 's' : ''}`}
                </p>
              </button>
            ))}
          </div>
        </section>
      ) : (
        <section>
          <button onClick={() => setSelectedCategory(null)} className="text-primary font-semibold hover:underline mb-4">
            ← Back to Categories
          </button>
          <h2 className="text-3xl font-bold text-gray-800 mb-8">
            {CATEGORY_LABELS[selectedCategory].icon} {CATEGORY_LABELS[selectedCategory].label}
          </h2>

          {loading ? (
            <Loading label="Loading vendors..." />
          ) : shownVendors.length === 0 ? (
            <p className="text-gray-600 text-center py-10">No vendors found in this category.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {shownVendors.map((vendor) => (
                <Link
                  key={vendor.id}
                  href={`/user/vendor/${vendor.id}/products`}
                  className="card block hover:shadow-lg transition-shadow"
                >
                  <h3 className="text-xl font-bold text-gray-800 mb-1">{vendor.businessName}</h3>
                  <p className="text-sm text-gray-500 mb-3">📍 {vendor.address}</p>
                  <p className="text-gray-600 mb-4">{vendor._count.products} products available</p>
                  <p className="text-primary font-semibold">View Products →</p>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}
    </PageShell>
  );
}
