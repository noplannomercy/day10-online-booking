'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { BookingStatus } from '@/lib/db/schema';

export type FilterValues = {
  startDate: string;
  endDate: string;
  status: BookingStatus | 'all';
  customerQuery: string;
};

type BookingFilterProps = {
  onFilterChange: (filters: FilterValues) => void;
};

export function BookingFilter({ onFilterChange }: BookingFilterProps) {
  const [filters, setFilters] = useState<FilterValues>({
    startDate: '',
    endDate: '',
    status: 'all',
    customerQuery: '',
  });

  const handleChange = (key: keyof FilterValues, value: string) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  const handleReset = () => {
    const resetFilters: FilterValues = {
      startDate: '',
      endDate: '',
      status: 'all',
      customerQuery: '',
    };
    setFilters(resetFilters);
    onFilterChange(resetFilters);
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="space-y-2">
            <Label htmlFor="startDate">시작 날짜</Label>
            <Input
              id="startDate"
              type="date"
              value={filters.startDate}
              onChange={(e) => handleChange('startDate', e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="endDate">종료 날짜</Label>
            <Input
              id="endDate"
              type="date"
              value={filters.endDate}
              onChange={(e) => handleChange('endDate', e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="status">상태</Label>
            <Select
              value={filters.status}
              onValueChange={(value) => handleChange('status', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">전체</SelectItem>
                <SelectItem value="pending">대기</SelectItem>
                <SelectItem value="confirmed">확정</SelectItem>
                <SelectItem value="completed">완료</SelectItem>
                <SelectItem value="cancelled">취소</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="customerQuery">고객 검색</Label>
            <div className="flex gap-2">
              <Input
                id="customerQuery"
                placeholder="이름/전화번호"
                value={filters.customerQuery}
                onChange={(e) => handleChange('customerQuery', e.target.value)}
              />
              <Button variant="outline" onClick={handleReset}>
                초기화
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
