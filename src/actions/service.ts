'use server';

import { db } from '@/lib/db';
import { services, type NewService } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';

export async function createService(data: NewService) {
  try {
    const [service] = await db
      .insert(services)
      .values({
        name: data.name,
        description: data.description,
        duration: data.duration,
        price: data.price,
        isActive: true,
      })
      .returning();

    revalidatePath('/');
    return { success: true, data: service };
  } catch (error) {
    console.error('createService error:', error);
    return { success: false, error: '서비스 생성에 실패했습니다.' };
  }
}

export async function getServices(activeOnly = false) {
  try {
    const allServices = await db.select().from(services);

    const filtered = activeOnly
      ? allServices.filter((s) => s.isActive)
      : allServices;

    return { success: true, data: filtered };
  } catch (error) {
    console.error('getServices error:', error);
    return { success: false, error: '서비스 조회에 실패했습니다.', data: [] };
  }
}

export async function getServiceById(id: string) {
  try {
    const [service] = await db
      .select()
      .from(services)
      .where(eq(services.id, id))
      .limit(1);

    if (!service) {
      return { success: false, error: '서비스를 찾을 수 없습니다.' };
    }

    return { success: true, data: service };
  } catch (error) {
    console.error('getServiceById error:', error);
    return { success: false, error: '서비스 조회에 실패했습니다.' };
  }
}

export async function updateService(
  id: string,
  data: Partial<NewService>
) {
  try {
    const [service] = await db
      .update(services)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(services.id, id))
      .returning();

    if (!service) {
      return { success: false, error: '서비스를 찾을 수 없습니다.' };
    }

    revalidatePath('/');
    return { success: true, data: service };
  } catch (error) {
    console.error('updateService error:', error);
    return { success: false, error: '서비스 수정에 실패했습니다.' };
  }
}

export async function deleteService(id: string) {
  try {
    await db.delete(services).where(eq(services.id, id));

    revalidatePath('/');
    return { success: true };
  } catch (error: any) {
    console.error('deleteService error:', error);

    // FK RESTRICT 에러 처리
    if (error.code === '23503') {
      return {
        success: false,
        error: '예약이 있는 서비스는 삭제할 수 없습니다. 비활성화를 사용하세요.',
      };
    }

    return { success: false, error: '서비스 삭제에 실패했습니다.' };
  }
}

export async function toggleServiceActive(id: string) {
  try {
    const [service] = await db
      .select()
      .from(services)
      .where(eq(services.id, id))
      .limit(1);

    if (!service) {
      return { success: false, error: '서비스를 찾을 수 없습니다.' };
    }

    const [updated] = await db
      .update(services)
      .set({
        isActive: !service.isActive,
        updatedAt: new Date(),
      })
      .where(eq(services.id, id))
      .returning();

    revalidatePath('/');
    return { success: true, data: updated };
  } catch (error) {
    console.error('toggleServiceActive error:', error);
    return { success: false, error: '서비스 상태 변경에 실패했습니다.' };
  }
}
