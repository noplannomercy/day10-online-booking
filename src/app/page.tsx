import { getServices } from '@/actions/service';
import { getBusinessHours } from '@/actions/business-hours';
import { getBookings } from '@/actions/booking';
import { getCustomers } from '@/actions/customer';
import {
  getDashboardStats,
  getServiceBookingStats,
  getBookingTrend,
  getTodayBookings,
} from '@/actions/stats';
import { ServiceList } from '@/components/service/service-list';
import { BusinessHoursForm } from '@/components/service/business-hours-form';
import { BookingList } from '@/components/booking/booking-list';
import { CalendarView } from '@/components/calendar/calendar-view';
import { CustomerList } from '@/components/customer/customer-list';
import { StatsCards } from '@/components/dashboard/stats-cards';
import { ServiceChart } from '@/components/dashboard/service-chart';
import { BookingTrendChart } from '@/components/dashboard/booking-trend-chart';
import { TodayBookings } from '@/components/dashboard/today-bookings';
import { NotificationBadge } from '@/components/notifications/notification-badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default async function Home() {
  const servicesResult = await getServices();
  const hoursResult = await getBusinessHours();
  const bookingsResult = await getBookings();
  const customersResult = await getCustomers();

  const services = servicesResult.data || [];
  const businessHours = hoursResult.data || [];
  const bookings = bookingsResult.data || [];
  const customers = customersResult.data || [];

  // Dashboard stats
  const dashboardStats = await getDashboardStats();
  const serviceStats = await getServiceBookingStats();
  const bookingTrend = await getBookingTrend();
  const todayBookings = await getTodayBookings();

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Online Booking System</h1>
              <p className="text-muted-foreground">서비스 예약 관리 시스템</p>
            </div>
            <NotificationBadge />
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <Tabs defaultValue="services" className="space-y-6">
          <TabsList>
            <TabsTrigger value="services">서비스 관리</TabsTrigger>
            <TabsTrigger value="hours">영업시간</TabsTrigger>
            <TabsTrigger value="bookings">예약 관리</TabsTrigger>
            <TabsTrigger value="calendar">캘린더</TabsTrigger>
            <TabsTrigger value="customers">고객 관리</TabsTrigger>
            <TabsTrigger value="dashboard">대시보드</TabsTrigger>
          </TabsList>

          <TabsContent value="services">
            <ServiceList services={services} />
          </TabsContent>

          <TabsContent value="hours">
            <BusinessHoursForm businessHours={businessHours} />
          </TabsContent>

          <TabsContent value="bookings">
            <BookingList bookings={bookings} services={services} />
          </TabsContent>

          <TabsContent value="calendar">
            <CalendarView bookings={bookings} />
          </TabsContent>

          <TabsContent value="customers">
            <CustomerList customers={customers} />
          </TabsContent>

          <TabsContent value="dashboard">
            <div className="space-y-6">
              <StatsCards
                todayBookings={dashboardStats.todayBookings}
                weekBookings={dashboardStats.weekBookings}
                monthBookings={dashboardStats.monthBookings}
                totalRevenue={dashboardStats.totalRevenue}
              />

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ServiceChart data={serviceStats} />
                <BookingTrendChart data={bookingTrend} />
              </div>

              <TodayBookings bookings={todayBookings} />
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
