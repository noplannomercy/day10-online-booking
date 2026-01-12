import { db } from './index';
import { services, businessHours } from './schema';

// 샘플 서비스
const sampleServices = [
  { name: '헤어컷', description: '기본 커트 서비스', duration: 30, price: 20000 },
  { name: '염색', description: '전체 염색 서비스', duration: 90, price: 80000 },
  { name: '펌', description: '디지털 펌 서비스', duration: 120, price: 100000 },
];

// 기본 영업시간 (upsert 사용)
const defaultBusinessHours = [
  { dayOfWeek: 0, isOpen: false, openTime: '09:00', closeTime: '18:00', breakStart: null, breakEnd: null }, // 일요일 휴무
  { dayOfWeek: 1, isOpen: true, openTime: '09:00', closeTime: '18:00', breakStart: '12:00', breakEnd: '13:00' },
  { dayOfWeek: 2, isOpen: true, openTime: '09:00', closeTime: '18:00', breakStart: '12:00', breakEnd: '13:00' },
  { dayOfWeek: 3, isOpen: true, openTime: '09:00', closeTime: '18:00', breakStart: '12:00', breakEnd: '13:00' },
  { dayOfWeek: 4, isOpen: true, openTime: '09:00', closeTime: '18:00', breakStart: '12:00', breakEnd: '13:00' },
  { dayOfWeek: 5, isOpen: true, openTime: '09:00', closeTime: '18:00', breakStart: '12:00', breakEnd: '13:00' },
  { dayOfWeek: 6, isOpen: true, openTime: '10:00', closeTime: '15:00', breakStart: null, breakEnd: null }, // 토요일 단축
];

async function seed() {
  console.log('Seeding database...');

  // 서비스 seed
  console.log('Inserting services...');
  for (const service of sampleServices) {
    await db.insert(services).values(service).onConflictDoNothing();
  }

  // 영업시간 seed (upsert - UNIQUE dayOfWeek 활용)
  console.log('Inserting business hours...');
  for (const hours of defaultBusinessHours) {
    await db
      .insert(businessHours)
      .values(hours)
      .onConflictDoUpdate({
        target: businessHours.dayOfWeek,
        set: {
          isOpen: hours.isOpen,
          openTime: hours.openTime,
          closeTime: hours.closeTime,
          breakStart: hours.breakStart,
          breakEnd: hours.breakEnd,
        },
      });
  }

  console.log('Seeding completed!');
}

seed()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Seeding failed:', error);
    process.exit(1);
  });
