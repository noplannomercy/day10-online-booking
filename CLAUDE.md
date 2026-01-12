# Online Booking System

## Tech Stack
- Next.js 14 (App Router), TypeScript (strict)
- PostgreSQL + Drizzle ORM
- shadcn/ui, Recharts, date-fns

## Commands
```bash
npm run dev                    # Dev server
npx drizzle-kit generate       # Generate migrations
npx drizzle-kit push           # Push to DB
npx drizzle-kit studio         # DB GUI
```

## Database
- Container: budget-tracker-db (port 5432)
- Database: online_booking
- Credentials: budget / budget123

## TDD Workflow
CRITICAL: Test-Driven Development is MANDATORY
1. Write test FIRST (expect fail)
2. Run test → confirm RED
3. Write minimum code to pass
4. Run test → confirm GREEN
5. Refactor if needed → commit

NEVER: Write code before test | Skip RED phase | Implement without coverage
ALWAYS: Test Server Actions manually | Verify UI in browser | Check data in Drizzle Studio

## Development Workflow
CRITICAL: Phase-based + TDD
1. Read phase tasks from PRD
2. For each feature: TEST → CODE → VERIFY
3. Complete all features in phase
4. Manual integration test → commit

## Next.js Rules
IMPORTANT:
- Server Components by default
- `'use client'` only for interactivity (forms, state, browser APIs)
- `'use server'` for Server Actions

## Drizzle Rules
YOU MUST validate before booking:
- Check `date >= today` (과거 날짜 불가)
- Check business_hours for dayOfWeek
- Check break time overlap
- Prevent double booking (same time slot)
- Exclude self when updating (자기 자신 제외 중복 체크)

NEVER:
- Allow booking outside business hours
- Allow overlapping bookings
- Skip time validation
- Allow past date booking

## Transaction Rules
CRITICAL: createBooking MUST use db.transaction()
```typescript
await db.transaction(async (tx) => {
  // 1. 중복 체크
  // 2. 고객 생성/조회
  // 3. 예약 생성
});
```
- Race condition 방지 필수
- 검증 + 생성 atomic 처리

## Schema Constraints
CRITICAL:
- business_hours.dayOfWeek: UNIQUE (요일 중복 방지)
- bookings.serviceId: FK with onDelete: 'restrict'
- bookings.customerId: FK with onDelete: 'restrict'
- Soft delete: isActive = false (서비스 삭제 대안)

## Business Rules
Status Flow: `pending → confirmed → completed`
Cancel allowed from: pending, confirmed
End time = start time + service duration
Break time = no booking allowed

Status Change Time Validation:
- → completed: 예약 종료 시간 < 현재 시간
- → cancelled: 예약 시작 시간 > 현재 시간

## Status Colors
| Status | Color |
|--------|-------|
| pending | yellow |
| confirmed | blue |
| completed | green |
| cancelled | red |

## Edge Cases
MUST handle:
- 과거 날짜 예약 시도
- 자정 넘기는 예약 (23:30 + 90분)
- 휴식시간 직전 시작해서 휴식시간 겹침
- 서비스 duration > 영업시간
- 동시 예약 (Race condition)
- 예약 수정 시 자기 자신 시간 제외

## Performance
- Dashboard stats: unstable_cache (1분)
- Calendar: 복합 인덱스 (date, status)
- 중복 체크: 복합 인덱스 (date, start_time, end_time)
