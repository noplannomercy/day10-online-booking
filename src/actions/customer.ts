'use server';

import { db } from '@/lib/db';
import { customers, bookings, services, type NewCustomer } from '@/lib/db/schema';
import { eq, or, like, desc } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';

export async function createCustomer(data: NewCustomer) {
  try {
    const [customer] = await db
      .insert(customers)
      .values({
        name: data.name,
        phone: data.phone,
        email: data.email,
        memo: data.memo,
      })
      .returning();

    revalidatePath('/');
    return { success: true, data: customer };
  } catch (error) {
    console.error('createCustomer error:', error);
    return { success: false, error: '고객 생성에 실패했습니다.' };
  }
}

export async function getCustomers() {
  try {
    const allCustomers = await db
      .select()
      .from(customers)
      .orderBy(customers.createdAt);

    return { success: true, data: allCustomers };
  } catch (error) {
    console.error('getCustomers error:', error);
    return { success: false, error: '고객 조회에 실패했습니다.', data: [] };
  }
}

export async function searchCustomers(query: string) {
  try {
    const results = await db
      .select()
      .from(customers)
      .where(
        or(
          like(customers.name, `%${query}%`),
          like(customers.phone, `%${query}%`)
        )
      );

    return { success: true, data: results };
  } catch (error) {
    console.error('searchCustomers error:', error);
    return { success: false, error: '고객 검색에 실패했습니다.', data: [] };
  }
}

export async function updateCustomer(id: string, data: Partial<NewCustomer>) {
  try {
    const [customer] = await db
      .update(customers)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(customers.id, id))
      .returning();

    if (!customer) {
      return { success: false, error: '고객을 찾을 수 없습니다.' };
    }

    revalidatePath('/');
    return { success: true, data: customer };
  } catch (error) {
    console.error('updateCustomer error:', error);
    return { success: false, error: '고객 수정에 실패했습니다.' };
  }
}

export async function findOrCreateCustomer(phone: string, name: string) {
  try {
    // 전화번호로 고객 찾기
    const [existing] = await db
      .select()
      .from(customers)
      .where(eq(customers.phone, phone))
      .limit(1);

    if (existing) {
      return { success: true, data: existing };
    }

    // 없으면 생성
    const [newCustomer] = await db
      .insert(customers)
      .values({ name, phone })
      .returning();

    return { success: true, data: newCustomer };
  } catch (error) {
    console.error('findOrCreateCustomer error:', error);
    return { success: false, error: '고객 처리에 실패했습니다.' };
  }
}

export async function getCustomerWithBookings(customerId: string) {
  try {
    const [customer] = await db
      .select()
      .from(customers)
      .where(eq(customers.id, customerId))
      .limit(1);

    if (!customer) {
      return { success: false, error: '고객을 찾을 수 없습니다.' };
    }

    const customerBookings = await db
      .select()
      .from(bookings)
      .leftJoin(services, eq(bookings.serviceId, services.id))
      .where(eq(bookings.customerId, customerId))
      .orderBy(desc(bookings.date), desc(bookings.startTime));

    const bookingsWithDetails = customerBookings.map((row) => ({
      booking: row.bookings,
      service: row.services,
    }));

    return {
      success: true,
      data: {
        customer,
        bookings: bookingsWithDetails,
      },
    };
  } catch (error) {
    console.error('getCustomerWithBookings error:', error);
    return { success: false, error: '고객 정보 조회에 실패했습니다.' };
  }
}
