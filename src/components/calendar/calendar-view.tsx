'use client';

import { useState, useMemo } from 'react';
import { Service, Booking, Customer } from '@/lib/db/schema';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { BookingStatusBadge } from '@/components/booking/booking-status-badge';
import { ChevronLeft, ChevronRight } from 'lucide-react';

type BookingWithDetails = {
  booking: Booking;
  service: Service | null;
  customer: Customer | null;
};

type CalendarViewProps = {
  bookings: BookingWithDetails[];
};

export function CalendarView({ bookings }: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());

  // Get year and month
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Calculate calendar days
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startDate = new Date(firstDay);
  startDate.setDate(startDate.getDate() - startDate.getDay()); // Start from Sunday

  const days: Date[] = [];
  const current = new Date(startDate);
  while (current <= lastDay || current.getDay() !== 0) {
    days.push(new Date(current));
    current.setDate(current.getDate() + 1);
  }

  // Group bookings by date
  const bookingsByDate = useMemo(() => {
    const grouped: Record<string, BookingWithDetails[]> = {};
    bookings.forEach((item) => {
      const date = item.booking.date;
      if (!grouped[date]) {
        grouped[date] = [];
      }
      grouped[date].push(item);
    });
    return grouped;
  }, [bookings]);

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  const formatDateKey = (date: Date) => {
    return date.toISOString().split('T')[0];
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  const isCurrentMonth = (date: Date) => {
    return date.getMonth() === month;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">예약 캘린더</h2>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleToday}>
            오늘
          </Button>
          <Button variant="outline" size="icon" onClick={handlePrevMonth}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="text-lg font-medium min-w-[140px] text-center">
            {year}년 {month + 1}월
          </div>
          <Button variant="outline" size="icon" onClick={handleNextMonth}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-7 gap-2">
            {/* Day headers */}
            {['일', '월', '화', '수', '목', '금', '토'].map((day) => (
              <div
                key={day}
                className="text-center font-medium text-sm text-muted-foreground p-2"
              >
                {day}
              </div>
            ))}

            {/* Calendar days */}
            {days.map((day) => {
              const dateKey = formatDateKey(day);
              const dayBookings = bookingsByDate[dateKey] || [];
              const isTodayDate = isToday(day);
              const isCurrentMonthDate = isCurrentMonth(day);

              return (
                <div
                  key={day.toISOString()}
                  className={`
                    min-h-[100px] p-2 border rounded-lg
                    ${!isCurrentMonthDate ? 'bg-muted/50 text-muted-foreground' : ''}
                    ${isTodayDate ? 'bg-primary/10 border-primary' : ''}
                  `}
                >
                  <div
                    className={`text-sm font-medium mb-1 ${
                      isTodayDate ? 'text-primary' : ''
                    }`}
                  >
                    {day.getDate()}
                  </div>
                  <div className="space-y-1">
                    {dayBookings.map(({ booking, service, customer }) => (
                      <div
                        key={booking.id}
                        className="text-xs p-1 rounded bg-background border"
                      >
                        <div className="font-medium truncate">
                          {booking.startTime}
                        </div>
                        <div className="truncate text-muted-foreground">
                          {customer?.name}
                        </div>
                        <BookingStatusBadge
                          status={booking.status as any}
                          size="sm"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center gap-4 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded border border-primary bg-primary/10" />
          <span>오늘</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded border bg-background" />
          <span>예약 있는 날</span>
        </div>
      </div>
    </div>
  );
}
