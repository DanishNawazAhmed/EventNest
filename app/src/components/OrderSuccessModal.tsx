'use client';

import Link from 'next/link';
import { formatINR } from '@/lib/api';

export interface SuccessData {
  totalAmount: number;
  orderIds: number[];
  shippingDetails: {
    name: string;
    address: string;
    city: string;
    state: string;
    pinCode: string;
    paymentMethod: string;
  };
}

/** Shown after checkout succeeds. */
export default function OrderSuccessModal({ data }: { data: SuccessData }) {
  const { totalAmount, orderIds, shippingDetails } = data;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true">
      <div className="bg-white rounded-lg shadow-2xl p-6 sm:p-8 w-full max-w-md max-h-full overflow-y-auto">
        <div className="text-center mb-6">
          <div className="text-6xl mb-4">🎉</div>
          <h2 className="text-3xl font-bold text-gray-800 mb-2">THANK YOU!</h2>
          <p className="text-gray-600">
            Your order{orderIds.length > 1 ? 's have' : ' has'} been placed successfully
          </p>
          <p className="text-sm text-gray-500 mt-1">
            Order {orderIds.map((id) => `#${id}`).join(', ')}
          </p>
        </div>

        <div className="bg-primary text-white rounded-lg p-6 mb-6 text-center">
          <p className="text-blue-100 mb-2">TOTAL AMOUNT</p>
          <p className="text-4xl font-bold">{formatINR(totalAmount)}</p>
        </div>

        <div className="bg-gray-50 rounded-lg p-6 mb-6">
          <h3 className="font-bold text-gray-800 mb-4">Shipping Details</h3>
          <div className="space-y-3 text-sm">
            <div>
              <p className="text-gray-600">Name</p>
              <p className="font-semibold text-gray-800">{shippingDetails.name}</p>
            </div>
            <div>
              <p className="text-gray-600">Address</p>
              <p className="font-semibold text-gray-800">
                {shippingDetails.address}, {shippingDetails.city}, {shippingDetails.state} - {shippingDetails.pinCode}
              </p>
            </div>
            <div>
              <p className="text-gray-600">Payment Method</p>
              <p className="font-semibold text-gray-800">
                {shippingDetails.paymentMethod === 'CASH' ? 'Cash on Delivery' : 'UPI Payment'}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <Link href="/user/my-orders" className="btn-primary block w-full py-3 text-lg text-center">
            Track My Orders
          </Link>
          <Link href="/user/marketplace" className="btn-secondary block w-full py-3 text-center">
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
