import { Badge } from '@/components/ui/badge';
import { BookingStatus } from '@/lib/db/schema';
import { STATUS_COLORS, STATUS_LABELS } from '@/types';

type BookingStatusBadgeProps = {
  status: BookingStatus;
  size?: 'default' | 'sm';
};

export function BookingStatusBadge({ status, size = 'default' }: BookingStatusBadgeProps) {
  return (
    <Badge
      className={`${STATUS_COLORS[status]} ${size === 'sm' ? 'text-[10px] px-1 py-0' : ''}`}
      variant="outline"
    >
      {STATUS_LABELS[status]}
    </Badge>
  );
}
