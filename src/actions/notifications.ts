'use server';

import { db } from '@/lib/db';
import { bookings, services, customers } from '@/lib/db/schema';
import { eq, and, gte } from 'drizzle-orm';
import { unstable_cache } from 'next/cache';

type BookingNotification = {
  booking: typeof bookings.$inferSelect;
  service: typeof services.$inferSelect | null;
  customer: typeof customers.$inferSelect | null;
  priority: 'urgent' | 'warning' | 'new' | 'normal';
};

// Get today's bookings with priority
export const getNotifications = unstable_cache(
  async (): Promise<BookingNotification[]> => {
    const now = new Date();
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);
    const todayStr = today.toISOString().split('T')[0];

    const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    // Get today's bookings
    const result = await db
      .select()
      .from(bookings)
      .leftJoin(services, eq(bookings.serviceId, services.id))
      .leftJoin(customers, eq(bookings.customerId, customers.id))
      .where(
        and(
          eq(bookings.date, todayStr),
          eq(bookings.status, 'confirmed') // Only confirmed bookings
        )
      )
      .orderBy(bookings.startTime);

    // Calculate priority for each booking
    const notifications: BookingNotification[] = result.map((row) => {
      const booking = row.bookings;
      const startTime = booking.startTime;

      // Calculate time difference in minutes
      const [startHour, startMin] = startTime.split(':').map(Number);
      const startMinutes = startHour * 60 + startMin;
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      const diffMinutes = startMinutes - currentMinutes;

      // Determine priority
      let priority: 'urgent' | 'warning' | 'new' | 'normal' = 'normal';
      if (diffMinutes <= 10 && diffMinutes > 0) {
        priority = 'urgent'; // 10분 이내
      } else if (diffMinutes <= 60 && diffMinutes > 0) {
        priority = 'warning'; // 1시간 이내
      } else {
        // Check if it's a new booking (created in last 24 hours)
        const createdAt = new Date(booking.createdAt);
        const hoursSinceCreated =
          (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60);
        if (hoursSinceCreated <= 24) {
          priority = 'new';
        }
      }

      return {
        booking: booking,
        service: row.services,
        customer: row.customers,
        priority,
      };
    });

    // Sort by priority
    const priorityOrder = { urgent: 0, warning: 1, new: 2, normal: 3 };
    notifications.sort(
      (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]
    );

    return notifications;
  },
  ['notifications'],
  { revalidate: 60 } // Cache for 1 minute
);

// Get upcoming bookings (within 1 hour)
export const getUpcomingBookings = unstable_cache(
  async (): Promise<BookingNotification[]> => {
    const now = new Date();
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);
    const todayStr = today.toISOString().split('T')[0];

    const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    // Get today's confirmed bookings
    const result = await db
      .select()
      .from(bookings)
      .leftJoin(services, eq(bookings.serviceId, services.id))
      .leftJoin(customers, eq(bookings.customerId, customers.id))
      .where(
        and(
          eq(bookings.date, todayStr),
          eq(bookings.status, 'confirmed'),
          gte(bookings.startTime, currentTime)
        )
      )
      .orderBy(bookings.startTime);

    // Filter bookings within 1 hour
    const upcomingBookings: BookingNotification[] = [];

    for (const row of result) {
      const booking = row.bookings;
      const [startHour, startMin] = booking.startTime.split(':').map(Number);
      const startMinutes = startHour * 60 + startMin;
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      const diffMinutes = startMinutes - currentMinutes;

      if (diffMinutes <= 60 && diffMinutes > 0) {
        const priority = diffMinutes <= 10 ? 'urgent' : 'warning';
        upcomingBookings.push({
          booking: booking,
          service: row.services,
          customer: row.customers,
          priority,
        });
      }
    }

    return upcomingBookings;
  },
  ['upcoming-bookings'],
  { revalidate: 60 } // Cache for 1 minute
);

// Get count of new bookings since last check
export async function getNewBookingsCount(
  lastCheckTime: string
): Promise<number> {
  const lastCheck = new Date(lastCheckTime);

  const result = await db
    .select()
    .from(bookings)
    .where(gte(bookings.createdAt, lastCheck));

  return result.length;
}
