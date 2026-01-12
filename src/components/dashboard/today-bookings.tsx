import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BookingStatusBadge } from '@/components/booking/booking-status-badge';
import { Booking, Service, BookingStatus } from '@/lib/db/schema';
import { Clock } from 'lucide-react';

type BookingWithService = {
  booking: Booking;
  service: Service | null;
};

type TodayBookingsProps = {
  bookings: BookingWithService[];
};

export function TodayBookings({ bookings }: TodayBookingsProps) {
  if (bookings.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>오늘의 예약</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            오늘 예약이 없습니다.
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>오늘의 예약 ({bookings.length}건)</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {bookings.map(({ booking, service }) => (
            <div
              key={booking.id}
              className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1 text-muted-foreground min-w-[80px]">
                  <Clock className="h-4 w-4" />
                  <span className="text-sm font-medium">{booking.startTime}</span>
                </div>
                <div>
                  <div className="font-medium">{service?.name}</div>
                  <div className="text-sm text-muted-foreground">
                    {booking.startTime} - {booking.endTime}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="text-right mr-2">
                  <div className="text-sm font-medium">
                    ₩{booking.totalPrice.toLocaleString()}
                  </div>
                </div>
                <BookingStatusBadge status={booking.status as BookingStatus} />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
