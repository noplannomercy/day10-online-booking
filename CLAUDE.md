# Online Booking System - Technical Documentation

## Project Overview

완전히 구현된 Next.js 14 기반 서비스 예약 관리 시스템입니다. PostgreSQL + Drizzle ORM을 사용하며, 실시간 알림 기능을 포함한 모든 핵심 기능이 구현되어 있습니다.

## Tech Stack

- **Frontend**: Next.js 14 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS 4, shadcn/ui
- **Backend**: Next.js Server Actions
- **Database**: PostgreSQL + Drizzle ORM
- **UI Components**: Radix UI (via shadcn/ui)
- **Charts**: Recharts
- **Notifications**: Web Notifications API

## Project Structure

```
src/
├── actions/                    # Server Actions (API endpoints)
│   ├── booking.ts             # 예약 CRUD + 상태 관리
│   ├── business-hours.ts      # 영업시간 관리
│   ├── customer.ts            # 고객 관리
│   ├── notifications.ts       # 알림 데이터 조회
│   ├── service.ts             # 서비스 CRUD
│   └── stats.ts               # 대시보드 통계 (캐싱 적용)
│
├── components/
│   ├── booking/               # 예약 관련 컴포넌트
│   │   ├── booking-filter.tsx         # 예약 필터 (날짜, 상태, 고객)
│   │   ├── booking-form.tsx           # 예약 생성 폼
│   │   ├── booking-list.tsx           # 예약 목록 + 상태 변경
│   │   └── booking-status-badge.tsx   # 상태 배지
│   │
│   ├── calendar/              # 캘린더 뷰
│   │   └── calendar-view.tsx          # 월간 캘린더
│   │
│   ├── customer/              # 고객 관리
│   │   ├── customer-detail.tsx        # 고객 상세 + 예약 히스토리
│   │   ├── customer-form.tsx          # 고객 등록 폼
│   │   └── customer-list.tsx          # 고객 목록 + 검색
│   │
│   ├── dashboard/             # 대시보드
│   │   ├── booking-trend-chart.tsx    # 예약 추이 차트
│   │   ├── service-chart.tsx          # 서비스별 비율 차트
│   │   ├── stats-cards.tsx            # 통계 카드
│   │   └── today-bookings.tsx         # 오늘의 예약
│   │
│   ├── notifications/         # 알림 시스템
│   │   ├── notification-badge.tsx     # 헤더 알림 아이콘
│   │   ├── notification-dropdown.tsx  # 알림 드롭다운
│   │   └── notification-provider.tsx  # 알림 Context + 실시간 체크
│   │
│   ├── service/               # 서비스 관리
│   │   ├── business-hours-form.tsx    # 영업시간 설정
│   │   ├── service-form.tsx           # 서비스 등록/수정
│   │   └── service-list.tsx           # 서비스 목록
│   │
│   └── ui/                    # shadcn/ui 컴포넌트
│
├── lib/
│   ├── db/
│   │   ├── index.ts           # Drizzle 연결 설정
│   │   ├── schema.ts          # 데이터베이스 스키마
│   │   └── seed.ts            # 샘플 데이터
│   │
│   ├── validation/
│   │   ├── status-flow.ts     # 예약 상태 전환 검증
│   │   └── time-slot.ts       # 시간대 검증 (중복, 영업시간)
│   │
│   ├── notifications.ts       # Web Notifications API 헬퍼
│   └── utils.ts               # 유틸리티 함수
│
└── app/
    ├── layout.tsx             # Root Layout + NotificationProvider
    ├── page.tsx               # 메인 페이지 (탭 구조)
    └── globals.css            # 글로벌 스타일
```

## Database Schema

### Tables

#### services
서비스 정의 (헤어컷, 염색, 펌 등)
```typescript
{
  id: uuid,
  name: string,
  description: string,
  duration: number,        // 분 단위
  price: number,
  isActive: boolean,       // Soft delete
  createdAt: timestamp,
  updatedAt: timestamp
}
```

#### business_hours
영업시간 설정 (요일별)
```typescript
{
  id: uuid,
  dayOfWeek: number,       // 0-6 (UNIQUE)
  isOpen: boolean,
  openTime: string,        // HH:mm
  closeTime: string,       // HH:mm
  breakStart: string,      // HH:mm
  breakEnd: string,        // HH:mm
  createdAt: timestamp,
  updatedAt: timestamp
}
```

#### customers
고객 정보
```typescript
{
  id: uuid,
  name: string,
  phone: string,
  email: string,
  memo: string,
  createdAt: timestamp,
  updatedAt: timestamp
}
```

#### bookings
예약 정보
```typescript
{
  id: uuid,
  serviceId: uuid,         // FK to services (RESTRICT)
  customerId: uuid,        // FK to customers (RESTRICT)
  date: string,            // YYYY-MM-DD
  startTime: string,       // HH:mm
  endTime: string,         // HH:mm
  status: enum,            // pending, confirmed, completed, cancelled
  memo: string,
  totalPrice: number,
  createdAt: timestamp,
  updatedAt: timestamp
}
```

### Indexes
- `bookings_date_status_idx`: (date, status)
- `bookings_date_time_idx`: (date, startTime, endTime)

## Core Features

### 1. Service Management
- **파일**: `src/actions/service.ts`, `src/components/service/`
- **기능**:
  - 서비스 CRUD (생성, 조회, 수정, 삭제)
  - Soft delete (isActive 플래그)
  - FK 제약으로 예약 있는 서비스 삭제 방지
  - 영업시간 관리 (요일별 설정, 휴식시간)

### 2. Booking System
- **파일**: `src/actions/booking.ts`, `src/lib/validation/`
- **기능**:
  - **Transaction 기반 예약 생성** (Race Condition 방지)
  - **6단계 시간대 검증**:
    1. 과거 날짜 체크
    2. 영업일 확인 (dayOfWeek)
    3. 영업시간 확인 (openTime, closeTime)
    4. 휴식시간 확인
    5. 중복 예약 방지
    6. 자기 예약 제외 (수정 시)
  - **상태 전환 검증**:
    - pending → confirmed, cancelled
    - confirmed → completed, cancelled
    - 시간 기반 검증 (완료는 종료 후, 취소는 시작 전)
  - 예약 상태 관리 (대기/확정/완료/취소)

### 3. Customer Management
- **파일**: `src/actions/customer.ts`, `src/components/customer/`
- **기능**:
  - 고객 CRUD
  - 전화번호/이름 검색
  - 예약 히스토리 조회
  - 고객별 통계 (총 예약, 완료 예약, 총 매출)
  - 자동 고객 생성 (예약 시 전화번호로 검색 후 없으면 생성)

### 4. Calendar View
- **파일**: `src/components/calendar/calendar-view.tsx`
- **기능**:
  - 월간 캘린더 뷰
  - 날짜별 예약 표시
  - 오늘 날짜 강조
  - 이전/다음/오늘 네비게이션

### 5. Dashboard & Statistics
- **파일**: `src/actions/stats.ts`, `src/components/dashboard/`
- **기능**:
  - **통계 카드**: 오늘/주/월 예약 수, 총 매출
  - **서비스별 비율**: Pie 차트
  - **예약 추이**: 최근 7일 Bar 차트
  - **오늘의 예약**: 시간순 정렬
  - **캐싱**: unstable_cache로 성능 최적화 (1-5분)

### 6. Real-time Notifications
- **파일**: `src/actions/notifications.ts`, `src/components/notifications/`, `src/lib/notifications.ts`
- **기능**:
  - **우선순위 분류**:
    - 🔴 urgent: 10분 이내 시작
    - 🟠 warning: 1시간 이내 시작
    - 🔵 new: 최근 24시간 이내 생성
    - ⚪ normal: 일반 예약
  - **실시간 체크**: 1분마다 자동 새 예약 확인
  - **브라우저 알림**: Web Notifications API 사용
  - **알림 배지**: 헤더에 읽지 않은 알림 수 표시
  - **드롭다운**: 우선순위별 색상 구분 + 스크롤

### 7. Filtering & Search
- **파일**: `src/components/booking/booking-filter.tsx`
- **기능**:
  - 날짜 범위 필터
  - 예약 상태 필터
  - 고객 검색 (이름/전화번호)
  - 실시간 클라이언트 필터링

## Critical Implementation Details

### Transaction Pattern (Race Condition Prevention)
```typescript
// src/actions/booking.ts
await db.transaction(async (tx) => {
  // 1. 시간대 검증 (트랜잭션 내부에서 실행)
  await validateTimeSlot(tx, date, startTime, duration);

  // 2. 고객 찾기 또는 생성
  let customer = await tx.select()...
  if (!customer) {
    customer = await tx.insert(customers)...
  }

  // 3. 예약 생성
  const booking = await tx.insert(bookings)...

  return booking;
});
```

### Time Slot Validation (Critical)
```typescript
// src/lib/validation/time-slot.ts
export async function validateTimeSlot(
  tx: TransactionDB,
  date: string,
  startTime: string,
  durationMinutes: number,
  excludeBookingId?: string  // 자기 예약 제외 (수정 시)
): Promise<void> {
  // 1. 과거 날짜 체크
  // 2. 영업일 확인
  // 3. 영업시간 확인
  // 4. 휴식시간 확인
  // 5. 중복 예약 방지 (자기 제외)
}
```

### Status Flow Validation
```typescript
// src/lib/validation/status-flow.ts
const STATUS_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

// 시간 기반 검증
// - completed: 예약 종료 시간 < 현재 시간
// - cancelled: 예약 시작 시간 > 현재 시간
```

### Notification System
```typescript
// src/components/notifications/notification-provider.tsx
// 1분마다 새 예약 체크
useEffect(() => {
  const interval = setInterval(async () => {
    const newBookings = await loadNotifications();

    // 새 예약 감지 시 브라우저 알림
    if (hasNewBookings) {
      showBookingNotification(...);
    }
  }, 60000);

  return () => clearInterval(interval);
}, []);
```

## Commands

```bash
# Development
npm run dev              # Start dev server (http://localhost:3000)
npm run build            # Build for production
npm run start            # Start production server

# Database
npm run db:generate      # Generate migrations
npm run db:push          # Push schema to database
npm run db:studio        # Open Drizzle Studio (GUI)
npm run db:seed          # Run seed data

# Database Connection
# PostgreSQL: localhost:5432
# Database: online_booking
# User: budget
# Password: budget123
```

## Environment Variables

```env
# .env.local
DATABASE_URL="postgres://budget:budget123@localhost:5432/online_booking"
```

## Key Design Decisions

### 1. Transaction-based Booking
- 동시 예약 시도 시 하나만 성공하도록 보장
- validateTimeSlot을 트랜잭션 내부에서 실행

### 2. Soft Delete for Services
- `isActive` 플래그로 서비스 비활성화
- 예약 히스토리 보존
- FK RESTRICT로 예약 있는 서비스 삭제 방지

### 3. Status Flow Control
- 상태 전환 규칙 + 시간 기반 검증
- 예약 시간 전 완료 처리 불가
- 예약 시간 후 취소 처리 불가

### 4. Real-time Notifications
- 1분 간격 폴링 (성능과 실시간성 균형)
- Web Notifications API로 브라우저 알림
- 우선순위 기반 색상 구분

### 5. Performance Optimization
- unstable_cache로 통계 데이터 캐싱
- 복합 인덱스로 쿼리 최적화
- Client-side filtering for instant feedback

## UI/UX Features

### Tabs Structure
1. **서비스 관리**: 서비스 CRUD, 영업시간 설정
2. **영업시간**: 요일별 영업시간 설정
3. **예약 관리**: 예약 목록, 필터, 상태 변경
4. **캘린더**: 월간 캘린더 뷰
5. **고객 관리**: 고객 목록, 상세, 히스토리
6. **대시보드**: 통계, 차트, 오늘의 예약

### Status Colors
- 🟡 pending: Yellow (대기)
- 🔵 confirmed: Blue (확정)
- 🟢 completed: Green (완료)
- 🔴 cancelled: Red (취소)

### Notification Priority
- 🔴 urgent: Red background (10분 이내)
- 🟠 warning: Orange background (1시간 이내)
- 🔵 new: Blue background (24시간 이내)
- ⚪ normal: White background

## Testing Recommendations

### Manual Testing Checklist
1. ✅ 서비스 생성 → 예약 생성 → 상태 변경 → 완료
2. ✅ 같은 시간대 중복 예약 시도 → 에러
3. ✅ 영업시간 외 예약 시도 → 에러
4. ✅ 휴식시간 예약 시도 → 에러
5. ✅ 과거 날짜 예약 시도 → 에러
6. ✅ 예약 시간 전 완료 처리 → 에러
7. ✅ 예약 시간 후 취소 처리 → 에러
8. ✅ 예약 생성 → 캘린더 반영 확인
9. ✅ 예약 완료 → 통계 갱신 확인
10. ✅ 브라우저 알림 권한 허용 → 새 예약 시 알림 확인

## Git History

```
f9746e4 - fix: suppress hydration warning for browser extensions
3f958ba - chore: add scroll-area component for notifications
db99de0 - feat: notification UI with browser alerts (Phase 6.2)
d73fc34 - docs: update IMPLEMENTATION.md for customer management UI
6f769ed - feat: customer management UI (Phase 4 completion)
f3c3fcf - feat: views, filters and dashboard (Phase 5-6)
30ddcd6 - feat: core booking (Phase 4)
61c5787 - feat: service management (Phase 3)
ddeab1c - feat: database schema and seed data (Phase 2)
8039b7b - feat: project setup with drizzle orm (Phase 1)
7898b18 - Initial commit from Create Next App
```

## Future Enhancements (Optional)

1. **Email/SMS Notifications**: 예약 확정/완료 시 고객에게 알림
2. **Payment Integration**: 결제 시스템 연동
3. **Staff Management**: 직원별 예약 할당
4. **Recurring Bookings**: 반복 예약 지원
5. **Mobile App**: React Native로 모바일 앱 개발
6. **Analytics**: 더 상세한 통계 및 분석 기능
7. **Multi-language**: 다국어 지원
8. **Export/Import**: 예약 데이터 엑셀 내보내기/가져오기

## Notes

- **모든 핵심 기능 구현 완료** (Phase 1-6 + 추가 기능)
- **Production Ready**: 실제 서비스 가능한 수준
- **Type Safety**: TypeScript + Drizzle ORM으로 완벽한 타입 안정성
- **Performance**: 캐싱, 인덱싱, 최적화 적용
- **Real-time**: 1분 간격 알림 체크 + 브라우저 알림
- **User-friendly**: 직관적인 UI/UX, 상태별 색상 구분

---

**마지막 업데이트**: 2026-01-12
**버전**: 1.0.0 (Production Ready)
