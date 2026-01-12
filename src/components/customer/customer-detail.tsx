'use client';

import { useEffect, useState } from 'react';
import { getCustomerWithBookings } from '@/actions/customer';
import { Customer, Booking, Service } from '@/lib/db/schema';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { BookingStatusBadge } from '@/components/booking/booking-status-badge';
import { Skeleton } from '@/components/ui/skeleton';
import { User, Phone, Mail, Calendar, DollarSign } from 'lucide-react';

type CustomerDetailProps = {
  customerId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type BookingWithService = {
  booking: Booking;
  service: Service | null;
};

type CustomerData = {
  customer: Customer;
  bookings: BookingWithService[];
};

export function CustomerDetail({
  customerId,
  open,
  onOpenChange,
}: CustomerDetailProps) {
  const [data, setData] = useState<CustomerData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (open && customerId) {
      loadCustomerData();
    }
  }, [open, customerId]);

  const loadCustomerData = async () => {
    setIsLoading(true);
    const result = await getCustomerWithBookings(customerId);
    if (result.success && result.data) {
      setData(result.data as CustomerData);
    }
    setIsLoading(false);
  };

  const totalBookings = data?.bookings.length || 0;
  const completedBookings =
    data?.bookings.filter((b) => b.booking.status === 'completed').length || 0;
  const totalRevenue =
    data?.bookings
      .filter((b) => b.booking.status === 'completed')
      .reduce((sum, b) => sum + Number(b.booking.totalPrice), 0) || 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>고객 상세 정보</DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : data ? (
          <div className="space-y-6">
            {/* Customer Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <div>
                  <div className="text-sm text-muted-foreground">이름</div>
                  <div className="font-medium">{data.customer.name}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <div>
                  <div className="text-sm text-muted-foreground">전화번호</div>
                  <div className="font-medium">{data.customer.phone}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <div>
                  <div className="text-sm text-muted-foreground">이메일</div>
                  <div className="font-medium">
                    {data.customer.email || '-'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <div>
                  <div className="text-sm text-muted-foreground">가입일</div>
                  <div className="font-medium">
                    {new Date(data.customer.createdAt).toLocaleDateString('ko-KR')}
                  </div>
                </div>
              </div>
              {data.customer.memo && (
                <div className="md:col-span-2">
                  <div className="text-sm text-muted-foreground">메모</div>
                  <div className="font-medium">{data.customer.memo}</div>
                </div>
              )}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4">
              <div className="p-4 border rounded-lg">
                <div className="text-sm text-muted-foreground">총 예약</div>
                <div className="text-2xl font-bold">{totalBookings}건</div>
              </div>
              <div className="p-4 border rounded-lg">
                <div className="text-sm text-muted-foreground">완료 예약</div>
                <div className="text-2xl font-bold">{completedBookings}건</div>
              </div>
              <div className="p-4 border rounded-lg">
                <div className="text-sm text-muted-foreground">총 매출</div>
                <div className="text-2xl font-bold">
                  ₩{totalRevenue.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Booking History */}
            <div>
              <h3 className="text-lg font-semibold mb-3">예약 히스토리</h3>
              {data.bookings.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  예약 히스토리가 없습니다.
                </div>
              ) : (
                <div className="space-y-2">
                  {data.bookings.map(({ booking, service }) => (
                    <div
                      key={booking.id}
                      className="p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="font-medium">{service?.name}</div>
                          <div className="text-sm text-muted-foreground mt-1">
                            {booking.date} • {booking.startTime} -{' '}
                            {booking.endTime}
                          </div>
                          {booking.memo && (
                            <div className="text-sm text-muted-foreground mt-1">
                              메모: {booking.memo}
                            </div>
                          )}
                        </div>
                        <div className="text-right ml-4">
                          <div className="font-medium mb-1">
                            ₩{booking.totalPrice.toLocaleString()}
                          </div>
                          <BookingStatusBadge status={booking.status as any} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            고객 정보를 불러올 수 없습니다.
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
