import type { PlannerMood, PlannerSelection, PlannerSettings } from '../models/day-planner.model';

// ========================================
// BACKEND LIMITS
// ========================================

export const DAY_PLANNER_LIMITS = {
  minPeople: 1,

  maxPeople: 20,

  minQuantity: 1,

  maxQuantity: 100,

  defaultActivities: 4,

  maxActivities: 6,

  defaultBreakMinutes: 30,

  maxBreakMinutes: 120,

  maxPreferredCategories: 50,

  defaultPageSize: 20,

  maxPageSize: 50,

  maxPageNumber: 30000,
} as const;

// ========================================
// SUPPORTED LOCATIONS
// ========================================

export const PLANNER_CITIES = [
  {
    id: 2,
    nameKey: 'events.city.cairo',
  },
  {
    id: 1,
    nameKey: 'events.city.giza',
  },
] as const;

// ========================================
// RECOMMENDATION MOODS
// ========================================

export const PLANNER_MOODS: readonly {
  value: PlannerMood;
  code: string;
}[] = [
  { value: 1, code: 'LaughAndChill' },

  { value: 2, code: 'LiveEnergy' },

  { value: 3, code: 'CreativeMood' },

  { value: 4, code: 'AdventureMode' },

  { value: 5, code: 'CalmAndCozy' },

  { value: 6, code: 'FamilyTime' },

  { value: 7, code: 'DateNight' },

  { value: 8, code: 'SurpriseMe' },
];

// ========================================
// BREAK OPTIONS
// ========================================

export const PLANNER_BREAK_OPTIONS = [0, 15, 30, 45, 60, 90, 120] as const;

// ========================================
// DEFAULT SETTINGS
// ========================================

export function createPlannerSettings(date: string): PlannerSettings {
  return {
    date,

    cityId: 0,

    areaId: null,

    startTime: '10:00:00',

    endTime: '22:00:00',

    people: 1,

    totalBudget: null,

    mood: null,

    preferredCategoryIds: [],

    breakMinutes: DAY_PLANNER_LIMITS.defaultBreakMinutes,

    maxActivities: DAY_PLANNER_LIMITS.defaultActivities,
  };
}

// ========================================
// DEFAULT SELECTION
// ========================================

export function createPlannerSelection(
  eventId: number,
  sessionId: number | null,
  ticketPackageId: number | null,
): PlannerSelection {
  return {
    eventId,

    sessionId,

    ticketPackageId,

    quantity: 1,

    plannedStart: null,

    plannedEnd: null,

    isLocked: false,

    confirmGroupCoverage: false,

    confirmedPeoplePerUnit: null,

    confirmVisitorCategory: false,

    confirmOpeningHours: false,

    confirmedOpeningStart: null,

    confirmedOpeningEnd: null,

    confirmEstimatedDuration: false,

    confirmRestrictions: false,
  };
}

// ========================================
// SELECTION IDENTITY
// ========================================

export function getPlannerSelectionKey(selection: PlannerSelection): string {
  return [
    selection.eventId,
    selection.sessionId ?? 'none',
    selection.ticketPackageId ?? 'none',
  ].join(':');
}
