'use client';

import Link from 'next/link';

export default function OrderSuccessPage() {
  return (
    <div className="container-page flex items-center justify-center px-4">
      <div className="card max-w-md text-center py-12 px-8">
        <div className="text-6xl mb-6">✅</div>
        <h1 className="text-3xl font-bold text-gray-800 mb-4">Order Placed Successfully!</h1>
        <p className="text-gray-600 mb-8">
          Thank you for your order. You can follow each vendor&apos;s progress on the My Orders page.
        </p>

        <div className="space-y-3">
          <Link href="/user/my-orders" className="btn-primary block w-full">
            View My Orders
          </Link>
          <Link href="/user/home" className="btn-secondary block w-full">
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
