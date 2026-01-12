'use server';

import { db } from '@/lib/db';
import { businessHours, bookings, type NewBusinessHour } from '@/lib/db/schema';
import { eq, and, gte, lte } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';

export async function getBusinessHours() {
  try {
    const hours = await db
      .select()
      .from(businessHours)
      .orderBy(businessHours.dayOfWeek);

    return { success: true, data: hours };
  } catch (error) {
    console.error('getBusinessHours error:', error);
    return { success: false, error: '영업시간 조회에 실패했습니다.', data: [] };
  }
}

export async function updateBusinessHours(
  dayOfWeek: number,
  data: Omit<NewBusinessHour, 'dayOfWeek'>
) {
  try {
    // 기존 예약 확인 (경고용)
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const futureBookings = await db
      .select()
      .from(bookings)
      .where(
        and(
          gte(bookings.date, today.toISOString().split('T')[0]),
          eq(bookings.status, 'pending')
        )
      );

    // 변경하려는 요일의 미래 예약 필터링
    const affectedBookings = futureBookings.filter((booking) => {
      const bookingDate = new Date(booking.date);
      return bookingDate.getDay() === dayOfWeek;
    });

    // 영업시간 업데이트
    const [updated] = await db
      .update(businessHours)
      .set({
        isOpen: data.isOpen,
        openTime: data.openTime,
        closeTime: data.closeTime,
        breakStart: data.breakStart,
        breakEnd: data.breakEnd,
      })
      .where(eq(businessHours.dayOfWeek, dayOfWeek))
      .returning();

    revalidatePath('/');

    // 영향받는 예약이 있으면 경고 메시지 반환
    if (affectedBookings.length > 0) {
      return {
        success: true,
        data: updated,
        warning: `이 변경사항은 ${affectedBookings.length}개의 기존 예약에 영향을 줄 수 있습니다.`,
      };
    }

    return { success: true, data: updated };
  } catch (error) {
    console.error('updateBusinessHours error:', error);
    return { success: false, error: '영업시간 수정에 실패했습니다.' };
  }
}

export async function getBusinessHourByDay(dayOfWeek: number) {
  try {
    const [hours] = await db
      .select()
      .from(businessHours)
      .where(eq(businessHours.dayOfWeek, dayOfWeek))
      .limit(1);

    if (!hours) {
      return { success: false, error: '영업시간을 찾을 수 없습니다.' };
    }

    return { success: true, data: hours };
  } catch (error) {
    console.error('getBusinessHourByDay error:', error);
    return { success: false, error: '영업시간 조회에 실패했습니다.' };
  }
}
