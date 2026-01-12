'use client';

import { useState, useEffect } from 'react';
import { useNotifications } from './notification-provider';
import { NotificationDropdown } from './notification-dropdown';
import { Button } from '@/components/ui/button';
import { Bell } from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

export function NotificationBadge() {
  const {
    notifications,
    unreadCount,
    permissionGranted,
    requestPermission,
    markAsRead,
  } = useNotifications();
  const [isOpen, setIsOpen] = useState(false);
  const [showPermissionPrompt, setShowPermissionPrompt] = useState(false);

  // Check if we should show permission prompt
  useEffect(() => {
    if (!permissionGranted && notifications.length > 0) {
      setShowPermissionPrompt(true);
    }
  }, [permissionGranted, notifications]);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (open) {
      markAsRead();
    }
  };

  const handleRequestPermission = async () => {
    await requestPermission();
    setShowPermissionPrompt(false);
  };

  return (
    <Popover open={isOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center font-bold">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-96 p-0">
        {showPermissionPrompt && (
          <div className="p-4 border-b bg-muted/50">
            <div className="text-sm font-medium mb-2">알림 권한 요청</div>
            <div className="text-xs text-muted-foreground mb-3">
              브라우저 알림을 받으려면 권한을 허용해주세요.
            </div>
            <Button size="sm" onClick={handleRequestPermission} className="w-full">
              알림 허용
            </Button>
          </div>
        )}
        <NotificationDropdown />
      </PopoverContent>
    </Popover>
  );
}
