'use server';

import { db } from '@/lib/db';
import { bookings, services } from '@/lib/db/schema';
import { eq, and, gte, lte, sql, desc } from 'drizzle-orm';
import { unstable_cache } from 'next/cache';

type DashboardStats = {
  todayBookings: number;
  weekBookings: number;
  monthBookings: number;
  totalRevenue: number;
};

type ServiceStats = {
  serviceId: string;
  serviceName: string;
  count: number;
};

type BookingTrend = {
  date: string;
  count: number;
};

type BookingWithService = {
  booking: typeof bookings.$inferSelect;
  service: typeof services.$inferSelect | null;
};

// Get dashboard statistics
export const getDashboardStats = unstable_cache(
  async (): Promise<DashboardStats> => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = today.toISOString().split('T')[0];

    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekAgoStr = weekAgo.toISOString().split('T')[0];

    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const monthStartStr = monthStart.toISOString().split('T')[0];

    // Today's bookings
    const todayBookingsResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(bookings)
      .where(eq(bookings.date, todayStr));

    // This week's bookings
    const weekBookingsResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(bookings)
      .where(gte(bookings.date, weekAgoStr));

    // This month's bookings
    const monthBookingsResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(bookings)
      .where(gte(bookings.date, monthStartStr));

    // Total revenue (completed bookings only)
    const revenueResult = await db
      .select({ total: sql<number>`sum(${bookings.totalPrice})` })
      .from(bookings)
      .where(eq(bookings.status, 'completed'));

    return {
      todayBookings: Number(todayBookingsResult[0]?.count || 0),
      weekBookings: Number(weekBookingsResult[0]?.count || 0),
      monthBookings: Number(monthBookingsResult[0]?.count || 0),
      totalRevenue: Number(revenueResult[0]?.total || 0),
    };
  },
  ['dashboard-stats'],
  { revalidate: 60 } // Cache for 1 minute
);

// Get service booking statistics
export const getServiceBookingStats = unstable_cache(
  async (): Promise<ServiceStats[]> => {
    const result = await db
      .select({
        serviceId: bookings.serviceId,
        serviceName: services.name,
        count: sql<number>`count(*)`,
      })
      .from(bookings)
      .leftJoin(services, eq(bookings.serviceId, services.id))
      .groupBy(bookings.serviceId, services.name)
      .orderBy(desc(sql`count(*)`));

    return result.map((row) => ({
      serviceId: row.serviceId,
      serviceName: row.serviceName || 'Unknown',
      count: Number(row.count),
    }));
  },
  ['service-stats'],
  { revalidate: 300 } // Cache for 5 minutes
);

// Get booking trend (last 7 days)
export const getBookingTrend = unstable_cache(
  async (): Promise<BookingTrend[]> => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    const startDateStr = sevenDaysAgo.toISOString().split('T')[0];

    const result = await db
      .select({
        date: bookings.date,
        count: sql<number>`count(*)`,
      })
      .from(bookings)
      .where(gte(bookings.date, startDateStr))
      .groupBy(bookings.date)
      .orderBy(bookings.date);

    // Fill in missing dates with 0 count
    const trendMap = new Map(result.map((r) => [r.date, Number(r.count)]));
    const trends: BookingTrend[] = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      trends.push({
        date: dateStr,
        count: trendMap.get(dateStr) || 0,
      });
    }

    return trends;
  },
  ['booking-trend'],
  { revalidate: 300 } // Cache for 5 minutes
);

// Get today's bookings
export const getTodayBookings = unstable_cache(
  async (): Promise<BookingWithService[]> => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = today.toISOString().split('T')[0];

    const result = await db
      .select()
      .from(bookings)
      .leftJoin(services, eq(bookings.serviceId, services.id))
      .where(eq(bookings.date, todayStr))
      .orderBy(bookings.startTime);

    return result.map((row) => ({
      booking: row.bookings,
      service: row.services,
    }));
  },
  ['today-bookings'],
  { revalidate: 60 } // Cache for 1 minute
);

// Get revenue statistics
export const getRevenueStats = unstable_cache(
  async (): Promise<{
    todayRevenue: number;
    weekRevenue: number;
    monthRevenue: number;
  }> => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = today.toISOString().split('T')[0];

    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekAgoStr = weekAgo.toISOString().split('T')[0];

    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const monthStartStr = monthStart.toISOString().split('T')[0];

    // Today's revenue
    const todayRevenueResult = await db
      .select({ total: sql<number>`sum(${bookings.totalPrice})` })
      .from(bookings)
      .where(
        and(eq(bookings.date, todayStr), eq(bookings.status, 'completed'))
      );

    // This week's revenue
    const weekRevenueResult = await db
      .select({ total: sql<number>`sum(${bookings.totalPrice})` })
      .from(bookings)
      .where(
        and(gte(bookings.date, weekAgoStr), eq(bookings.status, 'completed'))
      );

    // This month's revenue
    const monthRevenueResult = await db
      .select({ total: sql<number>`sum(${bookings.totalPrice})` })
      .from(bookings)
      .where(
        and(gte(bookings.date, monthStartStr), eq(bookings.status, 'completed'))
      );

    return {
      todayRevenue: Number(todayRevenueResult[0]?.total || 0),
      weekRevenue: Number(weekRevenueResult[0]?.total || 0),
      monthRevenue: Number(monthRevenueResult[0]?.total || 0),
    };
  },
  ['revenue-stats'],
  { revalidate: 60 } // Cache for 1 minute
);
