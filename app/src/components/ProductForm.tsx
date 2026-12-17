'use client';

import { useState } from 'react';

export interface ProductFormValues {
  productName: string;
  price: string;
  imageUrl: string;
  description: string;
}

export const EMPTY_PRODUCT: ProductFormValues = { productName: '', price: '', imageUrl: '', description: '' };

/** Shared add/edit product form with a live image preview. */
export default function ProductForm({
  initial = EMPTY_PRODUCT,
  submitLabel,
  busyLabel,
  busy,
  onSubmit,
}: {
  initial?: ProductFormValues;
  submitLabel: string;
  busyLabel: string;
  busy: boolean;
  onSubmit: (values: ProductFormValues) => Promise<boolean>;
}) {
  const [values, setValues] = useState<ProductFormValues>(initial);
  const [previewFailed, setPreviewFailed] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    if (name === 'imageUrl') setPreviewFailed(false);
    setValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onSubmit(values);
    if (ok && initial === EMPTY_PRODUCT) setValues(EMPTY_PRODUCT);
  };

  const showPreview = /^https?:\/\//i.test(values.imageUrl.trim()) && !previewFailed;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="productName" className="block text-sm font-medium text-gray-700 mb-2">
          Product Name
        </label>
        <input
          id="productName"
          type="text"
          name="productName"
          value={values.productName}
          onChange={handleChange}
          placeholder="Enter product name"
          className="input-field"
          required
          maxLength={120}
          disabled={busy}
        />
      </div>

      <div>
        <label htmlFor="price" className="block text-sm font-medium text-gray-700 mb-2">
          Price (₹)
        </label>
        <input
          id="price"
          type="number"
          name="price"
          value={values.price}
          onChange={handleChange}
          placeholder="Enter price"
          className="input-field"
          step="0.01"
          min="0.01"
          max="10000000"
          required
          disabled={busy}
        />
      </div>

      <div>
        <label htmlFor="imageUrl" className="block text-sm font-medium text-gray-700 mb-2">
          Product Image URL (optional)
        </label>
        <input
          id="imageUrl"
          type="url"
          name="imageUrl"
          value={values.imageUrl}
          onChange={handleChange}
          placeholder="https://example.com/image.jpg"
          className="input-field"
          disabled={busy}
        />
        {showPreview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={values.imageUrl.trim()}
            alt="Preview"
            onError={() => setPreviewFailed(true)}
            className="mt-3 h-40 w-full object-cover rounded-lg border"
          />
        )}
        {previewFailed && <p className="mt-2 text-sm text-yellow-700">That image could not be loaded.</p>}
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          value={values.description}
          onChange={handleChange}
          placeholder="Enter product description"
          className="input-field"
          rows={4}
          maxLength={1000}
          disabled={busy}
        />
      </div>

      <button type="submit" className="btn-primary w-full disabled:opacity-50" disabled={busy}>
        {busy ? busyLabel : submitLabel}
      </button>
    </form>
  );
}
