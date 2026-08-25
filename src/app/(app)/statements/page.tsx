'use client';
import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api/client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { useToast } from '@/context/ToastContext';

export default function StatementsPage() {
  const { activeOrganization } = useAuth();
  const toast = useToast();
  const [landlords, setLandlords] = useState<any[]>([]);
  const [landlordId, setLandlordId] = useState('');
  const [statement, setStatement] = useState<any>(null);
  useEffect(() => { if (activeOrganization) api.get('/people?type=LANDLORD').then((r: any) => setLandlords(r.persons ?? r.people ?? r ?? [])).catch(()=>{}); }, [activeOrganization]);
  const load = async () => {
    if (!landlordId) return;
    try { const res = await api.get<{ statement: any }>(`/statements?landlordId=${landlordId}`); setStatement((res as any).statement ?? res); } catch (e: any) { toast.error('Load failed', e.message); }
  };
  return (
    <div className="space-y-6">
      <div><h1 className="font-bold text-xl">Landlord Statements</h1><p className="text-xs text-brand-charcoal-500">Tenant-scoped financials for pilot (20–50 users). No fake numbers.</p></div>
      <Card><CardHeader><CardTitle>Select Landlord</CardTitle></CardHeader>
        <CardContent className="flex gap-2">
          <select value={landlordId} onChange={(e) => setLandlordId(e.target.value)} className="px-3 py-2 rounded-xl border text-xs flex-1"><option value="">Choose landlord</option>{landlords.map((l:any)=><option key={l.id} value={l.id}>{l.firstName} {l.lastName}</option>)}</select>
          <button onClick={load} className="px-4 py-2 rounded-xl bg-brand-blue-600 text-white text-xs font-semibold">Load Statement</button>
        </CardContent>
      </Card>
      {statement && (
        <Card className="p-4 space-y-2">
          <p className="text-sm font-semibold">{statement.landlord.firstName} {statement.landlord.lastName}</p>
          <p className="text-xs">Invoiced ₦{statement.totalInvoiced.toLocaleString()} • Paid ₦{statement.totalPaid.toLocaleString()} • Outstanding ₦{statement.totalOutstanding.toLocaleString()}</p>
          <p className="text-xs text-brand-charcoal-500">{statement.invoices.length} invoices</p>
        </Card>
      )}
      {landlords.length===0 && <Card className="p-8 text-center text-xs text-brand-charcoal-500">No landlords yet — create a Person type LANDLORD to view statements.</Card>}
    </div>
  );
}
