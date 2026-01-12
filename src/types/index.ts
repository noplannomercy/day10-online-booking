// Server Action Response Types
export type ActionResponse<T = void> = {
  success: boolean;
  data?: T;
  error?: string;
  warning?: string;
};

// Day of Week
export const DAYS_OF_WEEK = [
  { value: 0, label: '일요일' },
  { value: 1, label: '월요일' },
  { value: 2, label: '화요일' },
  { value: 3, label: '수요일' },
  { value: 4, label: '목요일' },
  { value: 5, label: '금요일' },
  { value: 6, label: '토요일' },
] as const;

// Status Colors
export const STATUS_COLORS = {
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-blue-100 text-blue-800',
  completed: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
} as const;

export const STATUS_LABELS = {
  pending: '대기',
  confirmed: '확정',
  completed: '완료',
  cancelled: '취소',
} as const;
