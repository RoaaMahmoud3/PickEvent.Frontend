import {
  createPlannerSelection,
  DAY_PLANNER_LIMITS,
  getPlannerSelectionKey,
  PLANNER_CITIES,
  PLANNER_MOODS,
} from '../constants/day-planner.constants';
import type { PlannerSelection, PlannerSettings } from '../models/day-planner.model';

// ========================================
// VERSIONED STORAGE CONTRACT
// ========================================

const VERSION = 1;
const PREFIX = 'pickevent.day-planner.v1';

type JsonObject = Record<string, unknown>;
type StoredSelection = Pick<
  PlannerSelection,
  | 'eventId'
  | 'sessionId'
  | 'ticketPackageId'
  | 'quantity'
  | 'plannedStart'
  | 'plannedEnd'
  | 'isLocked'
  | 'plannedVisitDurationMinutes'
>;

export interface PlannerStoredDraft {
  settings: PlannerSettings;
  activities: PlannerSelection[];
}

export type PlannerDraftRead =
  | { status: 'restored'; draft: PlannerStoredDraft }
  | { status: 'none' | 'discarded' | 'unavailable' };

export interface PlannerStoredBasketRecord {
  key: string;
  selection: PlannerSelection;
  status: 'added' | 'uncertain';
}

// ========================================
// DRAFT STORAGE
// ========================================

export function readPlannerDraft(
  userId: number,
  isCurrentWindow: (settings: PlannerSettings) => boolean,
): PlannerDraftRead {
  try {
    const storage = localStorage;
    const key = draftKey(userId);
    const text = storage.getItem(key);

    if (text === null) return { status: 'none' };

    let draft: PlannerStoredDraft | null = null;

    try {
      const raw = asObject(JSON.parse(text));

      if (raw?.['version'] === VERSION && raw['userId'] === userId) {
        const settings = readSettings(raw['settings']);

        if (
          settings &&
          isCurrentWindow(settings) &&
          Array.isArray(raw['selections']) &&
          raw['selections'].length > 0 &&
          raw['selections'].length <= DAY_PLANNER_LIMITS.maxActivities
        ) {
          const activities = raw['selections'].map(readSelection);

          if (
            activities.every((item): item is PlannerSelection => item !== null) &&
            new Set(activities.map((item) => item.eventId)).size === activities.length
          ) {
            draft = { settings, activities };
          }
        }
      }
    } catch {
      // Invalid or outdated draft data is never trusted.
    }

    if (draft) return { status: 'restored', draft };

    storage.removeItem(key);
    return { status: 'discarded' };
  } catch {
    return { status: 'unavailable' };
  }
}

export function savePlannerDraft(
  userId: number,
  settings: PlannerSettings,
  activities: readonly PlannerSelection[],
): boolean {
  if (!activities.length) return clearPlannerDraft(userId);

  try {
    const snapshot = {
      version: VERSION,
      userId,
      settings: {
        date: settings.date,
        cityId: settings.cityId,
        areaId: settings.areaId,
        startTime: settings.startTime,
        endTime: settings.endTime,
        people: settings.people,
        totalBudget: settings.totalBudget,
        mood: settings.mood,
        preferredCategoryIds: [...settings.preferredCategoryIds],
        breakMinutes: settings.breakMinutes,
        maxActivities: settings.maxActivities,
      },
      selections: activities.map(toStoredSelection),
    };

    localStorage.setItem(draftKey(userId), JSON.stringify(snapshot));
    return true;
  } catch {
    // Do not leave a known-obsolete snapshot when a new write fails.
    clearPlannerDraft(userId);
    return false;
  }
}

export function clearPlannerDraft(userId: number): boolean {
  try {
    localStorage.removeItem(draftKey(userId));
    return true;
  } catch {
    return false;
  }
}

// ========================================
// BASKET MUTATION JOURNAL
// ========================================

// Persist only uncertain mutations: booking identity and quantity.
// Known successes remain in memory for the current session; fresh server
// validation checks the basket after reload. The journal never authorizes purchases.
export function readPlannerBasketJournal(userId: number): PlannerStoredBasketRecord[] | null {
  try {
    const text = localStorage.getItem(journalKey(userId));

    if (text === null) return [];

    const raw = asObject(JSON.parse(text));

    if (
      !raw ||
      raw['version'] !== VERSION ||
      raw['userId'] !== userId ||
      !Array.isArray(raw['records']) ||
      raw['records'].length > 10000
    )
      return null;

    const result: PlannerStoredBasketRecord[] = [];
    const keys = new Set<string>();

    for (const item of raw['records']) {
      const entry = asObject(item);

      if (
        !entry ||
        !positiveId(entry['eventId']) ||
        !nullableId(entry['sessionId']) ||
        !nullableId(entry['ticketPackageId']) ||
        !integerIn(entry['quantity'], 1, DAY_PLANNER_LIMITS.maxQuantity) ||
        (entry['status'] !== 'added' && entry['status'] !== 'uncertain')
      )
        return null;

      const selection = createPlannerSelection(
        entry['eventId'],
        entry['sessionId'],
        entry['ticketPackageId'],
      );
      selection.quantity = entry['quantity'];

      const key = getPlannerSelectionKey(selection);

      if (keys.has(key)) return null;

      keys.add(key);
      result.push({ key, selection, status: entry['status'] });
    }

    return result.filter((record) => record.status === 'uncertain');
  } catch {
    // A corrupt journal is not evidence that no mutation occurred.
    return null;
  }
}

export function savePlannerBasketJournal(
  userId: number,
  records: readonly PlannerStoredBasketRecord[],
): boolean {
  try {
    const snapshot = {
      version: VERSION,
      userId,
      records: records
        .filter((record) => record.status === 'uncertain')
        .map((record) => ({
          eventId: record.selection.eventId,
          sessionId: record.selection.sessionId,
          ticketPackageId: record.selection.ticketPackageId,
          quantity: record.selection.quantity,
          status: record.status,
        })),
    };

    localStorage.setItem(journalKey(userId), JSON.stringify(snapshot));
    return true;
  } catch {
    return false;
  }
}

// ========================================
// STORAGE VALIDATION
// ========================================

function readSettings(value: unknown): PlannerSettings | null {
  const raw = asObject(value);

  if (
    !raw ||
    typeof raw['date'] !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(raw['date']) ||
    !positiveId(raw['cityId']) ||
    !PLANNER_CITIES.some((city) => city.id === raw['cityId']) ||
    !nullableId(raw['areaId']) ||
    !time(raw['startTime']) ||
    !time(raw['endTime']) ||
    !integerIn(raw['people'], DAY_PLANNER_LIMITS.minPeople, DAY_PLANNER_LIMITS.maxPeople) ||
    !validBudget(raw['totalBudget']) ||
    (raw['mood'] !== null && !PLANNER_MOODS.some((mood) => mood.value === raw['mood'])) ||
    !Array.isArray(raw['preferredCategoryIds']) ||
    raw['preferredCategoryIds'].length > DAY_PLANNER_LIMITS.maxPreferredCategories ||
    !raw['preferredCategoryIds'].every(positiveId) ||
    new Set(raw['preferredCategoryIds']).size !== raw['preferredCategoryIds'].length ||
    !integerIn(raw['breakMinutes'], 0, DAY_PLANNER_LIMITS.maxBreakMinutes) ||
    !integerIn(raw['maxActivities'], 1, DAY_PLANNER_LIMITS.maxActivities)
  )
    return null;

  const date = new Date(raw['date'] + 'T12:00:00Z');

  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== raw['date'])
    return null;

  return {
    date: raw['date'],
    cityId: raw['cityId'],
    areaId: raw['areaId'],
    startTime: raw['startTime'],
    endTime: raw['endTime'],
    people: raw['people'],
    totalBudget: raw['totalBudget'],
    mood: raw['mood'] as PlannerSettings['mood'],
    preferredCategoryIds: [...raw['preferredCategoryIds']],
    breakMinutes: raw['breakMinutes'],
    maxActivities: raw['maxActivities'],
  };
}

function readSelection(value: unknown): PlannerSelection | null {
  const raw = asObject(value);

  if (
    !raw ||
    !positiveId(raw['eventId']) ||
    !nullableId(raw['sessionId']) ||
    !nullableId(raw['ticketPackageId']) ||
    !integerIn(raw['quantity'], 1, DAY_PLANNER_LIMITS.maxQuantity) ||
    !nullableTime(raw['plannedStart']) ||
    !nullableTime(raw['plannedEnd']) ||
    typeof raw['isLocked'] !== 'boolean' ||
    (raw['plannedVisitDurationMinutes'] != null &&
      !integerIn(raw['plannedVisitDurationMinutes'], 1, 1440))
  )
    return null;

  // Start from safe defaults: no previous age, visitor, group or
  // other eligibility confirmation is recovered from browser storage.
  return {
    ...createPlannerSelection(raw['eventId'], raw['sessionId'], raw['ticketPackageId']),
    quantity: raw['quantity'],
    plannedStart: raw['plannedStart'],
    plannedEnd: raw['plannedEnd'],
    isLocked: raw['isLocked'],
    plannedVisitDurationMinutes: raw['plannedVisitDurationMinutes'] as number | null | undefined,
  };
}

function toStoredSelection(selection: PlannerSelection): StoredSelection {
  return {
    eventId: selection.eventId,
    sessionId: selection.sessionId,
    ticketPackageId: selection.ticketPackageId,
    quantity: selection.quantity,
    plannedStart: selection.plannedStart,
    plannedEnd: selection.plannedEnd,
    isLocked: selection.isLocked,
    plannedVisitDurationMinutes: selection.plannedVisitDurationMinutes ?? null,
  };
}

// ========================================
// HELPERS
// ========================================

function draftKey(userId: number): string {
  return `${PREFIX}.draft.${userId}`;
}

function journalKey(userId: number): string {
  return `${PREFIX}.basket-journal.${userId}`;
}

function asObject(value: unknown): JsonObject | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as JsonObject)
    : null;
}

function integerIn(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max;
}

function positiveId(value: unknown): value is number {
  return integerIn(value, 1, 2147483647);
}

function nullableId(value: unknown): value is number | null {
  return value === null || positiveId(value);
}

function time(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,7})?)?$/.test(value)
  );
}

function nullableTime(value: unknown): value is string | null {
  return value === null || time(value);
}

function validBudget(value: unknown): value is number | null {
  if (value === null) return true;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return false;

  const cents = Math.round(value * 100);
  return Number.isSafeInteger(cents) && Math.abs(value * 100 - cents) <= 0.000001;
}
