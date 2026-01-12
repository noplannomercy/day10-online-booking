'use server';

import { db } from '@/lib/db';
import { customers, type NewCustomer } from '@/lib/db/schema';
import { eq, or, like } from 'drizzle-orm';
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
