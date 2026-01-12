# Online Booking System - PRD

## 1. Project Overview

### 1.1 Purpose
서비스 예약을 관리하는 웹 애플리케이션. 서비스 등록, 시간 슬롯 관리, 예약 생성/관리, 캘린더 뷰, 통계 대시보드 제공.

### 1.2 Tech Stack
- Framework: Next.js 14 (App Router)
- Language: TypeScript
- Database: PostgreSQL + Drizzle ORM
- UI: shadcn/ui + Tailwind CSS
- Charts: Recharts
- Calendar: react-big-calendar or custom
- Container: Docker (PostgreSQL)

### 1.3 Target Users
- 소규모 서비스 업체 (미용실, 병원, 스튜디오 등)
- 예약 관리가 필요한 개인/팀

---

## 2. Features (10개)

### Feature 1: Service Management (CRUD)
서비스 등록/수정/삭제
- 서비스명, 설명, 소요시간, 가격
- 서비스 활성화/비활성화

### Feature 2: Time Slot Management
예약 가능 시간 설정
- 영업 시간 설정 (시작/종료)
- 요일별 운영 여부
- 점심시간 등 휴식 시간 설정

### Feature 3: Booking Creation
예약 생성
- 서비스 선택
- 날짜/시간 선택
- 고객 정보 입력 (이름, 연락처, 메모)
- 예약 확인

### Feature 4: Booking Management
예약 상태 관리
- 상태: 대기(pending) → 확정(confirmed) → 완료(completed) / 취소(cancelled)
- 예약 수정/취소
- 예약 상세 보기

### Feature 5: Calendar View
캘린더 형태로 예약 표시
- 월간/주간/일간 뷰
- 예약 클릭 시 상세 정보
- 드래그로 일정 이동 (선택)

### Feature 6: Customer Management
고객 정보 관리
- 고객 목록
- 고객별 예약 히스토리
- 고객 메모

### Feature 7: Search & Filter
예약 검색 및 필터링
- 날짜 범위 필터
- 상태별 필터 (대기/확정/완료/취소)
- 서비스별 필터
- 고객명/연락처 검색

### Feature 8: Dashboard & Statistics
예약 통계 대시보드
- 오늘/이번 주/이번 달 예약 수
- 서비스별 예약 비율 (Pie Chart)
- 일별 예약 추이 (Bar Chart)
- 매출 통계

### Feature 9: Booking List View
예약 목록 테이블
- 정렬 (날짜, 상태, 서비스)
- 페이지네이션
- 빠른 상태 변경

### Feature 10: Notifications (UI Only)
예약 알림 UI
- 오늘 예약 알림 배지
- 다가오는 예약 리스트
- 신규 예약 하이라이트

---

## 3. Data Structure

### 3.1 Service (서비스)
```typescript
interface Service {
  id: string
  name: string
  description: string | null
  duration: number        // 소요시간 (분)
  price: number
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}
```

### 3.2 BusinessHours (영업시간)
```typescript
interface BusinessHours {
  id: string
  dayOfWeek: number       // 0=일, 1=월, ..., 6=토
  isOpen: boolean
  openTime: string        // "09:00"
  closeTime: string       // "18:00"
  breakStart: string | null  // "12:00"
  breakEnd: string | null    // "13:00"
}
```

### 3.3 Customer (고객)
```typescript
interface Customer {
  id: string
  name: string
  phone: string
  email: string | null
  memo: string | null
  createdAt: Date
  updatedAt: Date
}
```

### 3.4 Booking (예약)
```typescript
interface Booking {
  id: string
  serviceId: string
  customerId: string
  date: Date              // 예약 날짜
  startTime: string       // "10:00"
  endTime: string         // "11:00"
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled'
  memo: string | null
  totalPrice: number
  createdAt: Date
  updatedAt: Date
}
```

---

## 4. Database Schema (Drizzle)

```typescript
// services 테이블
export const services = pgTable('services', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 100 }).notNull(),
  description: text('description'),
  duration: integer('duration').notNull(),  // 분 단위
  price: integer('price').notNull(),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
})

// business_hours 테이블
export const businessHours = pgTable('business_hours', {
  id: uuid('id').primaryKey().defaultRandom(),
  dayOfWeek: integer('day_of_week').notNull(),  // 0-6
  isOpen: boolean('is_open').default(true),
  openTime: varchar('open_time', { length: 5 }).notNull(),
  closeTime: varchar('close_time', { length: 5 }).notNull(),
  breakStart: varchar('break_start', { length: 5 }),
  breakEnd: varchar('break_end', { length: 5 }),
})

// customers 테이블
export const customers = pgTable('customers', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 100 }).notNull(),
  phone: varchar('phone', { length: 20 }).notNull(),
  email: varchar('email', { length: 255 }),
  memo: text('memo'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
})

// bookings 테이블
export const bookings = pgTable('bookings', {
  id: uuid('id').primaryKey().defaultRandom(),
  serviceId: uuid('service_id').references(() => services.id),
  customerId: uuid('customer_id').references(() => customers.id),
  date: date('date').notNull(),
  startTime: varchar('start_time', { length: 5 }).notNull(),
  endTime: varchar('end_time', { length: 5 }).notNull(),
  status: varchar('status', { length: 20 }).default('pending'),
  memo: text('memo'),
  totalPrice: integer('total_price').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
})
```

---

## 5. UI Layout

### 5.1 Main Layout
```
┌─────────────────────────────────────────────────┐
│  Header: Online Booking    [+ 새 예약] [설정]   │
├─────────────────────────────────────────────────┤
│  Tabs: [대시보드] [캘린더] [예약목록] [고객] [서비스] │
├─────────────────────────────────────────────────┤
│                                                 │
│              Tab Content Area                   │
│                                                 │
└─────────────────────────────────────────────────┘
```

### 5.2 Dashboard Tab
```
┌─────────────────────────────────────────────────┐
│  Stats Cards (4개)                              │
│  [오늘 예약: 5] [이번 주: 23] [이번 달: 89] [매출: ₩1.2M] │
├─────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────────────────┐ │
│  │ 서비스별     │  │ 일별 예약 추이           │ │
│  │ 예약 비율    │  │ (Bar Chart)              │ │
│  │ (Pie Chart)  │  │                          │ │
│  └──────────────┘  └──────────────────────────┘ │
├─────────────────────────────────────────────────┤
│  오늘의 예약 리스트                              │
│  ┌─────────────────────────────────────────────┐│
│  │ 10:00 | 홍길동 | 헤어컷 | 확정              ││
│  │ 11:30 | 김철수 | 염색   | 대기              ││
│  └─────────────────────────────────────────────┘│
└─────────────────────────────────────────────────┘
```

### 5.3 Calendar Tab
```
┌─────────────────────────────────────────────────┐
│  [< 이전] [2025년 1월] [다음 >]  [월|주|일]     │
├─────────────────────────────────────────────────┤
│  일  월  화  수  목  금  토                     │
│ ┌───┬───┬───┬───┬───┬───┬───┐                 │
│ │   │   │   │ 1 │ 2 │ 3 │ 4 │                 │
│ │   │   │   │ 2 │   │ 1 │   │  ← 예약 수      │
│ ├───┼───┼───┼───┼───┼───┼───┤                 │
│ │ 5 │ 6 │ 7 │ 8 │ 9 │10 │11 │                 │
│ │   │ 3 │ 2 │ 4 │ 1 │ 5 │   │                 │
│ └───┴───┴───┴───┴───┴───┴───┘                 │
└─────────────────────────────────────────────────┘
```

### 5.4 Booking Form (Dialog)
```
┌─────────────────────────────────────────────────┐
│  새 예약 등록                              [X]  │
├─────────────────────────────────────────────────┤
│  서비스 선택                                    │
│  [헤어컷 (30분) - ₩20,000        ▼]            │
│                                                 │
│  예약 날짜                                      │
│  [2025-01-12                    📅]            │
│                                                 │
│  예약 시간                                      │
│  [10:00 ▼] ~ [10:30] (자동 계산)               │
│                                                 │
│  고객 정보                                      │
│  [기존 고객 검색...] 또는 [+ 신규 고객]         │
│                                                 │
│  이름: [홍길동        ]                         │
│  연락처: [010-1234-5678]                        │
│  메모: [                ]                       │
│                                                 │
│  총 금액: ₩20,000                              │
│                                                 │
│           [취소]  [예약 등록]                   │
└─────────────────────────────────────────────────┘
```

---

## 6. Implementation Phases

### Phase 1: Project Setup (5분)
- Next.js 프로젝트 생성 (이미 있으면 스킵)
- Drizzle ORM 설정
- PostgreSQL 연결
- shadcn/ui 컴포넌트 설치

### Phase 2: Database & Schema (10분)
- Drizzle 스키마 정의
- Migration 실행
- Seed 데이터 (샘플 서비스, 영업시간)

### Phase 3: Service Management (10분)
- Feature 1: 서비스 CRUD
- Feature 2: 영업시간 설정

### Phase 4: Core Booking (15분)
- Feature 3: 예약 생성
- Feature 4: 예약 관리 (상태 변경)
- Feature 6: 고객 관리

### Phase 5: Views & Filters (15분)
- Feature 5: 캘린더 뷰 (월간)
- Feature 7: 검색 & 필터
- Feature 9: 예약 목록 테이블

### Phase 6: Dashboard & Polish (10분)
- Feature 8: 대시보드 & 통계
- Feature 10: 알림 UI
- 최종 테스트

---

## 7. Critical Rules

### 7.1 Time Slot Validation
- 영업시간 외 예약 불가
- 휴식시간 예약 불가
- 중복 예약 방지 (같은 시간대)
- 서비스 소요시간 고려

### 7.2 Status Flow
```
pending → confirmed → completed
    ↓         ↓
cancelled  cancelled
```

### 7.3 UI/UX
- 예약 가능 시간만 선택 가능하게 표시
- 상태별 색상 구분 (대기: 노랑, 확정: 파랑, 완료: 초록, 취소: 빨강)
- 반응형 디자인

### 7.4 Data Integrity
- 서비스 삭제 시 연관 예약 처리 (soft delete 권장)
- 고객 삭제 시 예약 히스토리 유지

---

## 8. Success Criteria

### 8.1 Functional
- [ ] 서비스 CRUD 동작
- [ ] 영업시간 설정 동작
- [ ] 예약 생성/수정/취소 동작
- [ ] 예약 상태 변경 동작
- [ ] 캘린더 뷰 표시
- [ ] 검색/필터 동작
- [ ] 대시보드 통계 정확

### 8.2 Technical
- [ ] TypeScript 에러 없음
- [ ] Drizzle 쿼리 정상
- [ ] 중복 예약 방지 로직
- [ ] 반응형 UI

### 8.3 Performance
- [ ] 예약 목록 로딩 < 1초
- [ ] 캘린더 렌더링 부드러움

---

## 9. Testing Checklist

### 9.1 Service Management
- [ ] 서비스 생성 (이름, 시간, 가격)
- [ ] 서비스 수정
- [ ] 서비스 비활성화
- [ ] 서비스 삭제

### 9.2 Booking Flow
- [ ] 새 예약 생성 (신규 고객)
- [ ] 새 예약 생성 (기존 고객)
- [ ] 예약 시간 충돌 방지
- [ ] 영업시간 외 예약 차단
- [ ] 예약 상태 변경 (pending → confirmed)
- [ ] 예약 취소
- [ ] 예약 완료 처리

### 9.3 Calendar
- [ ] 월간 뷰 표시
- [ ] 날짜 클릭 시 해당 일 예약 표시
- [ ] 예약 클릭 시 상세 정보

### 9.4 Dashboard
- [ ] 통계 카드 정확한 수치
- [ ] 파이 차트 서비스별 비율
- [ ] 바 차트 일별 추이
- [ ] 오늘 예약 리스트