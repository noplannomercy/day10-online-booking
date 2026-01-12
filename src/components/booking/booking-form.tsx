'use client';

import { useState } from 'react';
import { Service } from '@/lib/db/schema';
import { createBooking } from '@/actions/booking';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import { addMinutesToTime } from '@/lib/validation/time-slot';

type BookingFormProps = {
  services: Service[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
};

export function BookingForm({
  services,
  open,
  onOpenChange,
  onSuccess,
}: BookingFormProps) {
  const [formData, setFormData] = useState({
    serviceId: '',
    customerName: '',
    customerPhone: '',
    date: '',
    startTime: '',
    memo: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedService = services.find((s) => s.id === formData.serviceId);
  const endTime = selectedService && formData.startTime
    ? addMinutesToTime(formData.startTime, selectedService.duration)
    : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const result = await createBooking(formData);
      if (result.success) {
        toast.success('예약이 생성되었습니다.');
        setFormData({
          serviceId: '',
          customerName: '',
          customerPhone: '',
          date: '',
          startTime: '',
          memo: '',
        });
        onSuccess?.();
        onOpenChange(false);
      } else {
        toast.error(result.error || '예약 생성에 실패했습니다.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeServices = services.filter((s) => s.isActive);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>새 예약 등록</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="service">서비스 *</Label>
            <Select
              value={formData.serviceId}
              onValueChange={(value) =>
                setFormData({ ...formData, serviceId: value })
              }
              required
            >
              <SelectTrigger>
                <SelectValue placeholder="서비스 선택" />
              </SelectTrigger>
              <SelectContent>
                {activeServices.map((service) => (
                  <SelectItem key={service.id} value={service.id}>
                    {service.name} ({service.duration}분 - ₩
                    {service.price.toLocaleString()})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="date">예약 날짜 *</Label>
              <Input
                id="date"
                type="date"
                value={formData.date}
                onChange={(e) =>
                  setFormData({ ...formData, date: e.target.value })
                }
                required
                min={new Date().toISOString().split('T')[0]}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="startTime">시작 시간 *</Label>
              <Input
                id="startTime"
                type="time"
                value={formData.startTime}
                onChange={(e) =>
                  setFormData({ ...formData, startTime: e.target.value })
                }
                required
              />
            </div>
          </div>

          {endTime && (
            <div className="text-sm text-muted-foreground">
              종료 시간: {endTime}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="customerName">고객명 *</Label>
            <Input
              id="customerName"
              value={formData.customerName}
              onChange={(e) =>
                setFormData({ ...formData, customerName: e.target.value })
              }
              required
              placeholder="홍길동"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="customerPhone">연락처 *</Label>
            <Input
              id="customerPhone"
              type="tel"
              value={formData.customerPhone}
              onChange={(e) =>
                setFormData({ ...formData, customerPhone: e.target.value })
              }
              required
              placeholder="010-1234-5678"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="memo">메모</Label>
            <Textarea
              id="memo"
              value={formData.memo}
              onChange={(e) =>
                setFormData({ ...formData, memo: e.target.value })
              }
              placeholder="추가 요청사항"
              rows={2}
            />
          </div>

          {selectedService && (
            <div className="p-3 bg-muted rounded-md">
              <div className="text-sm font-medium">총 금액</div>
              <div className="text-2xl font-bold">
                ₩{selectedService.price.toLocaleString()}
              </div>
            </div>
          )}

          <div className="flex justify-end space-x-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              취소
            </Button>
            <Button type="submit" disabled={isSubmitting || !formData.serviceId}>
              {isSubmitting ? '등록 중...' : '예약 등록'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
