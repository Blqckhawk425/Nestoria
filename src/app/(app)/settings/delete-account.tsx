'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/primitives';

export function DeleteAccount({ isOwner }: { isOwner: boolean }) {
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (isOwner) return <p className="mt-3 text-sm text-muted">You own a family. Transfer ownership or delete it from the Family page first.</p>;
  async function submit() {
    setBusy(true);
    setError(null);
    const res = await fetch('/api/account/delete', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ confirm }) });
    if (res.ok) window.location.href = '/';
    else setError((await res.json().catch(() => ({}))).error ?? 'Could not delete your account.');
    setBusy(false);
  }
  return (
    <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
      <label htmlFor="del-acc" className="sr-only">Type DELETE to confirm</label>
      <Input id="del-acc" placeholder='Type "DELETE" to confirm' value={confirm} onChange={(e) => setConfirm(e.target.value)} className="sm:max-w-xs" />
      <Button variant="danger" disabled={confirm !== 'DELETE' || busy} onClick={submit}>{busy ? 'Deleting…' : 'Delete my account'}</Button>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}
