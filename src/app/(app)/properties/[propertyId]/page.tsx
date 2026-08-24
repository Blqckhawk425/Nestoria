'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api/client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/context/ToastContext';
import { Plus } from 'lucide-react';

export default function PropertyDetailPage() {
  const { propertyId } = useParams() as { propertyId: string };
  const toast = useToast();
  const [property, setProperty] = useState<any>(null);
  const [units, setUnits] = useState<any[]>([]);
  const [unitNumber, setUnitNumber] = useState('');
  const [rentAmount, setRentAmount] = useState(0);
  const load = async () => {
    try {
      const p = await api.get<{ property: any }>(`/properties/${propertyId}`);
      setProperty((p as any).property ?? p);
      const u = await api.get<{ units: any[] }>(`/properties/${propertyId}/units`);
      setUnits((u as any).units ?? (u as any));
    } catch (e: any) { toast.error('Load failed', e.message); }
  };
  useEffect(() => { load(); }, [propertyId]);
  const createUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    try { await api.post(`/properties/${propertyId}/units`, { unitNumber: unitNumber.trim(), rentAmount: Number(rentAmount) }); setUnitNumber(''); setRentAmount(0); toast.success('Unit created'); await load(); } catch (e: any) { toast.error('Failed', e.message); }
  };
  if (!property) return <div className="p-8 text-sm">Loading property…</div>;
  return (
    <div className="space-y-6">
      <div><h1 className="font-bold text-xl">{property.name}</h1><p className="text-xs text-brand-charcoal-500">{property.address}, {property.city} • <Badge size="sm">{property.status}</Badge></p></div>
      <Card><CardHeader><CardTitle>Units</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={createUnit} className="flex gap-2 mb-4"><Input placeholder="Unit number (e.g., A101)" value={unitNumber} onChange={(e) => setUnitNumber(e.target.value)} required className="w-40"/><Input type="number" placeholder="Rent" value={String(rentAmount)} onChange={(e) => setRentAmount(Number(e.target.value))} className="w-32"/><Button type="submit" variant="primary" leftIcon={<Plus className="w-4 h-4"/>}>Add Unit</Button></form>
          {units.length===0 ? <p className="text-xs text-brand-charcoal-500">No units yet — add units to this property. Each unit number is unique per property.</p> : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">{units.map((u:any)=><Card key={u.id} className="p-3"><p className="font-semibold text-sm">{u.unitNumber}</p><p className="text-xs">₦{u.rentAmount} • <Badge size="sm">{u.status}</Badge></p></Card>)}</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
