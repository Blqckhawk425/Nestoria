'use client';
import { useEffect, useState } from 'react';
import { FileText, Plus } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api/client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/context/ToastContext';

export default function LeasesPage() {
  const { activeOrganization } = useAuth();
  const toast = useToast();
  const [leases, setLeases] = useState<any[]>([]);
  const [properties, setProperties] = useState<any[]>([]);
  const [tenants, setTenants] = useState<any[]>([]);
  const [form, setForm] = useState({ propertyId: '', tenantId: '', startDate: '', endDate: '', rentAmount: 0 });
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!activeOrganization) return;
    setLoading(true);
    try {
      const [l, p, t] = await Promise.all([
        api.get<{ leases: any[] }>('/leases').then((r: any) => r.leases ?? r),
        api.get<{ properties: any[] }>('/properties').then((r: any) => r.properties ?? r),
        api.get('/people?type=TENANT').then((r: any) => r.persons ?? r.people ?? r),
      ]);
      setLeases(Array.isArray(l) ? l : []); setProperties(Array.isArray(p) ? p : []); setTenants(Array.isArray(t) ? t : []);
    } catch (e: any) { toast.error('Load failed', e.message); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [activeOrganization]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/leases', { propertyId: form.propertyId, tenantId: form.tenantId, startDate: form.startDate, endDate: form.endDate, rentAmount: Number(form.rentAmount), status: 'ACTIVE' });
      toast.success('Lease created');
      await load();
    } catch (e: any) { toast.error('Create failed', e.message); }
  };

  if (loading) return <div className="p-8 text-sm">Loading…</div>;
  return (
    <div className="space-y-6">
      <div><h1 className="font-heading font-bold text-2xl flex items-center gap-2"><FileText className="w-6 h-6 text-brand-blue-600"/>Leases</h1><p className="text-xs text-brand-charcoal-500">Tenancy relationships for <b>{activeOrganization?.name}</b>.</p></div>
      <Card><CardHeader><CardTitle>Create Lease</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={create} className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            <select value={form.propertyId} onChange={(e) => setForm({ ...form, propertyId: e.target.value })} required className="px-3 py-2 rounded-xl border text-xs"><option value="">Select property</option>{properties.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
            <select value={form.tenantId} onChange={(e) => setForm({ ...form, tenantId: e.target.value })} required className="px-3 py-2 rounded-xl border text-xs"><option value="">Select tenant</option>{tenants.map((t: any) => <option key={t.id} value={t.id}>{t.firstName} {t.lastName}</option>)}</select>
            <Input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} required/>
            <Input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} required/>
            <div className="flex gap-2"><Input type="number" placeholder="Rent" value={String(form.rentAmount)} onChange={(e) => setForm({ ...form, rentAmount: Number(e.target.value) })} required className="flex-1"/><Button type="submit" variant="primary" leftIcon={<Plus className="w-4 h-4"/>}>Create</Button></div>
          </form>
          {properties.length===0 && <p className="text-xs text-amber-600 mt-2">Create a property and a tenant first.</p>}
        </CardContent>
      </Card>
      {leases.length===0 ? <Card className="p-10 text-center text-sm">No leases yet — leases link properties to tenants with dates and rent.</Card> : (
        <div className="space-y-2">{leases.map((l:any)=><Card key={l.id} className="p-4 flex justify-between items-center"><div><p className="text-sm font-semibold">{l.property?.name ?? l.propertyId} → {l.tenant?.firstName ?? l.tenantId}</p><p className="text-xs text-brand-charcoal-500">{new Date(l.startDate).toLocaleDateString()} – {new Date(l.endDate).toLocaleDateString()} • ₦{l.rentAmount}</p></div><Badge variant={l.status==='ACTIVE'?'emerald':'gray'}>{l.status}</Badge></Card>)}</div>
      )}
    </div>
  );
}
