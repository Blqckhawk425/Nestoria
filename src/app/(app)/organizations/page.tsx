'use client';

/**
 * Codenza Core - Organization & RBAC Member Management
 * Section 8: Multi-tenant member directory, role assignment, pending invitations.
 */

import React, { useState, useEffect } from 'react';
import {
  Building,
  Users,
  UserPlus,
  Shield,
  CheckCircle2,
  Mail,
  MoreVertical,
  Clock,
  Key,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { api } from '@/lib/api/client';
import { OrganizationMember, OrganizationInvitation, MemberRole } from '@/types/organization';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/Table';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { formatDate } from '@/lib/formatters';

export default function OrganizationsPage() {
  const { activeOrganization, currentRole } = useAuth();
  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [invitations, setInvitations] = useState<OrganizationInvitation[]>([]);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<MemberRole>('STAFF');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const toast = useToast();

  const fetchMembersAndInvites = async () => {
    try {
      const [m, inv] = await Promise.all([
        api.get<OrganizationMember[]>('/organizations/members'),
        api.get<OrganizationInvitation[]>('/organizations/invitations'),
      ]);
      setMembers(m || []);
      setInvitations(inv || []);
    } catch {
      // Fallback
    }
  };

  useEffect(() => {
    if (activeOrganization) {
      fetchMembersAndInvites();
    }
  }, [activeOrganization]);

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;

    setIsSubmitting(true);
    try {
      const newInv = await api.post<OrganizationInvitation>('/organizations/invitations', {
        email: inviteEmail.trim(),
        role: inviteRole,
      });
      setInvitations((prev) => [newInv, ...prev]);
      setIsInviteModalOpen(false);
      setInviteEmail('');
      toast.success('Invitation Dispatched', `Invited ${inviteEmail} as ${inviteRole}.`);
    } catch (err: any) {
      toast.error('Failed to send invite', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const roleBadges: Record<MemberRole, 'primary' | 'emerald' | 'amber' | 'purple' | 'gray'> = {
    OWNER: 'primary',
    ADMIN: 'emerald',
    MANAGER: 'amber',
    STAFF: 'purple',
    VIEWER: 'gray',
    PLATFORM_ADMIN: 'primary',
    COMPANY_EXECUTIVE: 'primary',
    PROPERTY_MANAGER: 'emerald',
    AGENT: 'amber',
    LANDLORD: 'purple',
    TENANT: 'gray',
    SERVICE_PROVIDER: 'gray',
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Building className="w-5 h-5 text-brand-blue-600 dark:text-brand-blue-400" />
            <h1 className="font-heading font-bold text-2xl text-brand-charcoal-900 dark:text-white">
              Organization & Access Governance
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1">
            Manage multi-tenant members, role-based access control (RBAC), and team invitations for <b>{activeOrganization?.name}</b>.
          </p>
        </div>

        <Button
          variant="primary"
          leftIcon={<UserPlus className="w-4 h-4" />}
          onClick={() => setIsInviteModalOpen(true)}
        >
          Invite Team Member
        </Button>
      </div>

      {/* Tenant Information Summary Card */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5">
          <p className="text-xs text-brand-charcoal-400 font-bold uppercase tracking-wider">Tenant Plan Tier</p>
          <div className="flex items-center justify-between mt-2">
            <h3 className="font-heading font-bold text-xl text-brand-charcoal-900 dark:text-white uppercase">
              {activeOrganization?.plan} Plan
            </h3>
            <Badge variant="emerald" size="sm" dot>Active</Badge>
          </div>
        </Card>

        <Card className="p-5">
          <p className="text-xs text-brand-charcoal-400 font-bold uppercase tracking-wider">Seats Utilized</p>
          <div className="flex items-center justify-between mt-2">
            <h3 className="font-heading font-bold text-xl text-brand-charcoal-900 dark:text-white">
              {members.length} / 25 Members
            </h3>
            <span className="text-xs text-brand-charcoal-400 font-medium">Growth Limit</span>
          </div>
        </Card>

        <Card className="p-5">
          <p className="text-xs text-brand-charcoal-400 font-bold uppercase tracking-wider">Operating Currency</p>
          <div className="flex items-center justify-between mt-2">
            <h3 className="font-heading font-bold text-xl text-brand-charcoal-900 dark:text-white">
              {activeOrganization?.settings.defaultCurrency}
            </h3>
            <Badge variant="primary" size="sm">Multi-Currency</Badge>
          </div>
        </Card>
      </div>

      {/* Active Members Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Active Organization Members</CardTitle>
            <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-0.5">
              Users authorized with credentials in this tenant workspace.
            </p>
          </div>
          <Badge variant="primary" size="sm">{members.length} Total</Badge>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Email Address</TableHead>
                <TableHead>RBAC Role</TableHead>
                <TableHead>Joined Date</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((member) => (
                <TableRow key={member.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-brand-charcoal-100 dark:bg-brand-charcoal-800 text-brand-charcoal-800 dark:text-white flex items-center justify-center font-bold text-xs overflow-hidden">
                        {member.user.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={member.user.avatarUrl} alt={member.user.firstName} className="w-full h-full object-cover" />
                        ) : (
                          <span>{member.user.firstName.substring(0, 1)}</span>
                        )}
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-brand-charcoal-900 dark:text-white">
                          {member.user.firstName} {member.user.lastName}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs font-mono text-brand-charcoal-600 dark:text-brand-charcoal-300">
                    {member.user.email}
                  </TableCell>
                  <TableCell>
                    <Badge variant={roleBadges[member.role] || 'gray'} size="sm">
                      {member.role}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-brand-charcoal-500">
                    {formatDate(member.joinedAt)}
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Active
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Pending Invitations Table */}
      {invitations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Pending Member Invitations</CardTitle>
            <p className="text-xs text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-0.5">
              Outstanding email invitations sent to join this organization.
            </p>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invited Email</TableHead>
                  <TableHead>Assigned Role</TableHead>
                  <TableHead>Invited By</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invitations.map((inv) => (
                  <TableRow key={inv.id}>
                    <TableCell className="text-xs font-semibold text-brand-charcoal-900 dark:text-white">
                      {inv.email}
                    </TableCell>
                    <TableCell>
                      <Badge variant={roleBadges[inv.role] || 'gray'} size="sm">
                        {inv.role}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-brand-charcoal-600 dark:text-brand-charcoal-300">
                      {inv.invitedBy.name}
                    </TableCell>
                    <TableCell className="text-xs text-brand-charcoal-500">
                      {formatDate(inv.expiresAt)}
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 font-medium">
                        <Clock className="w-3.5 h-3.5" />
                        Pending
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Invite Member Modal */}
      <Modal
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        title="Invite New Team Member"
        description="Send an invitation email to grant access to this organization workspace."
      >
        <form onSubmit={handleSendInvite} className="space-y-4">
          <Input
            label="Work Email Address"
            type="email"
            placeholder="colleague@company.com"
            leftIcon={<Mail className="w-4 h-4" />}
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            required
          />

          <Select
            label="RBAC Role Permission Level"
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value as MemberRole)}
            options={[
              { value: 'ADMIN', label: 'ADMIN — Full management over members, billing & data' },
              { value: 'MANAGER', label: 'MANAGER — Manage products, clients, and pipelines' },
              { value: 'STAFF', label: 'STAFF — Standard read/write access across enabled hubs' },
              { value: 'VIEWER', label: 'VIEWER — Read-only observation' },
            ]}
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-brand-charcoal-100 dark:border-brand-charcoal-800">
            <Button variant="outline" type="button" onClick={() => setIsInviteModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" isLoading={isSubmitting}>
              Send Invitation
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
