'use client';
import { useEffect, useState } from 'react';
import { Users, Plus } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api/client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/context/ToastContext';

export default function PeoplePage() {
  const { activeOrganization } = useAuth();
  const toast = useToast();
  const [people, setPeople] = useState<any[]>([]);
  const [filter, setFilter] = useState('');
  const [type, setType] = useState('TENANT');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!activeOrganization) return;
    setLoading(true);
    try {
      const q = filter ? `?type=${filter}` : '';
      const res = await api.get<{ persons: any[] }>(`/people${q}`);
      const list = (res as any).persons ?? (res as any).people ?? res as any;
      setPeople(Array.isArray(list) ? list : []);
    } catch (e: any) { toast.error('Load failed', e.message); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [activeOrganization, filter]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/people', { type, firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim() || null });
      setFirstName(''); setLastName(''); setEmail('');
      toast.success('Person created', `${type}: ${firstName} ${lastName}`);
      await load();
    } catch (e: any) { toast.error('Create failed', e.message); }
  };

  if (loading) return <div className="p-8 text-sm">Loading…</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading font-bold text-2xl flex items-center gap-2"><Users className="w-6 h-6 text-brand-blue-600"/>People</h1>
        <p className="text-xs text-brand-charcoal-500">Landlords, tenants, agents, service providers — all scoped to <b>{activeOrganization?.name}</b>.</p>
      </div>
      <div className="flex gap-2 text-xs">
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="px-3 py-1.5 rounded-xl border">
          <option value="">All types</option><option value="LANDLORD">Landlords</option><option value="TENANT">Tenants</option><option value="AGENT">Agents</option><option value="SERVICE_PROVIDER">Service Providers</option>
        </select>
        <span className="text-brand-charcoal-400 py-1.5">{people.length} records</span>
      </div>
      <Card><CardHeader><CardTitle>Add Person</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={create} className="flex flex-wrap gap-2">
            <select value={type} onChange={(e) => setType(e.target.value)} className="px-3 py-2 rounded-xl border text-xs"><option value="TENANT">Tenant</option><option value="LANDLORD">Landlord</option><option value="AGENT">Agent</option><option value="SERVICE_PROVIDER">Service Provider</option></select>
            <Input placeholder="First name" value={firstName} onChange={(e) => setFirstName(e.target.value)} required className="w-32"/>
            <Input placeholder="Last name" value={lastName} onChange={(e) => setLastName(e.target.value)} required className="w-32"/>
            <Input placeholder="Email (optional)" value={email} onChange={(e) => setEmail(e.target.value)} className="w-48"/>
            <Button type="submit" variant="primary" leftIcon={<Plus className="w-4 h-4"/>}>Add</Button>
          </form>
        </CardContent>
      </Card>
      {people.length === 0 ? <Card className="p-10 text-center text-sm">No people yet — add landlords, tenants, agents to build leases.</Card> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {people.map((p) => <Card key={p.id} className="p-4"><div className="flex justify-between"><span className="font-semibold text-sm">{p.firstName} {p.lastName}</span><Badge size="sm">{p.type}</Badge></div><p className="text-xs text-brand-charcoal-500">{p.email || '—'}</p></Card>)}
        </div>
      )}
    </div>
  );
}
