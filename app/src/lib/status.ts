// Order status helpers shared by the buyer and vendor pages.

export const STATUS_FLOW = [
  'PENDING',
  'RECEIVED',
  'READY_FOR_SHIPPING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
] as const;

/** Every status a vendor can pick, in display order. */
export const ORDER_STATUS_OPTIONS = [...STATUS_FLOW, 'CANCELLED'] as const;

export const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pending',
  RECEIVED: 'Received',
  READY_FOR_SHIPPING: 'Ready for shipping',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

export const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  RECEIVED: 'bg-blue-100 text-blue-800',
  READY_FOR_SHIPPING: 'bg-indigo-100 text-indigo-800',
  OUT_FOR_DELIVERY: 'bg-purple-100 text-purple-800',
  DELIVERED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-red-100 text-red-800',
};

export const CATEGORY_LABELS: Record<string, { icon: string; label: string }> = {
  CATERING: { icon: '🍽️', label: 'Catering' },
  FLORIST: { icon: '🌹', label: 'Florist' },
  DECORATION: { icon: '🎨', label: 'Decoration' },
  LIGHTING: { icon: '💡', label: 'Lighting' },
};

export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}
