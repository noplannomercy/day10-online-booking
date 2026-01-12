'use client';

import { useNotifications } from './notification-provider';
import { BookingStatusBadge } from '@/components/booking/booking-status-badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Clock, AlertCircle, Bell, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

export function NotificationDropdown() {
  const { notifications, isLoading } = useNotifications();

  if (isLoading) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        로딩 중...
      </div>
    );
  }

  if (notifications.length === 0) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        <Bell className="h-12 w-12 mx-auto mb-3 opacity-50" />
        <div>오늘 예약이 없습니다.</div>
      </div>
    );
  }

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      case 'warning':
        return <Clock className="h-4 w-4 text-orange-500" />;
      case 'new':
        return <Sparkles className="h-4 w-4 text-blue-500" />;
      default:
        return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getPriorityLabel = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return '곧 시작';
      case 'warning':
        return '다가오는 예약';
      case 'new':
        return 'NEW';
      default:
        return null;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return 'bg-red-50 border-red-200';
      case 'warning':
        return 'bg-orange-50 border-orange-200';
      case 'new':
        return 'bg-blue-50 border-blue-200';
      default:
        return 'bg-background';
    }
  };

  return (
    <div className="w-full">
      <div className="p-3 border-b bg-muted/30">
        <div className="font-semibold text-sm">오늘의 예약 ({notifications.length}건)</div>
      </div>

      <ScrollArea className="h-[400px]">
        <div className="p-2 space-y-2">
          {notifications.map(({ booking, service, customer, priority }) => {
            const label = getPriorityLabel(priority);

            return (
              <div
                key={booking.id}
                className={cn(
                  'p-3 rounded-lg border transition-colors hover:bg-muted/50',
                  getPriorityColor(priority)
                )}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5">{getPriorityIcon(priority)}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      {label && (
                        <span
                          className={cn(
                            'text-xs font-bold px-2 py-0.5 rounded',
                            priority === 'urgent' && 'bg-red-500 text-white',
                            priority === 'warning' && 'bg-orange-500 text-white',
                            priority === 'new' && 'bg-blue-500 text-white'
                          )}
                        >
                          {label}
                        </span>
                      )}
                      <span className="text-sm font-medium">
                        {booking.startTime}
                      </span>
                    </div>

                    <div className="font-medium text-sm mb-1">
                      {service?.name}
                    </div>

                    <div className="text-sm text-muted-foreground mb-2">
                      {customer?.name} • {customer?.phone}
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="text-xs text-muted-foreground">
                        {booking.startTime} - {booking.endTime}
                      </div>
                      <div className="text-sm font-medium">
                        ₩{booking.totalPrice.toLocaleString()}
                      </div>
                    </div>

                    {booking.memo && (
                      <div className="text-xs text-muted-foreground mt-2 border-t pt-2">
                        메모: {booking.memo}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
