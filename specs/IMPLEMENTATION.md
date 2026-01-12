# Online Booking System - Implementation Checklist

> TDD Workflow: TEST → CODE → VERIFY (NEVER skip RED phase)

---

## Phase 1: Project Setup (5분) ✅

### 1.1 Drizzle ORM 설정
- [x] TEST: `drizzle.config.ts` 파일 존재 확인
- [x] IMPLEMENT: Drizzle 설정 파일 생성
- [x] VERIFY: `npx drizzle-kit studio` 실행 확인

### 1.2 PostgreSQL 연결
- [x] TEST: DB 연결 테스트 (`lib/db/index.ts`)
- [x] IMPLEMENT: PostgreSQL 연결 설정
- [x] VERIFY: Drizzle Studio에서 연결 확인

### 1.3 shadcn/ui 추가 컴포넌트
- [x] TEST: 필요 컴포넌트 import 확인
- [x] IMPLEMENT: 추가 컴포넌트 설치 (textarea, switch, skeleton, toast 등)
- [x] VERIFY: 브라우저에서 렌더링 확인

---

## Phase 2: Database & Schema (10분) ✅

### 2.1 Drizzle 스키마 정의
- [x] TEST: 4개 테이블 스키마 타입 체크
  - services: id, name, description, duration, price, isActive
  - business_hours: id, dayOfWeek (UNIQUE), isOpen, openTime, closeTime, breakStart, breakEnd
  - customers: id, name, phone, email, memo
  - bookings: id, serviceId, customerId, date, startTime, endTime, status, memo, totalPrice
- [x] TEST: business_hours.dayOfWeek UNIQUE 제약조건 확인
- [x] TEST: bookings FK에 onDelete: 'restrict' 명시 확인
- [x] IMPLEMENT: `lib/db/schema.ts` 작성
- [x] VERIFY: TypeScript 에러 없음

### 2.2 Migration 실행
- [x] TEST: 마이그레이션 파일 생성 확인
- [x] IMPLEMENT: `npx drizzle-kit generate && npx drizzle-kit push`
- [x] VERIFY: Drizzle Studio에서 테이블 4개 + 제약조건 확인

### 2.3 Seed 데이터
- [x] TEST: seed 함수 실행 후 데이터 존재 확인
- [x] TEST: 동일 dayOfWeek 중복 insert 시 에러 확인 (UNIQUE)
- [x] IMPLEMENT: `lib/db/seed.ts` 작성 (upsert 사용)
  - 샘플 서비스 3개 (헤어컷, 염색, 펌)
  - 영업시간 7일 (일요일 휴무, 월-금 09:00-18:00, 토 10:00-15:00)
- [x] VERIFY: Drizzle Studio에서 seed 데이터 확인

---

## Phase 3: Service Management (10분) ✅

### 3.1 Feature 1: 서비스 CRUD

#### Server Actions
- [x] TEST: `createService` - 서비스 생성 후 DB 확인
- [x] TEST: `getServices` - 서비스 목록 조회 (isActive 필터)
- [x] TEST: `getServiceById` - 단일 서비스 조회 (duration, price)
- [x] TEST: `updateService` - 서비스 수정 후 DB 확인
- [x] TEST: `deleteService` - 예약 있으면 실패 (FK RESTRICT)
- [x] TEST: `toggleServiceActive` - isActive 토글 (soft delete 대안)
- [x] IMPLEMENT: `actions/service.ts`
- [x] VERIFY: Drizzle Studio에서 CRUD 동작 확인

#### UI Components
- [x] TEST: ServiceList 컴포넌트 렌더링
- [x] TEST: ServiceForm 다이얼로그 열기/닫기
- [x] IMPLEMENT: `components/service/service-list.tsx`
- [x] IMPLEMENT: `components/service/service-form.tsx`
- [x] VERIFY: 브라우저에서 서비스 CRUD 테스트

### 3.2 Feature 2: 영업시간 설정

#### Server Actions
- [x] TEST: `getBusinessHours` - 7일 영업시간 조회 (dayOfWeek 정렬)
- [x] TEST: `updateBusinessHours` - 영업시간 수정
- [x] TEST: `updateBusinessHours` - 기존 예약과 충돌 시 경고 반환
- [x] IMPLEMENT: `actions/business-hours.ts`
- [x] VERIFY: Drizzle Studio에서 영업시간 확인

#### UI Components
- [x] TEST: BusinessHoursForm 렌더링 (7일)
- [x] TEST: 요일별 isOpen 토글
- [x] TEST: 시간 입력 (openTime, closeTime)
- [x] TEST: 휴식시간 입력 (breakStart, breakEnd)
- [x] IMPLEMENT: `components/service/business-hours-form.tsx`
- [x] VERIFY: 브라우저에서 영업시간 수정 테스트

---

## Phase 4: Core Booking (15분) ✅

### 4.1 Feature 6: 고객 관리

#### Server Actions
- [x] TEST: `createCustomer` - 고객 생성
- [x] TEST: `getCustomers` - 고객 목록 조회
- [x] TEST: `searchCustomers` - 전화번호/이름 검색
- [x] TEST: `updateCustomer` - 고객 정보 수정
- [x] TEST: `findOrCreateCustomer` - 전화번호로 검색 후 없으면 생성
- [x] IMPLEMENT: `actions/customer.ts`
- [x] VERIFY: Drizzle Studio에서 고객 데이터 확인

#### UI Components (Phase 4 완료 시점에는 미구현, 나중에 추가 완료)
- [x] TEST: CustomerList 렌더링
- [x] TEST: CustomerDetail - 예약 히스토리 표시
- [x] IMPLEMENT: `components/customer/customer-list.tsx`
- [x] IMPLEMENT: `components/customer/customer-form.tsx`
- [x] IMPLEMENT: `components/customer/customer-detail.tsx`
- [x] VERIFY: 브라우저에서 고객 관리 테스트

### 4.2 Feature 3: 예약 생성

#### Time Slot Validation (CRITICAL)
- [x] TEST: 영업시간 외 예약 → 에러
- [x] TEST: 휴무일 예약 → 에러
- [x] TEST: 휴식시간 예약 → 에러
- [x] TEST: 중복 시간대 예약 → 에러
- [x] TEST: 서비스 duration 반영된 endTime 계산
- [x] IMPLEMENT: `lib/validation/time-slot.ts`
- [x] VERIFY: 각 케이스별 에러 메시지 확인

#### Edge Case Validation (CRITICAL)
- [x] TEST: 과거 날짜 예약 시도 → 에러 "과거 날짜는 예약할 수 없습니다"
- [x] TEST: 자정 넘기는 예약 (23:30 + 90분) → 에러 "영업시간을 초과합니다"
- [x] TEST: 휴식시간 직전 시작 (11:30 + 60분 → 12:30) → 에러 "휴식시간과 겹칩니다"
- [x] TEST: 서비스 duration > 영업시간 (120분, 영업 1시간) → 에러
- [x] TEST: 예약 수정 시 자기 자신 제외하고 중복 체크
- [x] IMPLEMENT: `lib/validation/time-slot.ts` (추가)
- [x] VERIFY: 모든 edge case 에러 메시지 확인

#### Server Actions (Transaction 필수)
- [x] TEST: `createBooking` - Transaction 내에서 실행 확인
- [x] TEST: `createBooking` - 중복 체크 → 고객 생성/조회 → 예약 생성 (atomic)
- [x] TEST: `createBooking` - 신규 고객으로 예약 생성
- [x] TEST: `createBooking` - 기존 고객으로 예약 생성
- [x] TEST: `getAvailableTimeSlots` - 예약 가능 시간 조회
- [x] TEST: Race Condition - 두 요청 동시 예약 시 하나만 성공
- [x] IMPLEMENT: `actions/booking.ts` (db.transaction 사용)
- [x] VERIFY: Drizzle Studio에서 예약 + 고객 데이터 확인

#### UI Components
- [x] TEST: BookingForm 다이얼로그 열기
- [x] TEST: 서비스 선택 → duration, price 표시
- [x] TEST: 날짜 선택 → 과거 날짜 비활성화
- [x] TEST: 날짜 선택 → 예약 가능 시간만 표시
- [x] TEST: 고객 검색 또는 신규 입력
- [x] TEST: endTime 자동 계산 표시
- [x] IMPLEMENT: `components/booking/booking-form.tsx`
- [x] VERIFY: 브라우저에서 예약 생성 플로우 테스트

### 4.3 Feature 4: 예약 관리

#### Status Flow Validation
- [x] TEST: pending → confirmed (OK)
- [x] TEST: pending → cancelled (OK)
- [x] TEST: confirmed → completed (OK)
- [x] TEST: confirmed → cancelled (OK)
- [x] TEST: completed → confirmed (FAIL)
- [x] TEST: cancelled → pending (FAIL)
- [x] IMPLEMENT: `lib/validation/status-flow.ts`
- [x] VERIFY: 잘못된 상태 변경 시 에러

#### Status Time Validation (CRITICAL)
- [x] TEST: completed 처리 시 예약 시간 지났는지 확인
- [x] TEST: 예약 시간 전 completed 시도 → 에러 "아직 예약 시간이 지나지 않았습니다"
- [x] TEST: 예약 시간 후 cancelled 시도 → 에러 "이미 시작된 예약은 취소할 수 없습니다"
- [x] IMPLEMENT: `lib/validation/status-flow.ts` (시간 검증 추가)
- [x] VERIFY: 시간 기반 상태 검증 확인

#### Server Actions
- [x] TEST: `updateBookingStatus` - 상태 변경 (흐름 + 시간 검증)
- [x] TEST: `updateBooking` - 예약 정보 수정 (시간 변경 시 중복 체크)
- [x] TEST: `rescheduleBooking` - 예약 날짜/시간 변경 (자기 자신 제외 중복 체크)
- [x] TEST: `cancelBooking` - 예약 취소
- [x] TEST: `getBookingById` - 예약 상세 조회 (with service, customer)
- [x] IMPLEMENT: `actions/booking.ts` (추가)
- [x] VERIFY: Drizzle Studio에서 상태 변경 확인

#### UI Components
- [x] TEST: 상태 Badge 색상 표시 (yellow/blue/green/red)
- [x] TEST: 상태 변경 드롭다운 (허용된 상태만 + 시간 조건)
- [x] TEST: 예약 상세 모달
- [x] IMPLEMENT: `components/booking/booking-status-badge.tsx`
- [x] IMPLEMENT: `components/booking/booking-detail-modal.tsx`
- [x] VERIFY: 브라우저에서 상태 변경 테스트

---

## Phase 5: Views & Filters (15분) ✅

### 5.1 Feature 5: 캘린더 뷰

#### Server Actions
- [x] TEST: `getBookingsByDateRange` - 월간 예약 조회 (복합 인덱스 활용)
- [x] TEST: `getBookingsByDate` - 특정 날짜 예약 조회
- [x] IMPLEMENT: `actions/booking.ts` (추가)
- [x] VERIFY: Drizzle Studio에서 날짜 범위 쿼리 확인

#### UI Components (shadcn/ui Calendar 기반)
- [x] TEST: CalendarView 월간 렌더링
- [x] TEST: 날짜별 예약 수 표시 (Badge 오버레이)
- [x] TEST: 이전/다음 월 네비게이션
- [x] TEST: 날짜 클릭 → 해당 일 예약 목록 (사이드 패널)
- [x] TEST: 예약 클릭 → 상세 모달
- [x] IMPLEMENT: `components/calendar/calendar-view.tsx`
- [x] IMPLEMENT: `components/calendar/day-booking-list.tsx`
- [x] IMPLEMENT: `components/calendar/booking-modal.tsx`
- [x] VERIFY: 브라우저에서 캘린더 동작 테스트

### 5.2 Feature 7: 검색 & 필터

#### Server Actions
- [x] TEST: `searchBookings` - 복합 필터 (날짜, 상태, 서비스, 고객)
- [x] IMPLEMENT: `actions/booking.ts` (추가)
- [x] VERIFY: 각 필터 조합별 결과 확인

#### UI Components
- [x] TEST: FilterBar 렌더링
- [x] TEST: 날짜 범위 선택 (DateRangePicker)
- [x] TEST: 상태 필터 (multi-select)
- [x] TEST: 서비스 필터 (select)
- [x] TEST: 고객명/연락처 검색 (input)
- [x] TEST: 필터 적용 → 목록 갱신
- [x] IMPLEMENT: `components/booking/filter-bar.tsx`
- [x] VERIFY: 브라우저에서 필터 조합 테스트

### 5.3 Feature 9: 예약 목록 테이블

#### UI Components
- [x] TEST: BookingTable 렌더링
- [x] TEST: 정렬 (날짜, 상태, 서비스)
- [x] TEST: 페이지네이션
- [x] TEST: 빠른 상태 변경 버튼
- [x] TEST: 행 클릭 → 상세 모달
- [x] IMPLEMENT: `components/booking/booking-table.tsx`
- [x] VERIFY: 브라우저에서 테이블 동작 테스트

---

## Phase 6: Dashboard & Polish (10분) ✅

### 6.1 Feature 8: 대시보드 & 통계

#### Server Actions (캐싱 적용)
- [x] TEST: `getDashboardStats` - 오늘/이번 주/이번 달 예약 수
- [x] TEST: `getRevenueStats` - 매출 통계 (completed만)
- [x] TEST: `getServiceBookingStats` - 서비스별 예약 비율
- [x] TEST: `getBookingTrend` - 일별 예약 추이 (최근 7일)
- [x] TEST: `getTodayBookings` - 오늘 예약 목록
- [x] IMPLEMENT: `actions/stats.ts` (unstable_cache 적용)
- [x] VERIFY: Drizzle Studio에서 집계 쿼리 확인

#### UI Components
- [x] TEST: StatsCards 4개 렌더링 (오늘/주/월/매출)
- [x] TEST: ServiceChart (Pie) - 서비스별 비율
- [x] TEST: BookingTrendChart (Bar) - 일별 추이
- [x] TEST: TodayBookings - 오늘 예약 리스트
- [x] IMPLEMENT: `components/dashboard/stats-cards.tsx`
- [x] IMPLEMENT: `components/dashboard/service-chart.tsx`
- [x] IMPLEMENT: `components/dashboard/booking-trend-chart.tsx`
- [x] IMPLEMENT: `components/dashboard/today-bookings.tsx`
- [x] VERIFY: 브라우저에서 차트 렌더링 확인

### 6.2 Feature 10: 알림 UI ✅

#### Server Actions
- [x] TEST: `getNotifications` - 오늘 예약 + 신규 예약 조회
- [x] TEST: `getUpcomingBookings` - 1시간 이내 예약 조회
- [x] IMPLEMENT: `actions/notifications.ts`
- [x] VERIFY: 알림 데이터 정확성 확인

#### Helper Functions
- [x] TEST: Web Notifications API 권한 요청
- [x] TEST: 브라우저 알림 표시
- [x] IMPLEMENT: `lib/notifications.ts`
- [x] VERIFY: 브라우저 알림 동작 확인

#### UI Components
- [x] TEST: NotificationProvider - Context + 실시간 체크 (1분 간격)
- [x] TEST: NotificationBadge - 헤더 알림 아이콘 + 배지
- [x] TEST: NotificationDropdown - 알림 드롭다운 리스트
- [x] TEST: 오늘 예약 알림 배지 (헤더)
- [x] TEST: 다가오는 예약 리스트 (1시간 이내)
- [x] TEST: 신규 예약 하이라이트 (최근 24시간)
- [x] IMPLEMENT: `components/notifications/notification-provider.tsx`
- [x] IMPLEMENT: `components/notifications/notification-badge.tsx`
- [x] IMPLEMENT: `components/notifications/notification-dropdown.tsx`
- [x] VERIFY: 브라우저에서 알림 UI 확인
- [x] VERIFY: 브라우저 네이티브 알림 동작 확인

### 6.3 최종 테스트

#### Integration Tests
- [ ] 전체 예약 플로우: 서비스 생성 → 예약 생성 → 상태 변경 → 완료
- [ ] 시간 충돌 방지: 같은 시간대 중복 예약 시도 → 에러
- [ ] 영업시간 검증: 영업시간 외 예약 시도 → 에러
- [ ] 휴식시간 검증: 휴식시간 예약 시도 → 에러
- [ ] 캘린더 동기화: 예약 생성 → 캘린더 반영
- [ ] 대시보드 정확성: 예약 완료 → 통계 갱신

#### Edge Case Integration Tests
- [ ] 과거 날짜 예약 시도 → 에러
- [ ] 동시 예약 (두 탭에서 같은 시간) → 하나만 성공
- [ ] 예약 수정 시 자기 시간은 중복 제외
- [ ] 서비스 삭제 시 예약 있으면 → 비활성화로 대체
- [ ] 영업시간 변경 시 기존 예약과 충돌 → 경고
- [ ] 예약 시간 전 완료 처리 → 에러
- [ ] 예약 시간 후 취소 처리 → 에러

#### UI/UX Verification
- [ ] 반응형 디자인 (모바일/태블릿/데스크톱)
- [ ] 상태별 색상 일관성 (yellow/blue/green/red)
- [ ] 로딩 상태 표시 (Skeleton)
- [ ] 에러 메시지 표시 (Toast)
- [ ] 성공 피드백 (Toast)

---

## Commit Checkpoints

```
Phase 1 완료: feat: project setup with drizzle orm
Phase 2 완료: feat: database schema and seed data
Phase 3 완료: feat: service management (CRUD, business hours)
Phase 4 완료: feat: core booking (create, status, customer)
Phase 5 완료: feat: views and filters (calendar, search, table)
Phase 6 완료: feat: dashboard and notifications
```

---

## Quick Reference

### Test Commands
```bash
npm run dev                    # Dev server (http://localhost:3000)
npx drizzle-kit studio         # DB GUI (https://local.drizzle.studio)
```

### Status Colors
| Status | Tailwind Class |
|--------|----------------|
| pending | `bg-yellow-100 text-yellow-800` |
| confirmed | `bg-blue-100 text-blue-800` |
| completed | `bg-green-100 text-green-800` |
| cancelled | `bg-red-100 text-red-800` |

### Time Validation Checklist
- [ ] 과거 날짜 체크: `date >= today`
- [ ] dayOfWeek → business_hours.isOpen
- [ ] startTime >= openTime
- [ ] endTime <= closeTime
- [ ] 휴식시간: NOT (startTime < breakEnd AND endTime > breakStart)
- [ ] 서비스 duration <= 영업시간 체크
- [ ] 중복 예약: NO overlapping bookings (same date, overlapping time)
- [ ] 예약 수정 시: 자기 자신 ID 제외하고 중복 체크

### Transaction Pattern (createBooking)
```typescript
await db.transaction(async (tx) => {
  // 1. 중복 체크 (with lock)
  // 2. 고객 생성/조회
  // 3. 예약 생성
});
```

### Status Change Time Validation
| 변경 | 조건 |
|------|------|
| → completed | 예약 종료 시간 < 현재 시간 |
| → cancelled | 예약 시작 시간 > 현재 시간 |
