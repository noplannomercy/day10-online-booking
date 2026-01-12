import { Badge } from '@/components/ui/badge';
import { BookingStatus } from '@/lib/db/schema';
import { STATUS_COLORS, STATUS_LABELS } from '@/types';

type BookingStatusBadgeProps = {
  status: BookingStatus;
};

export function BookingStatusBadge({ status }: BookingStatusBadgeProps) {
  return (
    <Badge className={STATUS_COLORS[status]} variant="outline">
      {STATUS_LABELS[status]}
    </Badge>
  );
}
