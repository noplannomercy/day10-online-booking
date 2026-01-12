# Online Booking System - Architecture

## System Overview

Next.js 14 App Router 기반의 서비스 예약 관리 시스템. Server Components와 Client Components를 적절히 분리하여 성능 최적화하고, Drizzle ORM으로 PostgreSQL 데이터베이스와 통신한다.

### Architecture Diagram

```mermaid
flowchart TB
    subgraph Client["Client (Browser)"]
        UI[React Components]
        State[Client State]
    end

    subgraph Server["Next.js Server"]
        RSC[Server Components]
        SA[Server Actions]
        Cache[unstable_cache]
    end

    subgraph Database["Data Layer"]
        Drizzle[Drizzle ORM]
        TX[Transaction]
        PG[(PostgreSQL)]
    end

    UI --> RSC
    UI --> SA
    RSC --> Cache
    Cache --> Drizzle
    SA --> TX
    TX --> Drizzle
    Drizzle --> PG
    State --> UI
```

### Server/Client Component Split

| Component Type | 용도 | 예시 |
|---------------|------|------|
| Server Component | 데이터 페칭, 초기 렌더링 | page.tsx, Layout |
| Client Component | 인터랙션, 상태 관리 | BookingForm, Calendar |

---

## Folder Structure

```
src/
├── app/                    # Next.js App Router
│   ├── layout.tsx          # Root layout (Server)
│   ├── page.tsx            # Main page with tabs (Server)
│   └── globals.css         # Global styles
│
├── actions/                # Server Actions
│   ├── booking.ts          # 예약 CRUD actions (Transaction)
│   ├── service.ts          # 서비스 CRUD actions
│   ├── customer.ts         # 고객 CRUD actions
│   ├── business-hours.ts   # 영업시간 actions
│   └── stats.ts            # 통계 쿼리 (캐싱)
│
├── components/             # React Components
│   ├── ui/                 # shadcn/ui primitives
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── dialog.tsx
│   │   ├── input.tsx
│   │   ├── label.tsx
│   │   ├── select.tsx
│   │   ├── table.tsx
│   │   ├── tabs.tsx
│   │   ├── badge.tsx
│   │   ├── popover.tsx
│   │   ├── calendar.tsx
│   │   └── toast.tsx
│   │
│   ├── dashboard/          # 대시보드 탭 컴포넌트
│   │   ├── stats-cards.tsx
│   │   ├── service-chart.tsx
│   │   ├── booking-trend-chart.tsx
│   │   └── today-bookings.tsx
│   │
│   ├── calendar/           # 캘린더 탭 컴포넌트
│   │   ├── calendar-view.tsx
│   │   ├── day-booking-list.tsx
│   │   └── booking-modal.tsx
│   │
│   ├── booking/            # 예약 관련 컴포넌트
│   │   ├── booking-form.tsx
│   │   ├── booking-table.tsx
│   │   ├── booking-status-badge.tsx
│   │   ├── booking-detail-modal.tsx
│   │   └── filter-bar.tsx
│   │
│   ├── customer/           # 고객 관련 컴포넌트
│   │   ├── customer-list.tsx
│   │   └── customer-detail.tsx
│   │
│   └── service/            # 서비스 관련 컴포넌트
│       ├── service-list.tsx
│       ├── service-form.tsx
│       └── business-hours-form.tsx
│
├── lib/
│   ├── db/                 # Drizzle ORM
│   │   ├── index.ts        # DB connection
│   │   ├── schema.ts       # Table definitions (with constraints)
│   │   └── seed.ts         # Seed data (upsert)
│   │
│   ├── validation/         # 검증 로직
│   │   ├── time-slot.ts    # 시간 슬롯 검증
│   │   └── status-flow.ts  # 상태 변경 검증
│   │
│   └── utils.ts            # Utility functions (cn, etc.)
│
└── types/                  # TypeScript definitions
    └── index.ts            # Shared types
```

---

## Component Hierarchy

```mermaid
graph TD
    A[page.tsx] --> B[Tabs]

    B --> C[DashboardTab]
    C --> C1[StatsCards]
    C --> C2[ServiceChart - Pie]
    C --> C3[BookingTrendChart - Bar]
    C --> C4[TodayBookings]

    B --> D[CalendarTab]
    D --> D1[CalendarView - shadcn Calendar]
    D --> D2[DayBookingList]
    D --> D3[BookingModal]

    B --> E[BookingListTab]
    E --> E1[FilterBar]
    E --> E2[BookingTable]

    B --> F[CustomerTab]
    F --> F1[CustomerList]
    F --> F2[CustomerDetail]

    B --> G[ServiceTab]
    G --> G1[ServiceList]
    G --> G2[ServiceForm]
    G --> G3[BusinessHoursForm]

    A --> H[BookingForm - Dialog]
```

---

## Data Flow

### 예약 생성 Flow (Transaction)

```mermaid
sequenceDiagram
    participant U as User
    participant F as BookingForm
    participant SA as Server Action
    participant TX as Transaction
    participant V as Validator
    participant DB as Drizzle/PostgreSQL

    U->>F: 예약 정보 입력
    F->>SA: createBooking()
    SA->>TX: db.transaction()
    TX->>V: validateTimeSlot()
    V->>V: 과거 날짜 체크
    V->>V: 영업시간 체크
    V->>V: 휴식시간 체크
    V->>V: 중복 예약 체크
    V-->>TX: 검증 결과
    alt 검증 실패
        TX-->>SA: Rollback + Error
        SA-->>F: Error Response
        F-->>U: 에러 메시지 (Toast)
    else 검증 성공
        TX->>DB: 고객 조회/생성
        TX->>DB: INSERT booking
        TX-->>SA: Commit + Success
        SA->>SA: revalidatePath()
        SA-->>F: Success Response
        F-->>U: 예약 완료 (Toast)
    end
```

### 상태 변경 Flow (시간 검증 포함)

```mermaid
stateDiagram-v2
    [*] --> pending: 예약 생성
    pending --> confirmed: 예약 확정
    pending --> cancelled: 예약 취소 (시작 전만)
    confirmed --> completed: 서비스 완료 (종료 후만)
    confirmed --> cancelled: 예약 취소 (시작 전만)
    completed --> [*]
    cancelled --> [*]

    note right of completed: 예약 종료 시간 < 현재 시간
    note right of cancelled: 예약 시작 시간 > 현재 시간
```

---

## Drizzle ORM Architecture

### Schema: 4 Tables with Constraints

```mermaid
erDiagram
    services ||--o{ bookings : "has many"
    customers ||--o{ bookings : "has many"

    services {
        uuid id PK
        varchar name
        text description
        int duration
        int price
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    business_hours {
        uuid id PK
        int day_of_week UK "UNIQUE"
        boolean is_open
        varchar open_time
        varchar close_time
        varchar break_start
        varchar break_end
    }

    customers {
        uuid id PK
        varchar name
        varchar phone
        varchar email
        text memo
        timestamp created_at
        timestamp updated_at
    }

    bookings {
        uuid id PK
        uuid service_id FK "RESTRICT"
        uuid customer_id FK "RESTRICT"
        date date
        varchar start_time
        varchar end_time
        varchar status
        text memo
        int total_price
        timestamp created_at
        timestamp updated_at
    }
```

### Key Constraints

| Table | Constraint | Purpose |
|-------|------------|---------|
| business_hours | dayOfWeek UNIQUE | 요일 중복 방지 |
| bookings | serviceId FK RESTRICT | 서비스 삭제 방지 |
| bookings | customerId FK RESTRICT | 고객 삭제 방지 |

### Relations 정의

```typescript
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
```

### Status Enum Handling

```typescript
export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export const statusColors: Record<BookingStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-blue-100 text-blue-800',
  completed: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
};
```

---

## Tech Stack Details

### Next.js 14 Features

| Feature | 사용처 |
|---------|--------|
| App Router | 파일 기반 라우팅 |
| Server Components | 초기 데이터 로딩 |
| Server Actions | Form 처리, CRUD (Transaction) |
| revalidatePath | 캐시 무효화 |
| unstable_cache | 통계 캐싱 |

### Drizzle ORM

| Feature | 설명 |
|---------|------|
| Type-safe queries | TypeScript 타입 추론 |
| Relations | 테이블 간 관계 정의 |
| Migrations | 스키마 변경 관리 |
| **Transactions** | Race condition 방지 |
| Constraints | UNIQUE, FK RESTRICT |

### PostgreSQL

- UUID 기본키 사용
- 외래키 제약조건 (RESTRICT)
- UNIQUE 제약조건 (dayOfWeek)
- 복합 인덱스
- Docker 컨테이너 실행

### shadcn/ui Components

설치된 컴포넌트:
- `button`, `card`, `dialog`, `input`, `label`
- `select`, `table`, `tabs`, `badge`
- `popover`, `calendar`, `toast`

---

## Key Design Decisions

### 1. Server vs Client Components

```
Server Components (기본):
├── 데이터 페칭이 필요한 페이지
├── 정적 UI 렌더링
└── SEO 최적화

Client Components ("use client"):
├── 사용자 인터랙션 (클릭, 입력)
├── 상태 관리 (useState, useEffect)
├── 브라우저 API 사용
└── 외부 라이브러리 (Recharts, Calendar)
```

### 2. Transaction Strategy (CRITICAL)

```typescript
// createBooking - Transaction 필수 (Race Condition 방지)
async function createBooking(data: BookingInput) {
  return await db.transaction(async (tx) => {
    // 1. 시간 검증 (Transaction 내에서 실행)
    await validateTimeSlot(tx, data.date, data.startTime, data.duration);

    // 2. 고객 생성 또는 조회
    let customer = await tx.select()...
    if (!customer[0]) {
      customer = await tx.insert(customers)...
    }

    // 3. 예약 생성
    const booking = await tx.insert(bookings)...

    return booking;
  });
}
```

### 3. Time Slot Validation Strategy

```typescript
// 검증 순서 (Transaction 내부)
async function validateTimeSlot(
  tx: Transaction,
  date: Date,
  startTime: string,
  duration: number,
  excludeBookingId?: string  // 수정 시 자기 자신 제외
) {
  // 0. 과거 날짜 체크 (NEW)
  if (date < today) throw new Error('과거 날짜는 예약할 수 없습니다');

  // 1. 영업시간 체크
  const dayOfWeek = date.getDay();
  const businessHour = await tx.select()...
  if (!businessHour.isOpen) throw new Error('휴무일');
  if (startTime < businessHour.openTime) throw new Error('영업 시작 전');
  if (endTime > businessHour.closeTime) throw new Error('영업 종료 후');

  // 2. 휴식시간 체크
  if (businessHour.breakStart && businessHour.breakEnd) {
    if (startTime < businessHour.breakEnd && endTime > businessHour.breakStart) {
      throw new Error('휴식 시간');
    }
  }

  // 3. 중복 예약 체크 (자기 자신 제외)
  const conditions = [eq(bookings.date, date), ne(bookings.status, 'cancelled'), ...];
  if (excludeBookingId) {
    conditions.push(ne(bookings.id, excludeBookingId));
  }
  const existing = await tx.select()...
  if (existing.length > 0) throw new Error('이미 예약된 시간');
}
```

### 4. Calendar View Approach (shadcn/ui 기반)

```tsx
// shadcn/ui Calendar 확장 구현
<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
  {/* 월간 캘린더 */}
  <Calendar
    mode="single"
    selected={selectedDate}
    onSelect={setSelectedDate}
    modifiers={{
      hasBookings: datesWithBookings,
      closed: closedDates
    }}
    modifiersStyles={{
      hasBookings: { fontWeight: 'bold' }
    }}
  />

  {/* 선택된 날짜의 예약 목록 */}
  <DayBookingList
    date={selectedDate}
    bookings={dayBookings}
    onBookingClick={openModal}
  />
</div>
```

### 5. Status Flow Management (시간 검증 포함)

```typescript
// 상태 변경 가능 여부 체크 (시간 검증 포함)
function validateStatusChange(booking: Booking, newStatus: BookingStatus): void {
  // 1. 흐름 검증
  const transitions: Record<BookingStatus, BookingStatus[]> = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['completed', 'cancelled'],
    completed: [],
    cancelled: [],
  };
  if (!transitions[booking.status].includes(newStatus)) {
    throw new Error('허용되지 않는 상태 변경');
  }

  // 2. 시간 기반 검증
  const now = new Date();
  const bookingStart = new Date(`${booking.date}T${booking.startTime}`);
  const bookingEnd = new Date(`${booking.date}T${booking.endTime}`);

  if (newStatus === 'completed' && bookingEnd > now) {
    throw new Error('아직 예약 시간이 지나지 않았습니다');
  }

  if (newStatus === 'cancelled' && bookingStart < now) {
    throw new Error('이미 시작된 예약은 취소할 수 없습니다');
  }
}
```

---

## Performance Optimizations

### 1. Server Components 활용
- 초기 로딩 시 클라이언트 번들 최소화

### 2. 캐싱 전략

```typescript
import { unstable_cache } from 'next/cache';

// 대시보드 통계 캐싱 (1분)
const getCachedStats = unstable_cache(
  async () => getDashboardStats(),
  ['dashboard-stats'],
  { revalidate: 60 }
);

// 예약 생성/수정 후 캐시 무효화
revalidatePath('/');
```

### 3. 복합 인덱스

```typescript
// 캘린더 조회 + 상태 필터
index('bookings_date_status_idx').on(bookings.date, bookings.status);

// 중복 체크 최적화
index('bookings_date_time_idx').on(bookings.date, bookings.startTime, bookings.endTime);
```

### 4. Optimistic Updates
- 상태 변경 시 즉각적 UI 반영
- 실패 시 롤백

### 5. Pagination
- 예약 목록 대량 데이터 처리

---

## Edge Cases Handling

| Edge Case | 해결 방법 |
|-----------|----------|
| 과거 날짜 예약 | validateTimeSlot에서 체크 |
| Race Condition | db.transaction() 사용 |
| 서비스 삭제 시 예약 존재 | FK RESTRICT + isActive soft delete |
| 영업시간 변경 시 기존 예약 | 변경 전 충돌 검사 + 경고 |
| 예약 수정 시 중복 | 자기 자신 ID 제외 체크 |
| 예약 시간 전 완료 | 시간 기반 상태 검증 |
| 예약 시간 후 취소 | 시간 기반 상태 검증 |
