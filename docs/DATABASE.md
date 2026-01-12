# Online Booking System - Database Design

## Schema Design

### ERD (Entity Relationship Diagram)

```mermaid
erDiagram
    services ||--o{ bookings : "1:N"
    customers ||--o{ bookings : "1:N"

    services {
        uuid id PK
        varchar(100) name
        text description
        integer duration
        integer price
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    business_hours {
        uuid id PK
        integer day_of_week UK
        boolean is_open
        varchar(5) open_time
        varchar(5) close_time
        varchar(5) break_start
        varchar(5) break_end
    }

    customers {
        uuid id PK
        varchar(100) name
        varchar(20) phone
        varchar(255) email
        text memo
        timestamp created_at
        timestamp updated_at
    }

    bookings {
        uuid id PK
        uuid service_id FK
        uuid customer_id FK
        date date
        varchar(5) start_time
        varchar(5) end_time
        varchar(20) status
        text memo
        integer total_price
        timestamp created_at
        timestamp updated_at
    }
```

---

## Tables

### services (서비스)

| Column | Type | Constraint | Description |
|--------|------|------------|-------------|
| id | uuid | PK, default random | 고유 식별자 |
| name | varchar(100) | NOT NULL | 서비스명 |
| description | text | nullable | 서비스 설명 |
| duration | integer | NOT NULL | 소요시간 (분) |
| price | integer | NOT NULL | 가격 (원) |
| is_active | boolean | default true | 활성화 여부 (soft delete용) |
| created_at | timestamp | default now() | 생성일시 |
| updated_at | timestamp | default now() | 수정일시 |

```typescript
export const services = pgTable('services', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 100 }).notNull(),
  description: text('description'),
  duration: integer('duration').notNull(),
  price: integer('price').notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
```

---

### business_hours (영업시간)

| Column | Type | Constraint | Description |
|--------|------|------------|-------------|
| id | uuid | PK, default random | 고유 식별자 |
| day_of_week | integer | NOT NULL, **UNIQUE** | 요일 (0=일, 1=월, ..., 6=토) |
| is_open | boolean | default true | 영업 여부 |
| open_time | varchar(5) | NOT NULL | 영업 시작 ("09:00") |
| close_time | varchar(5) | NOT NULL | 영업 종료 ("18:00") |
| break_start | varchar(5) | nullable | 휴식 시작 ("12:00") |
| break_end | varchar(5) | nullable | 휴식 종료 ("13:00") |

```typescript
export const businessHours = pgTable('business_hours', {
  id: uuid('id').primaryKey().defaultRandom(),
  dayOfWeek: integer('day_of_week').notNull().unique(), // UNIQUE 제약조건
  isOpen: boolean('is_open').default(true).notNull(),
  openTime: varchar('open_time', { length: 5 }).notNull(),
  closeTime: varchar('close_time', { length: 5 }).notNull(),
  breakStart: varchar('break_start', { length: 5 }),
  breakEnd: varchar('break_end', { length: 5 }),
});
```

> **CRITICAL**: `dayOfWeek`에 UNIQUE 제약조건 필수. 같은 요일에 중복 레코드 방지.

---

### customers (고객)

| Column | Type | Constraint | Description |
|--------|------|------------|-------------|
| id | uuid | PK, default random | 고유 식별자 |
| name | varchar(100) | NOT NULL | 고객명 |
| phone | varchar(20) | NOT NULL | 연락처 |
| email | varchar(255) | nullable | 이메일 |
| memo | text | nullable | 메모 |
| created_at | timestamp | default now() | 생성일시 |
| updated_at | timestamp | default now() | 수정일시 |

```typescript
export const customers = pgTable('customers', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 100 }).notNull(),
  phone: varchar('phone', { length: 20 }).notNull(),
  email: varchar('email', { length: 255 }),
  memo: text('memo'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
```

---

### bookings (예약)

| Column | Type | Constraint | Description |
|--------|------|------------|-------------|
| id | uuid | PK, default random | 고유 식별자 |
| service_id | uuid | FK → services.id, **ON DELETE RESTRICT** | 서비스 참조 |
| customer_id | uuid | FK → customers.id, **ON DELETE RESTRICT** | 고객 참조 |
| date | date | NOT NULL | 예약 날짜 |
| start_time | varchar(5) | NOT NULL | 시작 시간 ("10:00") |
| end_time | varchar(5) | NOT NULL | 종료 시간 ("11:00") |
| status | varchar(20) | default 'pending' | 예약 상태 |
| memo | text | nullable | 예약 메모 |
| total_price | integer | NOT NULL | 총 금액 |
| created_at | timestamp | default now() | 생성일시 |
| updated_at | timestamp | default now() | 수정일시 |

```typescript
export const bookings = pgTable('bookings', {
  id: uuid('id').primaryKey().defaultRandom(),
  serviceId: uuid('service_id')
    .notNull()
    .references(() => services.id, { onDelete: 'restrict' }), // 명시적 RESTRICT
  customerId: uuid('customer_id')
    .notNull()
    .references(() => customers.id, { onDelete: 'restrict' }), // 명시적 RESTRICT
  date: date('date').notNull(),
  startTime: varchar('start_time', { length: 5 }).notNull(),
  endTime: varchar('end_time', { length: 5 }).notNull(),
  status: varchar('status', { length: 20 }).default('pending').notNull(),
  memo: text('memo'),
  totalPrice: integer('total_price').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
```

**Status Values**: `pending` | `confirmed` | `completed` | `cancelled`

> **CRITICAL**: FK에 `onDelete: 'restrict'` 명시. 예약이 있는 서비스/고객 삭제 방지.

---

## Indexes

### 단일 컬럼 인덱스

```typescript
// bookings 테이블
export const bookingsDateIdx = index('bookings_date_idx').on(bookings.date);
export const bookingsStatusIdx = index('bookings_status_idx').on(bookings.status);
export const bookingsServiceIdx = index('bookings_service_id_idx').on(bookings.serviceId);
export const bookingsCustomerIdx = index('bookings_customer_id_idx').on(bookings.customerId);

// services 테이블
export const servicesActiveIdx = index('services_is_active_idx').on(services.isActive);

// customers 테이블
export const customersPhoneIdx = index('customers_phone_idx').on(customers.phone);
```

### 복합 인덱스 (성능 최적화)

```typescript
// 캘린더 조회 + 상태 필터 최적화
export const bookingsDateStatusIdx = index('bookings_date_status_idx')
  .on(bookings.date, bookings.status);

// 중복 예약 체크 최적화
export const bookingsDateTimeIdx = index('bookings_date_time_idx')
  .on(bookings.date, bookings.startTime, bookings.endTime);
```

| Table | Index | Columns | Purpose |
|-------|-------|---------|---------|
| bookings | bookings_date_idx | date | 캘린더 조회 |
| bookings | bookings_status_idx | status | 상태별 필터 |
| bookings | bookings_service_id_idx | service_id | 서비스별 조회 |
| bookings | bookings_customer_id_idx | customer_id | 고객 히스토리 |
| bookings | **bookings_date_status_idx** | date, status | 캘린더 + 상태 필터 |
| bookings | **bookings_date_time_idx** | date, start_time, end_time | 중복 체크 |
| services | services_is_active_idx | is_active | 활성 서비스 조회 |
| customers | customers_phone_idx | phone | 전화번호 검색 |

---

## Foreign Keys

```mermaid
flowchart LR
    B[bookings.service_id] -->|RESTRICT| S[services.id]
    B2[bookings.customer_id] -->|RESTRICT| C[customers.id]
```

| FK Column | References | On Delete | 설명 |
|-----------|------------|-----------|------|
| bookings.service_id | services.id | **RESTRICT** | 예약 있으면 서비스 삭제 불가 |
| bookings.customer_id | customers.id | **RESTRICT** | 예약 있으면 고객 삭제 불가 |

> **서비스 삭제 대안**: `isActive = false`로 soft delete 처리

---

## Constraints Summary

| Table | Constraint | Type | 목적 |
|-------|------------|------|------|
| business_hours | day_of_week | UNIQUE | 요일 중복 방지 |
| bookings | service_id | FK RESTRICT | 서비스 삭제 방지 |
| bookings | customer_id | FK RESTRICT | 고객 삭제 방지 |

---

## Query Patterns

### 1. 날짜 범위로 예약 조회 (캘린더)

```typescript
const result = await db
  .select()
  .from(bookings)
  .where(
    and(
      gte(bookings.date, startDate),
      lte(bookings.date, endDate),
      ne(bookings.status, 'cancelled')
    )
  );
```

### 2. 예약 + 서비스 + 고객 JOIN

```typescript
const bookingsWithDetails = await db
  .select({
    booking: bookings,
    service: services,
    customer: customers,
  })
  .from(bookings)
  .leftJoin(services, eq(bookings.serviceId, services.id))
  .leftJoin(customers, eq(bookings.customerId, customers.id));
```

### 3. 중복 예약 체크 (자기 자신 제외)

```typescript
const overlapping = await db
  .select()
  .from(bookings)
  .where(
    and(
      eq(bookings.date, targetDate),
      ne(bookings.status, 'cancelled'),
      ne(bookings.id, excludeBookingId), // 자기 자신 제외 (수정 시)
      or(
        // 시작 시간이 기존 예약 중간에 있는 경우
        and(lte(bookings.startTime, startTime), gt(bookings.endTime, startTime)),
        // 종료 시간이 기존 예약 중간에 있는 경우
        and(lt(bookings.startTime, endTime), gte(bookings.endTime, endTime)),
        // 기존 예약을 완전히 포함하는 경우
        and(gte(bookings.startTime, startTime), lt(bookings.endTime, endTime))
      )
    )
  );
```

### 4. 고객별 예약 히스토리

```typescript
const customerBookings = await db
  .select()
  .from(bookings)
  .where(eq(bookings.customerId, customerId))
  .orderBy(desc(bookings.date), desc(bookings.startTime));
```

### 5. 통계 집계 (캐싱 권장)

```typescript
// 예약 수
const count = await db
  .select({ count: sql<number>`count(*)::int` })
  .from(bookings)
  .where(eq(bookings.status, 'completed'));

// 매출 합계
const revenue = await db
  .select({ total: sql<number>`coalesce(sum(total_price), 0)::int` })
  .from(bookings)
  .where(eq(bookings.status, 'completed'));
```

---

## Time Slot Validation

### Validation Flow

```mermaid
flowchart TD
    A[예약 요청] --> A1{과거 날짜?}
    A1 -->|Yes| X0[Error: 과거 날짜]
    A1 -->|No| B{영업일 체크}
    B -->|휴무일| X1[Error: 휴무일]
    B -->|영업일| C{영업시간 체크}
    C -->|시간 외| X2[Error: 영업시간 외]
    C -->|시간 내| D{휴식시간 체크}
    D -->|휴식중| X3[Error: 휴식시간]
    D -->|OK| E{중복 체크}
    E -->|중복| X4[Error: 이미 예약됨]
    E -->|OK| F[예약 생성]
```

### Validation Logic (Transaction 내부)

```typescript
async function validateTimeSlot(
  tx: Transaction,  // Transaction 컨텍스트
  date: Date,
  startTime: string,
  serviceDuration: number,
  excludeBookingId?: string  // 수정 시 자기 자신 제외
): Promise<void> {
  // 0. 과거 날짜 체크 (NEW)
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (date < today) {
    throw new Error('과거 날짜는 예약할 수 없습니다');
  }

  // 1. 종료시간 계산
  const endTime = addMinutes(startTime, serviceDuration);

  // 2. 영업시간 조회
  const dayOfWeek = date.getDay();
  const hours = await tx
    .select()
    .from(businessHours)
    .where(eq(businessHours.dayOfWeek, dayOfWeek))
    .limit(1);

  if (!hours[0]?.isOpen) {
    throw new Error('휴무일입니다');
  }

  // 3. 영업시간 범위 체크
  if (startTime < hours[0].openTime || endTime > hours[0].closeTime) {
    throw new Error('영업시간이 아닙니다');
  }

  // 4. 휴식시간 체크
  if (hours[0].breakStart && hours[0].breakEnd) {
    if (startTime < hours[0].breakEnd && endTime > hours[0].breakStart) {
      throw new Error('휴식시간과 겹칩니다');
    }
  }

  // 5. 중복 예약 체크 (자기 자신 제외)
  const conditions = [
    eq(bookings.date, date),
    ne(bookings.status, 'cancelled'),
    or(
      and(lte(bookings.startTime, startTime), gt(bookings.endTime, startTime)),
      and(lt(bookings.startTime, endTime), gte(bookings.endTime, endTime)),
      and(gte(bookings.startTime, startTime), lt(bookings.endTime, endTime))
    )
  ];

  // 수정 시 자기 자신 제외
  if (excludeBookingId) {
    conditions.push(ne(bookings.id, excludeBookingId));
  }

  const overlapping = await tx
    .select()
    .from(bookings)
    .where(and(...conditions));

  if (overlapping.length > 0) {
    throw new Error('이미 예약된 시간입니다');
  }
}
```

---

## Transaction Pattern

### createBooking (Race Condition 방지)

```typescript
async function createBooking(data: BookingInput) {
  return await db.transaction(async (tx) => {
    // 1. 시간 검증 (lock 효과)
    await validateTimeSlot(tx, data.date, data.startTime, data.duration);

    // 2. 고객 생성 또는 조회
    let customer = await tx
      .select()
      .from(customers)
      .where(eq(customers.phone, data.phone))
      .limit(1);

    if (!customer[0]) {
      const [newCustomer] = await tx
        .insert(customers)
        .values({ name: data.name, phone: data.phone })
        .returning();
      customer = [newCustomer];
    }

    // 3. 예약 생성
    const [booking] = await tx
      .insert(bookings)
      .values({
        serviceId: data.serviceId,
        customerId: customer[0].id,
        date: data.date,
        startTime: data.startTime,
        endTime: data.endTime,
        totalPrice: data.totalPrice,
      })
      .returning();

    return booking;
  });
}
```

---

## Seed Data

```typescript
// 샘플 서비스
const sampleServices = [
  { name: '헤어컷', duration: 30, price: 20000, isActive: true },
  { name: '염색', duration: 90, price: 80000, isActive: true },
  { name: '펌', duration: 120, price: 100000, isActive: true },
];

// 기본 영업시간 (upsert 사용 - UNIQUE 제약조건 활용)
const defaultBusinessHours = [
  { dayOfWeek: 0, isOpen: false, openTime: '09:00', closeTime: '18:00' }, // 일요일 휴무
  { dayOfWeek: 1, isOpen: true, openTime: '09:00', closeTime: '18:00', breakStart: '12:00', breakEnd: '13:00' },
  { dayOfWeek: 2, isOpen: true, openTime: '09:00', closeTime: '18:00', breakStart: '12:00', breakEnd: '13:00' },
  { dayOfWeek: 3, isOpen: true, openTime: '09:00', closeTime: '18:00', breakStart: '12:00', breakEnd: '13:00' },
  { dayOfWeek: 4, isOpen: true, openTime: '09:00', closeTime: '18:00', breakStart: '12:00', breakEnd: '13:00' },
  { dayOfWeek: 5, isOpen: true, openTime: '09:00', closeTime: '18:00', breakStart: '12:00', breakEnd: '13:00' },
  { dayOfWeek: 6, isOpen: true, openTime: '10:00', closeTime: '15:00' }, // 토요일 단축
];

// Seed 실행 (upsert)
async function seed() {
  for (const hours of defaultBusinessHours) {
    await db
      .insert(businessHours)
      .values(hours)
      .onConflictDoUpdate({
        target: businessHours.dayOfWeek,
        set: hours,
      });
  }
}
```
