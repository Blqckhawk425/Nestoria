'use client';
import { useEffect, useState } from 'react';
import { Building2, Plus } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api/client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/context/ToastContext';

export default function PropertiesPage() {
  const { activeOrganization } = useAuth();
  const toast = useToast();
  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [type, setType] = useState('RESIDENTIAL');
  const [creating, setCreating] = useState(false);

  const load = async () => {
    if (!activeOrganization) return;
    setLoading(true);
    try {
      const res = await api.get<{ properties: any[] }>('/properties');
      setProperties((res as any).properties ?? res as any);
    } catch (e: any) {
      toast.error('Load failed', e.message);
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [activeOrganization]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !address.trim()) return;
    setCreating(true);
    try {
      await api.post('/properties', { name: name.trim(), address: address.trim(), type });
      setName(''); setAddress('');
      toast.success('Property created', name);
      await load();
    } catch (e: any) { toast.error('Create failed', e.message); } finally { setCreating(false); }
  };

  if (loading) return <div className="p-8 text-sm text-brand-charcoal-500">Loading properties…</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading font-bold text-2xl text-brand-charcoal-900 dark:text-white flex items-center gap-2"><Building2 className="w-6 h-6 text-brand-blue-600"/>Properties</h1>
        <p className="text-xs text-brand-charcoal-500">Real portfolio for <b>{activeOrganization?.name}</b> — tenant-isolated. Empty state if no data.</p>
      </div>

      <Card>
        <CardHeader><CardTitle>Create Property</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={create} className="flex flex-col sm:flex-row gap-3">
            <Input placeholder="Property name (e.g., Banana Island Estate Block A)" value={name} onChange={(e) => setName(e.target.value)} required className="flex-1"/>
            <Input placeholder="Address (e.g., 14 Banana Island Rd)" value={address} onChange={(e) => setAddress(e.target.value)} required className="flex-1"/>
            <select value={type} onChange={(e) => setType(e.target.value)} className="px-3 py-2 rounded-xl border border-brand-charcoal-200 dark:border-brand-charcoal-700 text-xs bg-white dark:bg-brand-charcoal-900">
              <option value="RESIDENTIAL">Residential</option><option value="COMMERCIAL">Commercial</option><option value="MIXED_USE">Mixed Use</option>
            </select>
            <Button type="submit" variant="primary" isLoading={creating} leftIcon={<Plus className="w-4 h-4"/>}>Create</Button>
          </form>
        </CardContent>
      </Card>

      {properties.length === 0 ? (
        <Card className="p-10 text-center"><p className="text-sm font-semibold text-brand-charcoal-900 dark:text-white">No properties yet</p><p className="text-xs text-brand-charcoal-500 mt-1">Create your first property to start managing units, people, and leases. Data is organization-scoped.</p></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {properties.map((p) => (
            <Card key={p.id} className="p-4 space-y-2">
              <div className="flex items-center justify-between"><span className="font-bold text-sm text-brand-charcoal-900 dark:text-white">{p.name}</span><Badge variant="primary" size="sm">{p.status}</Badge></div>
              <p className="text-xs text-brand-charcoal-500">{p.address}, {p.city}</p>
              <p className="text-[10px] uppercase font-bold tracking-wider text-brand-charcoal-400">{p.type}</p>
              <a href={`/properties/${p.id}`} className="text-xs font-semibold text-brand-blue-600 hover:underline">View →</a>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
