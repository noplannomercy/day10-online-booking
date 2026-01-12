'use client';

import { useState } from 'react';
import { BusinessHour } from '@/lib/db/schema';
import { updateBusinessHours } from '@/actions/business-hours';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DAYS_OF_WEEK } from '@/types';
import { toast } from 'sonner';

type BusinessHoursFormProps = {
  businessHours: BusinessHour[];
};

export function BusinessHoursForm({
  businessHours: initialHours,
}: BusinessHoursFormProps) {
  const [hours, setHours] = useState(initialHours);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (
    dayOfWeek: number,
    field: keyof BusinessHour,
    value: any
  ) => {
    setHours((prev) =>
      prev.map((h) => (h.dayOfWeek === dayOfWeek ? { ...h, [field]: value } : h))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const promises = hours.map((h) =>
        updateBusinessHours(h.dayOfWeek, {
          isOpen: h.isOpen,
          openTime: h.openTime,
          closeTime: h.closeTime,
          breakStart: h.breakStart || null,
          breakEnd: h.breakEnd || null,
        })
      );

      const results = await Promise.all(promises);
      const warnings = results.filter((r) => r.warning).map((r) => r.warning);

      if (warnings.length > 0) {
        toast.warning(warnings.join('\n'));
      } else {
        toast.success('영업시간이 저장되었습니다.');
      }
    } catch (error) {
      toast.error('저장에 실패했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">영업시간 설정</h2>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? '저장 중...' : '저장'}
        </Button>
      </div>

      <div className="grid gap-4">
        {hours.map((hour) => {
          const day = DAYS_OF_WEEK.find((d) => d.value === hour.dayOfWeek);

          return (
            <Card key={hour.dayOfWeek}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>{day?.label}</span>
                  <div className="flex items-center space-x-2">
                    <Label htmlFor={`open-${hour.dayOfWeek}`}>영업</Label>
                    <Switch
                      id={`open-${hour.dayOfWeek}`}
                      checked={hour.isOpen}
                      onCheckedChange={(checked) =>
                        handleChange(hour.dayOfWeek, 'isOpen', checked)
                      }
                    />
                  </div>
                </CardTitle>
              </CardHeader>

              {hour.isOpen && (
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor={`open-time-${hour.dayOfWeek}`}>
                        시작 시간
                      </Label>
                      <Input
                        id={`open-time-${hour.dayOfWeek}`}
                        type="time"
                        value={hour.openTime}
                        onChange={(e) =>
                          handleChange(hour.dayOfWeek, 'openTime', e.target.value)
                        }
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor={`close-time-${hour.dayOfWeek}`}>
                        종료 시간
                      </Label>
                      <Input
                        id={`close-time-${hour.dayOfWeek}`}
                        type="time"
                        value={hour.closeTime}
                        onChange={(e) =>
                          handleChange(hour.dayOfWeek, 'closeTime', e.target.value)
                        }
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor={`break-start-${hour.dayOfWeek}`}>
                        휴식 시작 (선택)
                      </Label>
                      <Input
                        id={`break-start-${hour.dayOfWeek}`}
                        type="time"
                        value={hour.breakStart || ''}
                        onChange={(e) =>
                          handleChange(hour.dayOfWeek, 'breakStart', e.target.value)
                        }
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor={`break-end-${hour.dayOfWeek}`}>
                        휴식 종료 (선택)
                      </Label>
                      <Input
                        id={`break-end-${hour.dayOfWeek}`}
                        type="time"
                        value={hour.breakEnd || ''}
                        onChange={(e) =>
                          handleChange(hour.dayOfWeek, 'breakEnd', e.target.value)
                        }
                      />
                    </div>
                  </div>
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>
    </form>
  );
}
