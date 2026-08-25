'use client';
import { useEffect, useState } from 'react';
import { FileText, Plus, AlertCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api/client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/context/ToastContext';

export default function InvoicesPage() {
  const { activeOrganization } = useAuth();
  const toast = useToast();
  const [invoices, setInvoices] = useState<any[]>([]);
  const [arrears, setArrears] = useState<any>(null);
  const [tenants, setTenants] = useState<any[]>([]);
  const [leases, setLeases] = useState<any[]>([]);
  const [form, setForm] = useState({ tenantId: '', leaseId: '', dueDate: '', description: 'Monthly Rent', unitPrice: 500000, quantity: 1 });
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!activeOrganization) return;
    setLoading(true);
    try {
      const [inv, arr, t, l] = await Promise.all([
        api.get<{ invoices: any[] }>('/invoices').then((r: any) => r.invoices ?? r),
        api.get('/invoices?arrears=true').then((r: any) => r),
        api.get('/people?type=TENANT').then((r: any) => r.persons ?? r.people ?? r),
        api.get('/leases').then((r: any) => r.leases ?? r),
      ]);
      setInvoices(Array.isArray(inv) ? inv : []);
      setArrears(arr as any);
      setTenants(Array.isArray(t) ? t : []);
      setLeases(Array.isArray(l) ? l : []);
    } catch (e: any) { toast.error('Load failed', e.message); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [activeOrganization]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/invoices', { tenantId: form.tenantId, leaseId: form.leaseId || null, dueDate: form.dueDate, lines: [{ description: form.description, quantity: Number(form.quantity), unitPrice: Number(form.unitPrice) }] });
      toast.success('Invoice created'); await load();
    } catch (e: any) { toast.error('Create failed', e.message); }
  };

  const pay = async (invoice: any) => {
    const key = `idem_${invoice.id}_${Date.now()}`;
    try {
      const p = await api.post<{ payment: any }>('/payments', { invoiceId: invoice.id, amount: invoice.balance, idempotencyKey: key, provider: 'MOCK' });
      const pid = (p as any).payment?.id ?? (p as any).id;
      await api.post(`/payments/${pid}/verify`, {});
      toast.success('Payment verified — invoice updated');
      await load();
    } catch (e: any) { toast.error('Payment failed', e.message); }
  };

  if (loading) return <div className="p-8 text-sm">Loading invoices…</div>;
  return (
    <div className="space-y-6">
      <div><h1 className="font-heading font-bold text-2xl flex items-center gap-2"><FileText className="w-6 h-6 text-brand-blue-600"/>Invoices & Finance</h1><p className="text-xs text-brand-charcoal-500">Rent invoices, receipts, arrears — all tenant-scoped and auditable. Pilot: 20–50 users.</p></div>
      <div className="grid grid-cols-3 gap-3">
        <Card className="p-4"><p className="text-[10px] uppercase font-bold tracking-wider">Total invoices</p><p className="text-xl font-bold">{invoices.length}</p></Card>
        <Card className="p-4"><p className="text-[10px] uppercase font-bold tracking-wider text-rose-600">Arrears (overdue)</p><p className="text-xl font-bold">{arrears?.count ?? 0} • ₦{(arrears?.totalArrears ?? 0).toLocaleString()}</p></Card>
        <Card className="p-4"><p className="text-[10px] uppercase font-bold tracking-wider text-emerald-600">Paid</p><p className="text-xl font-bold">{invoices.filter((i:any)=>i.status==='PAID').length}</p></Card>
      </div>
      <Card><CardHeader><CardTitle>Create Invoice (rent schedule)</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={create} className="grid grid-cols-1 md:grid-cols-6 gap-2">
            <select value={form.tenantId} onChange={(e) => setForm({ ...form, tenantId: e.target.value })} required className="px-3 py-2 rounded-xl border text-xs"><option value="">Tenant</option>{tenants.map((t:any)=><option key={t.id} value={t.id}>{t.firstName} {t.lastName}</option>)}</select>
            <select value={form.leaseId} onChange={(e) => setForm({ ...form, leaseId: e.target.value })} className="px-3 py-2 rounded-xl border text-xs"><option value="">Lease (optional)</option>{leases.map((l:any)=><option key={l.id} value={l.id}>{l.id.slice(0,6)} • {l.property?.name ?? l.propertyId}</option>)}</select>
            <Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} required/>
            <Input placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required/>
            <Input type="number" placeholder="Unit price" value={String(form.unitPrice)} onChange={(e) => setForm({ ...form, unitPrice: Number(e.target.value) })} required/>
            <Button type="submit" variant="primary" leftIcon={<Plus className="w-4 h-4"/>}>Create</Button>
          </form>
          {(tenants.length===0) && <p className="text-xs text-amber-600 mt-2 flex items-center gap-1"><AlertCircle className="w-3 h-3"/>Add a tenant + lease first.</p>}
        </CardContent>
      </Card>
      {invoices.length===0 ? <Card className="p-10 text-center text-sm">No invoices — create from rent schedule. Invoices are organization-scoped. Idempotency prevents double billing.</Card> : (
        <div className="space-y-2">{invoices.map((inv:any)=><Card key={inv.id} className="p-4 flex justify-between items-center"><div><p className="text-sm font-semibold">{inv.invoiceNumber} • {inv.tenant?.firstName ?? inv.tenantId} — ₦{inv.totalAmount.toLocaleString()} <span className="text-xs text-brand-charcoal-500">balance ₦{inv.balance.toLocaleString()}</span></p><p className="text-xs text-brand-charcoal-500">Due {new Date(inv.dueDate).toLocaleDateString()} • {inv.lines?.length ?? 0} lines</p></div><div className="flex gap-2 items-center"><Badge variant={inv.status==='PAID'?'emerald': inv.status==='OVERDUE'?'primary':'gray'}>{inv.status}</Badge>{inv.balance>0 && <Button size="sm" variant="primary" onClick={() => pay(inv)}>Pay (verify)</Button>}</div></Card>)}</div>
      )}
    </div>
  );
}
