'use client';

import { useState } from 'react';
import { Service, Booking, Customer } from '@/lib/db/schema';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { BookingStatusBadge } from './booking-status-badge';
import { BookingForm } from './booking-form';
import { updateBookingStatus } from '@/actions/booking';
import { toast } from 'sonner';

type BookingWithDetails = {
  booking: Booking;
  service: Service | null;
  customer: Customer | null;
};

type BookingListProps = {
  bookings: BookingWithDetails[];
  services: Service[];
};

export function BookingList({ bookings: initialBookings, services }: BookingListProps) {
  const [bookings, setBookings] = useState(initialBookings);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const handleStatusChange = async (bookingId: string, newStatus: 'confirmed' | 'completed' | 'cancelled') => {
    const result = await updateBookingStatus(bookingId, newStatus);
    if (result.success && result.data) {
      setBookings((prev) =>
        prev.map((b) =>
          b.booking.id === bookingId
            ? { ...b, booking: result.data! }
            : b
        )
      );
      toast.success('상태가 변경되었습니다.');
    } else {
      toast.error(result.error || '상태 변경에 실패했습니다.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">예약 관리</h2>
        <Button onClick={() => setIsFormOpen(true)}>+ 새 예약</Button>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>날짜</TableHead>
            <TableHead>시간</TableHead>
            <TableHead>고객</TableHead>
            <TableHead>서비스</TableHead>
            <TableHead>금액</TableHead>
            <TableHead>상태</TableHead>
            <TableHead className="text-right">작업</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {bookings.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center text-muted-foreground">
                예약이 없습니다.
              </TableCell>
            </TableRow>
          ) : (
            bookings.map(({ booking, service, customer }) => (
              <TableRow key={booking.id}>
                <TableCell>{booking.date}</TableCell>
                <TableCell>
                  {booking.startTime} - {booking.endTime}
                </TableCell>
                <TableCell>
                  {customer?.name}
                  <br />
                  <span className="text-xs text-muted-foreground">
                    {customer?.phone}
                  </span>
                </TableCell>
                <TableCell>{service?.name}</TableCell>
                <TableCell>₩{booking.totalPrice.toLocaleString()}</TableCell>
                <TableCell>
                  <BookingStatusBadge status={booking.status as any} />
                </TableCell>
                <TableCell className="text-right space-x-2">
                  {booking.status === 'pending' && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleStatusChange(booking.id, 'confirmed')}
                    >
                      확정
                    </Button>
                  )}
                  {booking.status === 'confirmed' && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleStatusChange(booking.id, 'completed')}
                    >
                      완료
                    </Button>
                  )}
                  {(booking.status === 'pending' || booking.status === 'confirmed') && (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleStatusChange(booking.id, 'cancelled')}
                    >
                      취소
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <BookingForm
        services={services}
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        onSuccess={() => {
          // 페이지 리로드 또는 데이터 새로고침
          window.location.reload();
        }}
      />
    </div>
  );
}
