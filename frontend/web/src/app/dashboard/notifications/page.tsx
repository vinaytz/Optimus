'use client';

import { useEffect } from 'react';
import { useNotificationStore } from '@/stores/notification-store';
import { Card, CardContent, Button, Badge, Spinner } from '@/components/ui';
import { Bell, Check, CheckCheck, Trash2 } from 'lucide-react';

export default function NotificationsPage() {
  const { notifications, unreadCount, isLoading, fetch: fetchNotifications, markRead, markAllRead } = useNotificationStore();

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const formatTime = (date: string) => {
    const d = new Date(date);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const typeColor = (type: string): 'brand' | 'success' | 'warning' | 'danger' | 'info' | 'default' => {
    switch (type) {
      case 'class_started': case 'session_live': return 'danger';
      case 'enrollment': case 'new_student': return 'success';
      case 'payment': return 'brand';
      case 'reminder': return 'warning';
      default: return 'info';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-2 text-surface-950">Notifications</h1>
          <p className="text-body-sm text-surface-500 mt-1">
            {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}` : 'All caught up'}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" size="sm" onClick={markAllRead}>
            <CheckCheck className="h-4 w-4" /> Mark all read
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : notifications.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Bell className="h-12 w-12 text-surface-300 mx-auto mb-4" />
            <h3 className="text-heading-4 text-surface-700 mb-1">No notifications</h3>
            <p className="text-body-sm text-surface-500">You&apos;re all caught up.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {notifications.map((notif) => (
            <Card
              key={notif.id}
              className={`transition-all duration-200 ${
                !notif.isRead ? 'border-brand-200 bg-brand-50/20' : 'hover:shadow-elevated'
              }`}
            >
              <CardContent className="p-4 flex items-start gap-4">
                {!notif.isRead && (
                  <div className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-brand-500" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className={`text-body-sm ${!notif.isRead ? 'font-semibold text-surface-950' : 'text-surface-700'}`}>
                      {notif.title}
                    </p>
                    <span className="text-caption text-surface-400 shrink-0">{formatTime(notif.createdAt)}</span>
                  </div>
                  {notif.message && (
                    <p className="text-caption text-surface-500 mt-0.5 line-clamp-2">{notif.message}</p>
                  )}
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant={typeColor(notif.type)}>{notif.type.replace(/_/g, ' ')}</Badge>
                    {!notif.isRead && (
                      <button
                        onClick={() => markRead(notif.id)}
                        className="text-caption text-brand-600 hover:text-brand-700 font-medium flex items-center gap-1 transition-colors"
                      >
                        <Check className="h-3 w-3" /> Mark read
                      </button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
