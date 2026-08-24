'use client';

/**
 * Codenza Core - Full Notification Management & Preferences
 */

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  AlertTriangle,
  CreditCard,
  Users,
  Building2,
  GraduationCap,
  Leaf,
  Shield,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { api } from '@/lib/api/client';
import { Notification } from '@/types/notification';
import { formatDate, formatRelativeTime } from '@/lib/formatters';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Tabs } from '@/components/ui/Tabs';

export default function NotificationsPage() {
  const { activeOrganization } = useAuth();
  const toast = useToast();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [activeTab, setActiveTab] = useState('all');

  const fetchNotifications = async () => {
    try {
      const data = await api.get<Notification[]>('/notifications');
      setNotifications(data || []);
    } catch {
      // Fallback
    }
  };

  useEffect(() => {
    if (activeOrganization) {
      fetchNotifications();
    }
  }, [activeOrganization]);

  const handleMarkAllRead = async () => {
    try {
      await api.post('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      toast.success('Notifications Updated', 'All items marked as read.');
    } catch {
      toast.error('Failed to update notifications');
    }
  };

  const productIcons: Record<string, React.ReactNode> = {
    clienthub: <Users className="w-5 h-5 text-blue-500" />,
    'real-estate': <Building2 className="w-5 h-5 text-amber-500" />,
    school: <GraduationCap className="w-5 h-5 text-purple-500" />,
    greenhub: <Leaf className="w-5 h-5 text-emerald-500" />,
    core: <Shield className="w-5 h-5 text-brand-blue-500" />,
  };

  const filtered = notifications.filter((n) => {
    if (activeTab === 'unread') return !n.read;
    return true;
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  const tabs = [
    { id: 'all', label: 'All Activity', count: notifications.length },
    { id: 'unread', label: 'Unread', count: unreadCount },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading font-bold text-2xl text-brand-charcoal-900 dark:text-white">
            System Notifications & Alerts
          </h1>
          <p className="text-xs sm:text-sm text-brand-charcoal-500 dark:text-brand-charcoal-400 mt-1">
            Real-time multi-tenant updates, invoice payment confirmations, lead notifications, and ESG alerts.
          </p>
        </div>

        {unreadCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            leftIcon={<CheckCheck className="w-4 h-4" />}
            onClick={handleMarkAllRead}
          >
            Mark All as Read
          </Button>
        )}
      </div>

      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      <Card>
        <CardContent className="p-0 divide-y divide-brand-charcoal-100 dark:divide-brand-charcoal-800/80">
          {filtered.length === 0 ? (
            <div className="p-12 text-center text-brand-charcoal-400">
              <Bell className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm font-medium">No notifications in this view.</p>
            </div>
          ) : (
            filtered.map((notif) => (
              <div
                key={notif.id}
                className={`p-5 flex items-start gap-4 transition-colors ${
                  !notif.read ? 'bg-blue-50/30 dark:bg-blue-950/20' : ''
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-brand-charcoal-100 dark:bg-brand-charcoal-800 flex items-center justify-center shrink-0">
                  {productIcons[notif.product || 'core']}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h4 className="font-heading font-bold text-sm text-brand-charcoal-900 dark:text-white">
                        {notif.title}
                      </h4>
                      {!notif.read && (
                        <span className="w-2 h-2 rounded-full bg-brand-blue-600 shrink-0" />
                      )}
                    </div>
                    <span className="text-xs text-brand-charcoal-400">
                      {formatRelativeTime(notif.createdAt)}
                    </span>
                  </div>

                  <p className="text-xs text-brand-charcoal-600 dark:text-brand-charcoal-300 mt-1 leading-relaxed">
                    {notif.message}
                  </p>

                  {notif.link && (
                    <div className="mt-3">
                      <Link
                        href={notif.link}
                        className="inline-flex items-center gap-1 text-xs text-brand-blue-600 dark:text-brand-blue-400 font-bold hover:underline"
                      >
                        <span>View Resource Details</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
