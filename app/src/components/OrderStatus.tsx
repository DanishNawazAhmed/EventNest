'use client';

import { STATUS_COLORS, STATUS_FLOW, statusLabel } from '@/lib/status';

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block px-3 py-1 rounded-full text-sm font-semibold whitespace-nowrap ${
        STATUS_COLORS[status] ?? 'bg-gray-100 text-gray-800'
      }`}
    >
      {statusLabel(status)}
    </span>
  );
}

/** Step-by-step progress bar: Pending → Received → … → Delivered. */
export function OrderTimeline({ status }: { status: string }) {
  if (status === 'CANCELLED') {
    return <p className="text-sm text-red-700 bg-red-50 rounded-lg p-3">This order was cancelled.</p>;
  }
  const current = STATUS_FLOW.indexOf(status as (typeof STATUS_FLOW)[number]);

  return (
    <ol className="flex items-start w-full" aria-label="Order progress">
      {STATUS_FLOW.map((step, i) => {
        const done = i <= current;
        return (
          <li key={step} className="flex-1 flex flex-col items-center text-center relative">
            {i > 0 && (
              <span
                className={`absolute top-3 right-1/2 w-full h-1 ${i <= current ? 'bg-green-500' : 'bg-gray-200'}`}
                aria-hidden
              />
            )}
            <span
              className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                done ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-500'
              } ${i === current ? 'ring-4 ring-green-100' : ''}`}
            >
              {done ? '✓' : i + 1}
            </span>
            <span className={`mt-2 text-[11px] sm:text-xs leading-tight ${done ? 'text-gray-800 font-medium' : 'text-gray-400'}`}>
              {statusLabel(step)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
