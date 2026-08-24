'use client';
import { useEffect, useState } from 'react';
import { Wrench, Plus, AlertCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api/client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/context/ToastContext';

export default function MaintenancePage() {
  const { activeOrganization } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState<any[]>([]);
  const [properties, setProperties] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [propertyId, setPropertyId] = useState('');
  const [category, setCategory] = useState('GENERAL');
  const [priority, setPriority] = useState('MEDIUM');
  const [filterStatus, setFilterStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const load = async () => {
    if (!activeOrganization) return;
    setLoading(true);
    try {
      const q = filterStatus ? `?status=${filterStatus}` : '';
      const [m, p, s] = await Promise.all([
        api.get<{ maintenance: any[] }>(`/maintenance${q}`).then((r: any) => r.maintenance ?? r),
        api.get<{ properties: any[] }>('/properties').then((r: any) => r.properties ?? r),
        api.get<{ stats: any }>('/maintenance?stats=true').then((r: any) => r.stats ?? r),
      ]);
      setItems(Array.isArray(m) ? m : []);
      setProperties(Array.isArray(p) ? p : []);
      setStats(s);
    } catch (e: any) { toast.error('Load failed', e.message); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [activeOrganization, filterStatus]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!propertyId) { toast.error('Select property'); return; }
    setCreating(true);
    try {
      await api.post('/maintenance', { propertyId, title: title.trim(), description: description.trim(), category, priority });
      setTitle(''); setDescription('');
      toast.success('Maintenance reported', 'Your request is now REPORTED and visible to your organization.');
      await load();
    } catch (err: any) { toast.error('Create failed', err.message); } finally { setCreating(false); }
  };

  const updateStatus = async (id: string, toStatus: string) => {
    try { await api.post(`/maintenance/${id}/status`, { toStatus }); toast.success(`Moved to ${toStatus}`); await load(); } catch (e: any) { toast.error('Transition failed', e.message); }
  };

  if (loading) return <div className="p-8 text-sm">Loading maintenance…</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading font-bold text-2xl flex items-center gap-2"><Wrench className="w-6 h-6 text-brand-blue-600"/>Maintenance Operations</h1>
        <p className="text-xs text-brand-charcoal-500">Tenant reports with photo/video/voice evidence. Organization triages → assigns → resolves. All metrics from DB.</p>
      </div>

      {/* Real stats from DB — no fake metrics */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <Card className="p-4"><p className="text-[10px] uppercase font-bold tracking-wider text-brand-charcoal-400">Total</p><p className="text-xl font-bold">{stats.total}</p></Card>
          <Card className="p-4"><p className="text-[10px] uppercase font-bold tracking-wider text-amber-600">Reported</p><p className="text-xl font-bold">{stats.reported}</p></Card>
          <Card className="p-4"><p className="text-[10px] uppercase font-bold tracking-wider text-blue-600">In Progress</p><p className="text-xl font-bold">{stats.inProgress}</p></Card>
          <Card className="p-4"><p className="text-[10px] uppercase font-bold tracking-wider text-emerald-600">Completed</p><p className="text-xl font-bold">{stats.completed}</p></Card>
          <Card className="p-4"><p className="text-[10px] uppercase font-bold tracking-wider text-rose-600">Overdue (&gt;7d open)</p><p className="text-xl font-bold">{stats.overdue}</p></Card>
        </div>
      )}

      <Card>
        <CardHeader><CardTitle>Report Maintenance Issue</CardTitle><p className="text-xs text-brand-charcoal-500 mt-1">Tenant can attach photo/video/voice as evidence after creation via detail page. Title + description + property are required.</p></CardHeader>
        <CardContent>
          <form onSubmit={create} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <select value={propertyId} onChange={(e) => setPropertyId(e.target.value)} required className="px-3 py-2 rounded-xl border text-xs bg-white dark:bg-brand-charcoal-900"><option value="">Select property</option>{properties.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
              <Input placeholder="Title (e.g., Leaking pipe in kitchen)" value={title} onChange={(e) => setTitle(e.target.value)} required/>
              <div className="flex gap-2"><select value={category} onChange={(e) => setCategory(e.target.value)} className="px-3 py-2 rounded-xl border text-xs flex-1"><option value="GENERAL">General</option><option value="PLUMBING">Plumbing</option><option value="ELECTRICAL">Electrical</option><option value="HVAC">HVAC</option><option value="SECURITY">Security</option></select><select value={priority} onChange={(e) => setPriority(e.target.value)} className="px-3 py-2 rounded-xl border text-xs"><option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option><option value="URGENT">Urgent</option></select></div>
            </div>
            <textarea placeholder="Description (what is wrong, where, since when)" value={description} onChange={(e) => setDescription(e.target.value)} required rows={3} className="w-full px-3 py-2 rounded-xl border border-brand-charcoal-200 dark:border-brand-charcoal-700 text-xs bg-white dark:bg-brand-charcoal-900"/>
            <Button type="submit" variant="primary" isLoading={creating} leftIcon={<Plus className="w-4 h-4"/>}>Report Issue</Button>
            {properties.length===0 && <p className="text-xs text-amber-600 flex items-center gap-1"><AlertCircle className="w-3 h-3"/>Create a property first.</p>}
          </form>
        </CardContent>
      </Card>

      <div className="flex gap-2">
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="px-3 py-1.5 rounded-xl border text-xs"><option value="">All statuses</option><option value="REPORTED">Reported</option><option value="TRIAGED">Triaged</option><option value="ASSIGNED">Assigned</option><option value="IN_PROGRESS">In Progress</option><option value="COMPLETED">Completed</option><option value="CLOSED">Closed</option></select>
        <span className="text-xs text-brand-charcoal-400 py-1.5">{items.length} requests</span>
      </div>

      {items.length===0 ? <Card className="p-10 text-center"><p className="text-sm font-semibold">No maintenance requests</p><p className="text-xs text-brand-charcoal-500 mt-1">Reports will appear here. Tenant reports, organization triages and assigns.</p></Card> : (
        <div className="space-y-3">
          {items.map((m: any) => (
            <Card key={m.id} className="p-4">
              <div className="flex justify-between items-start gap-4">
                <div className="flex-1">
                  <p className="font-semibold text-sm">{m.title}</p><p className="text-xs text-brand-charcoal-500">{m.description}</p>
                  <p className="text-[10px] text-brand-charcoal-400 mt-1">{m.property?.name ?? m.propertyId} • {m.category} • {m.priority}</p>
                </div>
                <Badge variant={m.status==='REPORTED'?'amber': m.status==='CLOSED'?'gray':'primary'}>{m.status}</Badge>
              </div>
              <div className="flex gap-1.5 mt-3 flex-wrap">
                {m.status==='REPORTED' && <Button size="sm" variant="outline" onClick={() => updateStatus(m.id, 'TRIAGED')}>Triage</Button>}
                {m.status==='TRIAGED' && <Button size="sm" variant="outline" onClick={() => updateStatus(m.id, 'ASSIGNED')}>Mark Assigned</Button>}
                {m.status==='ASSIGNED' && <Button size="sm" variant="outline" onClick={() => updateStatus(m.id, 'ACCEPTED')}>Accept</Button>}
                {m.status==='ACCEPTED' && <Button size="sm" variant="outline" onClick={() => updateStatus(m.id, 'IN_PROGRESS')}>Start Work</Button>}
                {m.status==='IN_PROGRESS' && <Button size="sm" variant="outline" onClick={() => updateStatus(m.id, 'COMPLETED')}>Complete</Button>}
                {m.status==='COMPLETED' && <Button size="sm" variant="outline" onClick={() => updateStatus(m.id, 'TENANT_CONFIRMED')}>Tenant Confirm</Button>}
                {m.status==='TENANT_CONFIRMED' && <Button size="sm" variant="outline" onClick={() => updateStatus(m.id, 'CLOSED')}>Close</Button>}
                <a href={`/maintenance/${m.id}`} className="text-xs font-semibold text-brand-blue-600 hover:underline px-2 py-1">View →</a>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
