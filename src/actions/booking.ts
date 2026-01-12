'use server';

import { db } from '@/lib/db';
import { bookings, customers, services, type NewBooking } from '@/lib/db/schema';
import { eq, and, gte, lte, ne } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { validateTimeSlot, addMinutesToTime } from '@/lib/validation/time-slot';
import { validateStatusChange } from '@/lib/validation/status-flow';
import type { BookingStatus } from '@/lib/db/schema';

type BookingInput = {
  serviceId: string;
  customerName: string;
  customerPhone: string;
  date: string; // 'YYYY-MM-DD'
  startTime: string; // 'HH:MM'
  memo?: string;
};

/**
 * 예약 생성 (Transaction 필수 - Race Condition 방지)
 * CRITICAL: validateTimeSlot을 Transaction 내에서 실행
 */
export async function createBooking(data: BookingInput) {
  try {
    const booking = await db.transaction(async (tx) => {
      // 서비스 조회 (duration, price 필요)
      const [service] = await tx
        .select()
        .from(services)
        .where(eq(services.id, data.serviceId))
        .limit(1);

      if (!service) {
        throw new Error('서비스를 찾을 수 없습니다.');
      }

      if (!service.isActive) {
        throw new Error('비활성화된 서비스입니다.');
      }

      // 종료 시간 계산
      const endTime = addMinutesToTime(data.startTime, service.duration);

      // 1. 시간 검증 (Transaction 내에서 실행 - CRITICAL)
      await validateTimeSlot(tx, data.date, data.startTime, service.duration);

      // 2. 고객 조회 또는 생성
      let [customer] = await tx
        .select()
        .from(customers)
        .where(eq(customers.phone, data.customerPhone))
        .limit(1);

      if (!customer) {
        [customer] = await tx
          .insert(customers)
          .values({
            name: data.customerName,
            phone: data.customerPhone,
          })
          .returning();
      }

      // 3. 예약 생성
      const [newBooking] = await tx
        .insert(bookings)
        .values({
          serviceId: service.id,
          customerId: customer.id,
          date: data.date,
          startTime: data.startTime,
          endTime,
          status: 'pending',
          memo: data.memo || null,
          totalPrice: service.price,
        })
        .returning();

      return newBooking;
    });

    revalidatePath('/');
    return { success: true, data: booking };
  } catch (error: any) {
    console.error('createBooking error:', error);
    return { success: false, error: error.message || '예약 생성에 실패했습니다.' };
  }
}

/**
 * 예약 목록 조회
 */
export async function getBookings(startDate?: string, endDate?: string) {
  try {
    let query = db
      .select({
        booking: bookings,
        service: services,
        customer: customers,
      })
      .from(bookings)
      .leftJoin(services, eq(bookings.serviceId, services.id))
      .leftJoin(customers, eq(bookings.customerId, customers.id))
      .orderBy(bookings.date, bookings.startTime);

    if (startDate && endDate) {
      query = query.where(
        and(gte(bookings.date, startDate), lte(bookings.date, endDate))
      ) as any;
    }

    const results = await query;

    return { success: true, data: results };
  } catch (error) {
    console.error('getBookings error:', error);
    return { success: false, error: '예약 조회에 실패했습니다.', data: [] };
  }
}

/**
 * 예약 상세 조회
 */
export async function getBookingById(id: string) {
  try {
    const [result] = await db
      .select({
        booking: bookings,
        service: services,
        customer: customers,
      })
      .from(bookings)
      .leftJoin(services, eq(bookings.serviceId, services.id))
      .leftJoin(customers, eq(bookings.customerId, customers.id))
      .where(eq(bookings.id, id))
      .limit(1);

    if (!result) {
      return { success: false, error: '예약을 찾을 수 없습니다.' };
    }

    return { success: true, data: result };
  } catch (error) {
    console.error('getBookingById error:', error);
    return { success: false, error: '예약 조회에 실패했습니다.' };
  }
}

/**
 * 예약 상태 변경 (흐름 + 시간 검증)
 */
export async function updateBookingStatus(id: string, newStatus: BookingStatus) {
  try {
    // 기존 예약 조회
    const [existing] = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, id))
      .limit(1);

    if (!existing) {
      return { success: false, error: '예약을 찾을 수 없습니다.' };
    }

    // 상태 변경 검증 (흐름 + 시간)
    validateStatusChange(
      existing.status as BookingStatus,
      newStatus,
      existing.date,
      existing.startTime,
      existing.endTime
    );

    // 상태 변경
    const [updated] = await db
      .update(bookings)
      .set({
        status: newStatus,
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, id))
      .returning();

    revalidatePath('/');
    return { success: true, data: updated };
  } catch (error: any) {
    console.error('updateBookingStatus error:', error);
    return { success: false, error: error.message || '상태 변경에 실패했습니다.' };
  }
}

/**
 * 예약 취소
 */
export async function cancelBooking(id: string) {
  return updateBookingStatus(id, 'cancelled');
}

/**
 * 예약 수정 (시간 변경 시 중복 체크, 자기 자신 제외)
 */
export async function rescheduleBooking(
  id: string,
  date: string,
  startTime: string
) {
  try {
    const booking = await db.transaction(async (tx) => {
      // 기존 예약 조회
      const [existing] = await tx
        .select()
        .from(bookings)
        .where(eq(bookings.id, id))
        .limit(1);

      if (!existing) {
        throw new Error('예약을 찾을 수 없습니다.');
      }

      // 서비스 조회 (duration 필요)
      const [service] = await tx
        .select()
        .from(services)
        .where(eq(services.id, existing.serviceId))
        .limit(1);

      if (!service) {
        throw new Error('서비스를 찾을 수 없습니다.');
      }

      // 시간 검증 (자기 자신 제외)
      await validateTimeSlot(tx, date, startTime, service.duration, id);

      // 종료 시간 재계산
      const endTime = addMinutesToTime(startTime, service.duration);

      // 예약 수정
      const [updated] = await tx
        .update(bookings)
        .set({
          date,
          startTime,
          endTime,
          updatedAt: new Date(),
        })
        .where(eq(bookings.id, id))
        .returning();

      return updated;
    });

    revalidatePath('/');
    return { success: true, data: booking };
  } catch (error: any) {
    console.error('rescheduleBooking error:', error);
    return { success: false, error: error.message || '예약 수정에 실패했습니다.' };
  }
}
