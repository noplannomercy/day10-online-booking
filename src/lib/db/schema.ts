import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  date,
  index,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// ============================================
// Services (서비스)
// ============================================
export const services = pgTable(
  'services',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 100 }).notNull(),
    description: text('description'),
    duration: integer('duration').notNull(), // 분 단위
    price: integer('price').notNull(), // 원 단위
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('services_is_active_idx').on(table.isActive),
  ]
);

// ============================================
// Business Hours (영업시간)
// ============================================
export const businessHours = pgTable('business_hours', {
  id: uuid('id').primaryKey().defaultRandom(),
  dayOfWeek: integer('day_of_week').notNull().unique(), // 0=일, 1=월, ..., 6=토 (UNIQUE)
  isOpen: boolean('is_open').default(true).notNull(),
  openTime: varchar('open_time', { length: 5 }).notNull(), // "09:00"
  closeTime: varchar('close_time', { length: 5 }).notNull(), // "18:00"
  breakStart: varchar('break_start', { length: 5 }), // "12:00"
  breakEnd: varchar('break_end', { length: 5 }), // "13:00"
});

// ============================================
// Customers (고객)
// ============================================
export const customers = pgTable(
  'customers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 100 }).notNull(),
    phone: varchar('phone', { length: 20 }).notNull(),
    email: varchar('email', { length: 255 }),
    memo: text('memo'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('customers_phone_idx').on(table.phone),
  ]
);

// ============================================
// Bookings (예약)
// ============================================
export const bookings = pgTable(
  'bookings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    serviceId: uuid('service_id')
      .notNull()
      .references(() => services.id, { onDelete: 'restrict' }), // FK RESTRICT
    customerId: uuid('customer_id')
      .notNull()
      .references(() => customers.id, { onDelete: 'restrict' }), // FK RESTRICT
    date: date('date').notNull(),
    startTime: varchar('start_time', { length: 5 }).notNull(), // "10:00"
    endTime: varchar('end_time', { length: 5 }).notNull(), // "11:00"
    status: varchar('status', { length: 20 }).default('pending').notNull(),
    memo: text('memo'),
    totalPrice: integer('total_price').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('bookings_date_idx').on(table.date),
    index('bookings_status_idx').on(table.status),
    index('bookings_service_id_idx').on(table.serviceId),
    index('bookings_customer_id_idx').on(table.customerId),
    index('bookings_date_status_idx').on(table.date, table.status), // 복합 인덱스
    index('bookings_date_time_idx').on(table.date, table.startTime, table.endTime), // 중복 체크용
  ]
);

// ============================================
// Relations
// ============================================
export const servicesRelations = relations(services, ({ many }) => ({
  bookings: many(bookings),
}));

export const customersRelations = relations(customers, ({ many }) => ({
  bookings: many(bookings),
}));

export const bookingsRelations = relations(bookings, ({ one }) => ({
  service: one(services, {
    fields: [bookings.serviceId],
    references: [services.id],
  }),
  customer: one(customers, {
    fields: [bookings.customerId],
    references: [customers.id],
  }),
}));

// ============================================
// Types
// ============================================
export type Service = typeof services.$inferSelect;
export type NewService = typeof services.$inferInsert;

export type BusinessHour = typeof businessHours.$inferSelect;
export type NewBusinessHour = typeof businessHours.$inferInsert;

export type Customer = typeof customers.$inferSelect;
export type NewCustomer = typeof customers.$inferInsert;

export type Booking = typeof bookings.$inferSelect;
export type NewBooking = typeof bookings.$inferInsert;

export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';
