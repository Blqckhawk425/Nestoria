'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api/client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/context/ToastContext';

export default function MaintenanceDetailPage() {
  const { maintenanceId } = useParams() as { maintenanceId: string };
  const toast = useToast();
  const [m, setM] = useState<any>(null);
  const [evidenceForm, setEvidenceForm] = useState({ type: 'PHOTO', fileName: 'photo.jpg', mimeType: 'image/jpeg', sizeBytes: 1024, storageKey: 'evidence/placeholder' });
  const load = async () => {
    const res = await api.get<{ maintenance: any }>(`/maintenance/${maintenanceId}`);
    setM((res as any).maintenance ?? res);
  };
  useEffect(() => { load(); }, [maintenanceId]);
  const addEvidence = async () => {
    try {
      await api.post(`/maintenance/${maintenanceId}/evidence`, evidenceForm);
      toast.success('Evidence added'); await load();
    } catch (e: any) { toast.error('Evidence failed', e.message); }
  };
  const transition = async (toStatus: string) => {
    try { await api.post(`/maintenance/${maintenanceId}/status`, { toStatus }); toast.success(`Moved to ${toStatus}`); await load(); } catch (e: any) { toast.error('Transition failed', e.message); }
  };
  if (!m) return <div className="p-8 text-sm">Loading…</div>;
  return (
    <div className="space-y-6">
      <div><h1 className="font-bold text-xl">{m.title}</h1><p className="text-xs text-brand-charcoal-500">{m.description}</p><div className="flex gap-2 mt-2"><Badge>{m.status}</Badge><Badge variant="primary">{m.category}</Badge><Badge variant="emerald">{m.priority}</Badge></div></div>
      <Card><CardHeader><CardTitle>Evidence (photo/video/voice)</CardTitle><p className="text-xs text-brand-charcoal-500">Server validates MIME and size. StorageKey is the authorized storage path (not a public URL).</p></CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-2 text-xs">
            <select value={evidenceForm.type} onChange={(e) => setEvidenceForm({ ...evidenceForm, type: e.target.value })} className="px-2 py-1.5 rounded border"><option value="PHOTO">PHOTO</option><option value="VIDEO">VIDEO</option><option value="VOICE">VOICE</option><option value="DOCUMENT">DOCUMENT</option></select>
            <Input placeholder="fileName" value={evidenceForm.fileName} onChange={(e) => setEvidenceForm({ ...evidenceForm, fileName: e.target.value })}/>
            <Input placeholder="mimeType" value={evidenceForm.mimeType} onChange={(e) => setEvidenceForm({ ...evidenceForm, mimeType: e.target.value })}/>
            <Input type="number" placeholder="sizeBytes" value={String(evidenceForm.sizeBytes)} onChange={(e) => setEvidenceForm({ ...evidenceForm, sizeBytes: Number(e.target.value) })}/>
            <Button onClick={addEvidence} variant="primary" size="sm">Add Evidence</Button>
          </div>
          {m.evidences?.length===0 ? <p className="text-xs text-brand-charcoal-500 mt-3">No evidence yet. Attach photo/video/voice with authorized MIME.</p> : (
            <div className="mt-3 space-y-1">{m.evidences.map((ev: any) => <p key={ev.id} className="text-xs">{ev.type} • {ev.fileName} • {ev.mimeType} • {(ev.sizeBytes/1024).toFixed(1)}KB • {ev.storageKey}</p>)}</div>
          )}
        </CardContent>
      </Card>
      <Card><CardHeader><CardTitle>Status History (audit trail)</CardTitle></CardHeader>
        <CardContent>{m.history?.length===0 ? <p className="text-xs">No history</p> : <div className="space-y-1">{m.history.map((h: any) => <p key={h.id} className="text-xs">{h.fromStatus ?? '—'} → {h.toStatus} <span className="text-brand-charcoal-400">{new Date(h.createdAt).toLocaleString()}</span></p>)}</div>}</CardContent>
      </Card>
      <Card><CardHeader><CardTitle>Lifecycle Controls</CardTitle></CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {['TRIAGED','ASSIGNED','ACCEPTED','IN_PROGRESS','COMPLETED','TENANT_CONFIRMED','CLOSED'].map((s) => <Button key={s} size="sm" variant="outline" onClick={() => transition(s)}>{s}</Button>)}
        </CardContent>
      </Card>
    </div>
  );
}
