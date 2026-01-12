import { BookingStatus } from '@/lib/db/schema';

/**
 * 상태 전환 규칙
 */
const STATUS_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  completed: [], // 완료 후 변경 불가
  cancelled: [], // 취소 후 변경 불가
};

/**
 * 상태 변경 가능 여부 검증 (흐름 + 시간)
 * CRITICAL: 모든 상태 변경 시 필수 호출
 */
export function validateStatusChange(
  currentStatus: BookingStatus,
  newStatus: BookingStatus,
  bookingDate: string, // 'YYYY-MM-DD'
  startTime: string, // 'HH:MM'
  endTime: string // 'HH:MM'
): void {
  // 1. 흐름 검증
  const allowedTransitions = STATUS_TRANSITIONS[currentStatus];
  if (!allowedTransitions.includes(newStatus)) {
    throw new Error(`${currentStatus} 상태에서 ${newStatus}(으)로 변경할 수 없습니다.`);
  }

  // 2. 시간 기반 검증
  const now = new Date();
  const bookingStart = new Date(`${bookingDate}T${startTime}`);
  const bookingEnd = new Date(`${bookingDate}T${endTime}`);

  // completed: 예약 종료 시간이 지난 후만 가능
  if (newStatus === 'completed' && bookingEnd > now) {
    throw new Error('아직 예약 시간이 지나지 않았습니다.');
  }

  // cancelled: 예약 시작 시간 전만 가능
  if (newStatus === 'cancelled' && bookingStart < now) {
    throw new Error('이미 시작된 예약은 취소할 수 없습니다.');
  }
}

/**
 * 상태별 레이블
 */
export function getStatusLabel(status: BookingStatus): string {
  const labels: Record<BookingStatus, string> = {
    pending: '대기',
    confirmed: '확정',
    completed: '완료',
    cancelled: '취소',
  };
  return labels[status];
}

/**
 * 다음 가능한 상태 목록
 */
export function getNextStatuses(
  currentStatus: BookingStatus,
  bookingDate: string,
  startTime: string,
  endTime: string
): BookingStatus[] {
  const allowedTransitions = STATUS_TRANSITIONS[currentStatus];
  const now = new Date();
  const bookingStart = new Date(`${bookingDate}T${startTime}`);
  const bookingEnd = new Date(`${bookingDate}T${endTime}`);

  return allowedTransitions.filter((status) => {
    try {
      validateStatusChange(currentStatus, status, bookingDate, startTime, endTime);
      return true;
    } catch {
      return false;
    }
  });
}
