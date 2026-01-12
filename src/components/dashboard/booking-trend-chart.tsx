'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

type BookingTrend = {
  date: string;
  count: number;
};

type BookingTrendChartProps = {
  data: BookingTrend[];
};

export function BookingTrendChart({ data }: BookingTrendChartProps) {
  const chartData = data.map((item) => ({
    date: new Date(item.date).toLocaleDateString('ko-KR', {
      month: 'short',
      day: 'numeric',
    }),
    count: item.count,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>최근 7일 예약 추이</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="count" fill="#3b82f6" name="예약 수" />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
