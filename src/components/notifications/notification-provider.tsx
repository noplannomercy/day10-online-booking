'use client';

import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { getNotifications, getUpcomingBookings } from '@/actions/notifications';
import {
  requestNotificationPermission,
  showBookingNotification,
  isNotificationSupported,
} from '@/lib/notifications';
import { Booking, Service, Customer } from '@/lib/db/schema';

type BookingNotification = {
  booking: Booking;
  service: Service | null;
  customer: Customer | null;
  priority: 'urgent' | 'warning' | 'new' | 'normal';
};

type NotificationContextType = {
  notifications: BookingNotification[];
  upcomingBookings: BookingNotification[];
  unreadCount: number;
  isLoading: boolean;
  permissionGranted: boolean;
  requestPermission: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  markAsRead: () => void;
};

const NotificationContext = createContext<NotificationContextType | undefined>(
  undefined
);

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return context;
}

type NotificationProviderProps = {
  children: React.ReactNode;
};

export function NotificationProvider({ children }: NotificationProviderProps) {
  const [notifications, setNotifications] = useState<BookingNotification[]>([]);
  const [upcomingBookings, setUpcomingBookings] = useState<BookingNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [lastNotificationIds, setLastNotificationIds] = useState<Set<string>>(new Set());

  // Load initial notifications
  const loadNotifications = useCallback(async () => {
    try {
      const [notifs, upcoming] = await Promise.all([
        getNotifications(),
        getUpcomingBookings(),
      ]);

      setNotifications(notifs);
      setUpcomingBookings(upcoming);

      // Calculate unread count (urgent + warning + new)
      const unread = notifs.filter(
        (n) => n.priority === 'urgent' || n.priority === 'warning' || n.priority === 'new'
      ).length;
      setUnreadCount(unread);

      // Check for new notifications and show browser notification
      if (permissionGranted && lastNotificationIds.size > 0) {
        const newNotifs = notifs.filter(
          (n) => !lastNotificationIds.has(n.booking.id)
        );

        for (const notif of newNotifs) {
          if (notif.customer && notif.service) {
            showBookingNotification(
              notif.customer.name,
              notif.service.name,
              notif.booking.startTime,
              notif.booking.endTime,
              notif.priority
            );
          }
        }
      }

      // Update last notification IDs
      const newIds = new Set(notifs.map((n) => n.booking.id));
      setLastNotificationIds(newIds);

      setIsLoading(false);
    } catch (error) {
      console.error('Error loading notifications:', error);
      setIsLoading(false);
    }
  }, [permissionGranted, lastNotificationIds]);

  // Request notification permission
  const requestPermission = useCallback(async () => {
    if (!isNotificationSupported()) {
      console.warn('Notifications not supported');
      return;
    }

    const permission = await requestNotificationPermission();
    setPermissionGranted(permission === 'granted');
  }, []);

  // Refresh notifications manually
  const refreshNotifications = useCallback(async () => {
    await loadNotifications();
  }, [loadNotifications]);

  // Mark as read
  const markAsRead = useCallback(() => {
    setUnreadCount(0);
  }, []);

  // Initial load and permission check
  useEffect(() => {
    loadNotifications();

    // Check if permission was already granted
    if (isNotificationSupported() && Notification.permission === 'granted') {
      setPermissionGranted(true);
    }
  }, []);

  // Auto-refresh every 1 minute
  useEffect(() => {
    const interval = setInterval(() => {
      loadNotifications();
    }, 60000); // 1 minute

    return () => clearInterval(interval);
  }, [loadNotifications]);

  const value: NotificationContextType = {
    notifications,
    upcomingBookings,
    unreadCount,
    isLoading,
    permissionGranted,
    requestPermission,
    refreshNotifications,
    markAsRead,
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}
