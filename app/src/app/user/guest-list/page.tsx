'use client';

import { useEffect, useState } from 'react';
import { useRequireAuth } from '@/components/useRequireAuth';
import PageShell, { Alert, HeaderLink, Loading } from '@/components/PageShell';
import { apiFetch, errorMessage } from '@/lib/api';

interface Guest {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  rsvp: 'INVITED' | 'ATTENDING' | 'DECLINED';
}

const RSVP_STYLES: Record<Guest['rsvp'], string> = {
  INVITED: 'bg-yellow-100 text-yellow-800',
  ATTENDING: 'bg-green-100 text-green-800',
  DECLINED: 'bg-red-100 text-red-800',
};

const RSVP_LABELS: Record<Guest['rsvp'], string> = {
  INVITED: 'Invited',
  ATTENDING: 'Attending',
  DECLINED: 'Declined',
};

export default function GuestListPage() {
  const { ready } = useRequireAuth('USER');
  const [guests, setGuests] = useState<Guest[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', email: '', phone: '' });
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!ready) return;
    (async () => {
      try {
        const res = await apiFetch('/api/guests');
        if (!res.ok) throw new Error(await errorMessage(res, 'Failed to load guests'));
        setGuests(await res.json());
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load guests');
      } finally {
        setLoading(false);
      }
    })();
  }, [ready]);

  const addGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await apiFetch('/api/guests', { method: 'POST', body: JSON.stringify(form) });
      if (!res.ok) {
        setError(await errorMessage(res, 'Could not add guest'));
        return;
      }
      const guest = await res.json();
      setGuests((prev) => [...prev, guest]);
      setForm({ name: '', email: '', phone: '' });
    } finally {
      setSaving(false);
    }
  };

  const setRsvp = async (id: number, rsvp: Guest['rsvp']) => {
    const before = guests;
    setGuests((prev) => prev.map((g) => (g.id === id ? { ...g, rsvp } : g)));
    const res = await apiFetch(`/api/guests/${id}`, { method: 'PATCH', body: JSON.stringify({ rsvp }) });
    if (!res.ok) {
      setGuests(before);
      setError(await errorMessage(res, 'Could not update RSVP'));
    }
  };

  const removeGuest = async (id: number) => {
    if (!confirm('Remove this guest?')) return;
    const res = await apiFetch(`/api/guests/${id}`, { method: 'DELETE' });
    if (res.ok) setGuests((prev) => prev.filter((g) => g.id !== id));
    else setError(await errorMessage(res, 'Could not remove guest'));
  };

  const exportCsv = () => {
    const escape = (v: string | null) => `"${(v ?? '').replace(/"/g, '""')}"`;
    const rows = [
      ['Name', 'Email', 'Phone', 'RSVP'],
      ...guests.map((g) => [g.name, g.email, g.phone, RSVP_LABELS[g.rsvp]]),
    ];
    const blob = new Blob([rows.map((r) => r.map(escape).join(',')).join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'guest-list.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!ready) return <Loading />;

  const counts = {
    total: guests.length,
    ATTENDING: guests.filter((g) => g.rsvp === 'ATTENDING').length,
    INVITED: guests.filter((g) => g.rsvp === 'INVITED').length,
    DECLINED: guests.filter((g) => g.rsvp === 'DECLINED').length,
  };
  const shown = search.trim()
    ? guests.filter((g) =>
        `${g.name} ${g.email ?? ''} ${g.phone ?? ''}`.toLowerCase().includes(search.trim().toLowerCase())
      )
    : guests;

  return (
    <PageShell
      title="Guest List"
      subtitle="Invite guests and keep track of who is coming"
      actions={<HeaderLink href="/user/home">Back to Home</HeaderLink>}
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          ['Total guests', counts.total, 'text-primary'],
          ['Attending', counts.ATTENDING, 'text-green-600'],
          ['Awaiting reply', counts.INVITED, 'text-yellow-600'],
          ['Declined', counts.DECLINED, 'text-red-600'],
        ].map(([label, value, color]) => (
          <div key={label as string} className="card">
            <p className="text-gray-600 text-sm font-semibold mb-1">{label}</p>
            <p className={`text-3xl font-bold ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      {error && <Alert>{error}</Alert>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <form onSubmit={addGuest} className="card space-y-4 h-fit">
          <h2 className="text-xl font-bold text-gray-800">Add a guest</h2>
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Guest name *"
            className="input-field"
            required
            maxLength={100}
            aria-label="Guest name"
          />
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="Email (optional)"
            className="input-field"
            aria-label="Guest email"
          />
          <input
            type="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="Phone (optional)"
            className="input-field"
            aria-label="Guest phone"
          />
          <button type="submit" disabled={saving} className="btn-primary w-full disabled:opacity-50">
            {saving ? 'Adding...' : 'Add Guest'}
          </button>
        </form>

        <div className="lg:col-span-2 card">
          <div className="flex flex-wrap gap-3 items-center justify-between mb-4">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search guests"
              className="input-field sm:max-w-xs"
              aria-label="Search guests"
            />
            <button onClick={exportCsv} disabled={guests.length === 0} className="btn-secondary disabled:opacity-50">
              ⬇ Export CSV
            </button>
          </div>

          {loading ? (
            <Loading label="Loading guests..." />
          ) : guests.length === 0 ? (
            <p className="text-gray-600 text-center py-10">No guests yet. Add your first guest on the left.</p>
          ) : (
            <ul className="divide-y">
              {shown.map((g) => (
                <li key={g.id} className="py-3 flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-800">{g.name}</p>
                    <p className="text-sm text-gray-500 truncate">
                      {[g.email, g.phone].filter(Boolean).join(' · ') || 'No contact details'}
                    </p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold w-fit ${RSVP_STYLES[g.rsvp]}`}>
                    {RSVP_LABELS[g.rsvp]}
                  </span>
                  <select
                    value={g.rsvp}
                    onChange={(e) => setRsvp(g.id, e.target.value as Guest['rsvp'])}
                    className="input-field sm:w-36 py-1"
                    aria-label={`RSVP for ${g.name}`}
                  >
                    <option value="INVITED">Invited</option>
                    <option value="ATTENDING">Attending</option>
                    <option value="DECLINED">Declined</option>
                  </select>
                  <button onClick={() => removeGuest(g.id)} className="text-red-600 hover:text-red-800 text-sm font-semibold">
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </PageShell>
  );
}
