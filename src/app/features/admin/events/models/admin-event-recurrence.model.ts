export type RecurrenceFrequency = 'Daily' | 'Weekly' | 'Monthly';

export type RecurrenceInterval = 1 | 2;

export type RecurrenceDayOfWeek =
  | 'Sunday'
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday';

export interface AdminEventRecurrenceRequest {
  frequency: RecurrenceFrequency;
  interval: RecurrenceInterval;
  dayOfWeek: RecurrenceDayOfWeek | null;
  dayOfMonth: number | null;
  startDate: string;
  startTime: string | null;
  endTime: string | null;
  generateMonthsAhead: number;
}

export interface AdminEventRecurrenceResponse extends AdminEventRecurrenceRequest {
  id: number;
  eventId: number;
  isActive: boolean;
}