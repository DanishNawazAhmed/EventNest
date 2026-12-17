'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useRequireAuth } from '@/components/useRequireAuth';
import PageShell, { Alert, HeaderLink, Loading } from '@/components/PageShell';
import ProductForm, { ProductFormValues } from '@/components/ProductForm';
import { apiFetch, errorMessage } from '@/lib/api';

export default function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { ready } = useRequireAuth('VENDOR');
  const [initial, setInitial] = useState<ProductFormValues | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!ready) return;
    (async () => {
      try {
        // Load the product and the vendor's own shop to confirm ownership.
        const [productRes, meRes] = await Promise.all([apiFetch(`/api/products/${id}`), apiFetch('/api/vendors/me')]);
        if (!productRes.ok) throw new Error(await errorMessage(productRes, 'Product not found'));
        if (!meRes.ok) throw new Error(await errorMessage(meRes, 'Could not load your shop'));
        const product = await productRes.json();
        const me = await meRes.json();
        if (product.vendorId !== me.vendor.id) throw new Error('You can only edit your own products');
        setInitial({
          productName: product.name,
          price: String(product.price),
          imageUrl: product.imageUrl || '',
          description: product.description || '',
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load product');
      } finally {
        setLoading(false);
      }
    })();
  }, [ready, id]);

  const handleSubmit = async (values: ProductFormValues) => {
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const response = await apiFetch(`/api/products/${id}`, { method: 'PUT', body: JSON.stringify(values) });
      if (!response.ok) {
        setError(await errorMessage(response, 'Failed to update product'));
        return false;
      }
      setSuccess('Product updated. Taking you back to your items...');
      setTimeout(() => router.push('/vendor/dashboard'), 1200);
      return true;
    } catch {
      setError('Something went wrong. Please try again.');
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  if (!ready) return <Loading />;

  return (
    <PageShell
      title="Update Product"
      maxWidth="max-w-3xl"
      actions={<HeaderLink href="/vendor/dashboard">Back to Dashboard</HeaderLink>}
    >
      <div className="card">
        {error && <Alert>{error}</Alert>}
        {success && <Alert kind="success">{success}</Alert>}
        {loading ? (
          <Loading label="Loading product..." />
        ) : (
          initial && (
            <ProductForm
              initial={initial}
              submitLabel="Save Changes"
              busyLabel="Saving..."
              busy={submitting}
              onSubmit={handleSubmit}
            />
          )
        )}
      </div>
    </PageShell>
  );
}
