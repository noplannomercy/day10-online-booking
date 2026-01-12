import { eq, and, ne, or, lt, gt, lte, gte } from 'drizzle-orm';
import { businessHours, bookings } from '@/lib/db/schema';
import type { db } from '@/lib/db';

type TransactionDB = Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * 시간 문자열에 분을 더하는 함수
 * @param time "10:00" 형식
 * @param minutes 더할 분
 * @returns "11:30" 형식
 */
export function addMinutesToTime(time: string, minutes: number): string {
  const [hours, mins] = time.split(':').map(Number);
  const totalMinutes = hours * 60 + mins + minutes;
  const newHours = Math.floor(totalMinutes / 60) % 24;
  const newMins = totalMinutes % 60;
  return `${String(newHours).padStart(2, '0')}:${String(newMins).padStart(2, '0')}`;
}

/**
 * 시간 슬롯 검증 (Transaction 내에서 실행)
 * CRITICAL: 모든 예약 생성/수정 시 필수 호출
 */
export async function validateTimeSlot(
  tx: TransactionDB,
  date: string, // 'YYYY-MM-DD'
  startTime: string, // 'HH:MM'
  durationMinutes: number,
  excludeBookingId?: string // 수정 시 자기 자신 제외
): Promise<void> {
  // 0. 과거 날짜 체크 (NEW - CRITICAL)
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const bookingDate = new Date(date);
  bookingDate.setHours(0, 0, 0, 0);

  if (bookingDate < today) {
    throw new Error('과거 날짜는 예약할 수 없습니다.');
  }

  // 1. 종료 시간 계산
  const endTime = addMinutesToTime(startTime, durationMinutes);

  // 자정을 넘기는 경우 체크
  if (endTime < startTime) {
    throw new Error('예약이 자정을 넘길 수 없습니다.');
  }

  // 2. 영업시간 조회
  const dayOfWeek = bookingDate.getDay();
  const [hours] = await tx
    .select()
    .from(businessHours)
    .where(eq(businessHours.dayOfWeek, dayOfWeek))
    .limit(1);

  if (!hours) {
    throw new Error('영업시간 정보를 찾을 수 없습니다.');
  }

  if (!hours.isOpen) {
    throw new Error('휴무일입니다.');
  }

  // 3. 영업시간 범위 체크
  if (startTime < hours.openTime) {
    throw new Error(`영업 시작 시간(${hours.openTime}) 이전입니다.`);
  }

  if (endTime > hours.closeTime) {
    throw new Error(`영업 종료 시간(${hours.closeTime})을 초과합니다.`);
  }

  // 4. 휴식시간 체크
  if (hours.breakStart && hours.breakEnd) {
    // 예약 시간이 휴식시간과 겹치는지 확인
    // startTime < breakEnd AND endTime > breakStart
    if (startTime < hours.breakEnd && endTime > hours.breakStart) {
      throw new Error(`휴식 시간(${hours.breakStart}-${hours.breakEnd})과 겹칩니다.`);
    }
  }

  // 5. 중복 예약 체크 (자기 자신 제외)
  const conditions: any[] = [
    eq(bookings.date, date),
    ne(bookings.status, 'cancelled'),
    // 시간 겹침 체크
    or(
      // 시작 시간이 기존 예약 중간에 있는 경우
      and(lte(bookings.startTime, startTime), gt(bookings.endTime, startTime)),
      // 종료 시간이 기존 예약 중간에 있는 경우
      and(lt(bookings.startTime, endTime), gte(bookings.endTime, endTime)),
      // 기존 예약을 완전히 포함하는 경우
      and(gte(bookings.startTime, startTime), lt(bookings.endTime, endTime))
    ),
  ];

  // 수정 시 자기 자신 제외
  if (excludeBookingId) {
    conditions.push(ne(bookings.id, excludeBookingId));
  }

  const overlapping = await tx
    .select()
    .from(bookings)
    .where(and(...conditions));

  if (overlapping.length > 0) {
    throw new Error('이미 예약된 시간입니다.');
  }
}

/**
 * 예약 가능한 시간 슬롯 조회
 */
export async function getAvailableTimeSlots(
  date: string,
  durationMinutes: number
): Promise<string[]> {
  // TODO: Phase 5에서 구현 (예약 가능 시간 목록 반환)
  return [];
}
