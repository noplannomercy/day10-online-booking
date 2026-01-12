// Web Notifications API helper functions

export type NotificationPermission = 'granted' | 'denied' | 'default';

/**
 * Check if browser supports notifications
 */
export function isNotificationSupported(): boolean {
  return 'Notification' in window;
}

/**
 * Get current notification permission status
 */
export function getNotificationPermission(): NotificationPermission {
  if (!isNotificationSupported()) {
    return 'denied';
  }
  return Notification.permission as NotificationPermission;
}

/**
 * Request notification permission from user
 */
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!isNotificationSupported()) {
    console.warn('Notifications are not supported in this browser');
    return 'denied';
  }

  if (Notification.permission === 'granted') {
    return 'granted';
  }

  try {
    const permission = await Notification.requestPermission();
    return permission as NotificationPermission;
  } catch (error) {
    console.error('Error requesting notification permission:', error);
    return 'denied';
  }
}

/**
 * Show a browser notification
 */
export function showNotification(
  title: string,
  options?: {
    body?: string;
    icon?: string;
    badge?: string;
    tag?: string;
    data?: any;
    requireInteraction?: boolean;
  }
): Notification | null {
  if (!isNotificationSupported()) {
    console.warn('Notifications are not supported');
    return null;
  }

  if (Notification.permission !== 'granted') {
    console.warn('Notification permission not granted');
    return null;
  }

  try {
    const notification = new Notification(title, {
      icon: options?.icon || '/icon.png',
      badge: options?.badge || '/badge.png',
      ...options,
    });

    // Auto-close after 5 seconds (unless requireInteraction is true)
    if (!options?.requireInteraction) {
      setTimeout(() => {
        notification.close();
      }, 5000);
    }

    return notification;
  } catch (error) {
    console.error('Error showing notification:', error);
    return null;
  }
}

/**
 * Show a booking notification
 */
export function showBookingNotification(
  customerName: string,
  serviceName: string,
  startTime: string,
  endTime: string,
  priority: 'urgent' | 'warning' | 'new' | 'normal' = 'normal'
): Notification | null {
  let title = '';
  let body = '';
  let requireInteraction = false;

  switch (priority) {
    case 'urgent':
      title = '⚠️ 곧 시작 예약!';
      body = `${customerName}님의 ${serviceName} 예약이 10분 후 시작합니다.\n시간: ${startTime} - ${endTime}`;
      requireInteraction = true;
      break;
    case 'warning':
      title = '⏰ 다가오는 예약';
      body = `${customerName}님의 ${serviceName} 예약이 1시간 이내 시작합니다.\n시간: ${startTime} - ${endTime}`;
      break;
    case 'new':
      title = '🔔 새 예약!';
      body = `${customerName}님의 ${serviceName} 예약이 등록되었습니다.\n시간: ${startTime} - ${endTime}`;
      break;
    default:
      title = '예약 알림';
      body = `${customerName}님의 ${serviceName} 예약\n시간: ${startTime} - ${endTime}`;
      break;
  }

  return showNotification(title, {
    body,
    requireInteraction,
    tag: `booking-${priority}`,
  });
}

/**
 * Check if notification permission was previously denied
 */
export function isNotificationDenied(): boolean {
  return getNotificationPermission() === 'denied';
}

/**
 * Check if notification permission was granted
 */
export function isNotificationGranted(): boolean {
  return getNotificationPermission() === 'granted';
}
