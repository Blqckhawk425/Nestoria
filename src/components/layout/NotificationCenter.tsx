'use client';

/**
 * Codenza Core - Notification Center Drawer
 * Section 11: Real-time in-app notifications, filter by product, read/unread state.
 */

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck, X, Users, Building2, GraduationCap, Leaf, Shield, ExternalLink } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api/client';
import { Notification } from '@/types/notification';
import { formatRelativeTime } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import { useToast } from '@/context/ToastContext';

export const NotificationCenter: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const { activeOrganization } = useAuth();
  const toast = useToast();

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
  }, [activeOrganization, isOpen]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = async () => {
    try {
      await api.post('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      toast.success('All marked as read');
    } catch {
      toast.error('Failed to mark notifications');
    }
  };

  const filteredNotifications = notifications.filter((n) => (filter === 'unread' ? !n.read : true));

  const productIcons: Record<string, React.ReactNode> = {
    clienthub: <Users className="w-4 h-4 text-blue-500" />,
    'real-estate': <Building2 className="w-4 h-4 text-amber-500" />,
    school: <GraduationCap className="w-4 h-4 text-purple-500" />,
    greenhub: <Leaf className="w-4 h-4 text-emerald-500" />,
    core: <Shield className="w-4 h-4 text-brand-blue-500" />,
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        aria-label="Open notifications"
        className="relative p-2 rounded-xl text-brand-charcoal-600 dark:text-brand-charcoal-300 hover:bg-brand-charcoal-100 dark:hover:bg-brand-charcoal-800 transition-colors"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center animate-pulse">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-brand-charcoal-950/40 backdrop-blur-sm" onClick={() => setIsOpen(false)} />

          <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
            <div className="w-screen max-w-md bg-white dark:bg-brand-charcoal-900 shadow-2xl border-l border-brand-charcoal-200 dark:border-brand-charcoal-800 flex flex-col animate-slide-left">
              {/* Header */}
              <div className="p-4 border-b border-brand-charcoal-200 dark:border-brand-charcoal-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bell className="w-5 h-5 text-brand-blue-600 dark:text-brand-blue-400" />
                  <h3 className="font-heading font-semibold text-base text-brand-charcoal-900 dark:text-white">
                    Notifications
                  </h3>
                  {unreadCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-brand-blue-50 text-brand-blue-700 dark:bg-brand-blue-950 dark:text-brand-blue-300">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button
                      onClick={markAllRead}
                      className="text-xs text-brand-blue-600 dark:text-brand-blue-400 font-semibold hover:underline flex items-center gap-1"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      Mark all read
                    </button>
                  )}
                  <button
                    onClick={() => setIsOpen(false)}
                    className="p-1 rounded-lg text-brand-charcoal-400 hover:text-brand-charcoal-700 dark:hover:text-white hover:bg-brand-charcoal-100 dark:hover:bg-brand-charcoal-800"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Filters */}
              <div className="px-4 py-2 border-b border-brand-charcoal-100 dark:border-brand-charcoal-800/80 flex gap-2">
                <button
                  onClick={() => setFilter('all')}
                  className={cn(
                    'px-3 py-1 rounded-lg text-xs font-semibold transition-colors',
                    filter === 'all'
                      ? 'bg-brand-charcoal-900 text-white dark:bg-white dark:text-brand-charcoal-900'
                      : 'text-brand-charcoal-600 dark:text-brand-charcoal-400 hover:bg-brand-charcoal-100 dark:hover:bg-brand-charcoal-800'
                  )}
                >
                  All ({notifications.length})
                </button>
                <button
                  onClick={() => setFilter('unread')}
                  className={cn(
                    'px-3 py-1 rounded-lg text-xs font-semibold transition-colors',
                    filter === 'unread'
                      ? 'bg-brand-charcoal-900 text-white dark:bg-white dark:text-brand-charcoal-900'
                      : 'text-brand-charcoal-600 dark:text-brand-charcoal-400 hover:bg-brand-charcoal-100 dark:hover:bg-brand-charcoal-800'
                  )}
                >
                  Unread ({unreadCount})
                </button>
              </div>

              {/* List */}
              <div className="flex-1 overflow-y-auto divide-y divide-brand-charcoal-100 dark:divide-brand-charcoal-800/60">
                {filteredNotifications.length === 0 ? (
                  <div className="p-12 text-center text-brand-charcoal-400 dark:text-brand-charcoal-500">
                    <Bell className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    <p className="text-sm font-medium">No notifications to display</p>
                  </div>
                ) : (
                  filteredNotifications.map((notif) => (
                    <div
                      key={notif.id}
                      className={cn(
                        'p-4 transition-colors hover:bg-brand-charcoal-50/80 dark:hover:bg-brand-charcoal-800/50 flex gap-3',
                        !notif.read && 'bg-blue-50/30 dark:bg-blue-950/20'
                      )}
                    >
                      <div className="w-8 h-8 rounded-lg bg-brand-charcoal-100 dark:bg-brand-charcoal-800 flex items-center justify-center shrink-0 mt-0.5">
                        {productIcons[notif.product || 'core']}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-semibold text-brand-charcoal-900 dark:text-white">
                            {notif.title}
                          </p>
                          <span className="text-[10px] text-brand-charcoal-400 shrink-0">
                            {formatRelativeTime(notif.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-brand-charcoal-600 dark:text-brand-charcoal-300 mt-1 leading-relaxed">
                          {notif.message}
                        </p>
                        {notif.link && (
                          <Link
                            href={notif.link}
                            onClick={() => setIsOpen(false)}
                            className="inline-flex items-center gap-1 text-[11px] text-brand-blue-600 dark:text-brand-blue-400 font-semibold hover:underline mt-2"
                          >
                            <span>View Details</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
