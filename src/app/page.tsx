import { getServices } from '@/actions/service';
import { getBusinessHours } from '@/actions/business-hours';
import { getBookings } from '@/actions/booking';
import { ServiceList } from '@/components/service/service-list';
import { BusinessHoursForm } from '@/components/service/business-hours-form';
import { BookingList } from '@/components/booking/booking-list';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default async function Home() {
  const servicesResult = await getServices();
  const hoursResult = await getBusinessHours();
  const bookingsResult = await getBookings();

  const services = servicesResult.data || [];
  const businessHours = hoursResult.data || [];
  const bookings = bookingsResult.data || [];

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold">Online Booking System</h1>
          <p className="text-muted-foreground">서비스 예약 관리 시스템</p>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <Tabs defaultValue="services" className="space-y-6">
          <TabsList>
            <TabsTrigger value="services">서비스 관리</TabsTrigger>
            <TabsTrigger value="hours">영업시간</TabsTrigger>
            <TabsTrigger value="bookings">예약 관리</TabsTrigger>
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

          <TabsContent value="customers">
            <div className="text-center py-12 text-muted-foreground">
              고객 관리 기능은 Phase 4에서 구현됩니다.
            </div>
          </TabsContent>

          <TabsContent value="dashboard">
            <div className="text-center py-12 text-muted-foreground">
              대시보드 기능은 Phase 6에서 구현됩니다.
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
