import type { TranslationKey } from '../../../../core/localization/translations';

import type { CalendarDateService } from '../../calendar/services/calendar-date.service';

import { DAY_PLANNER_LIMITS, PLANNER_MOODS } from '../constants/day-planner.constants';

import type { PlannerSettings, PlannerStep } from '../models/day-planner.model';

import type { PlannerLookups } from '../models/day-planner-lookups.model';

// ========================================
// NORMALIZE TIME INPUT
// ========================================

export function normalizePlannerTime(value: string): string | null {
  if (!value) {
    return null;
  }

  if (/^\d{2}:\d{2}$/.test(value)) {
    return `${value}:00`;
  }

  if (/^\d{2}:\d{2}:\d{2}$/.test(value)) {
    return value;
  }

  return null;
}

// ========================================
// VALIDATE WIZARD STEP
// ========================================

export function validatePlannerStep(
  step: PlannerStep,
  settings: PlannerSettings,
  lookups: PlannerLookups,
  calendarDate: CalendarDateService,
): TranslationKey[] {
  const errors: TranslationKey[] = [];

  switch (step) {
    case 1:
      validateLocationAndTime();
      break;

    case 2:
      validateGroupAndBudget();
      break;

    case 3:
      validatePreferences();
      break;

    case 4:
      break;
  }

  return errors;

  // ========================================
  // WHEN AND WHERE
  // ========================================

  function validateLocationAndTime(): void {
    const date = settings.date;

    const parsedDate = calendarDate.parse(`${date}T12:00:00`);

    const validDate =
      /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      parsedDate !== null &&
      parsedDate.dateKey === date &&
      date >= calendarDate.todayKey();

    if (!validDate) {
      errors.push('planner.validation.date');
    }

    if (!lookups.cities.some((city) => city.id === settings.cityId)) {
      errors.push('planner.validation.city');
    }

    if (
      settings.areaId !== null &&
      !lookups.areas.some((area) => area.id === settings.areaId && area.cityId === settings.cityId)
    ) {
      errors.push('planner.validation.area');
    }

    const start = normalizePlannerTime(settings.startTime ?? '');

    const end = normalizePlannerTime(settings.endTime ?? '');

    if (!start || !end) {
      errors.push('planner.validation.time');

      return;
    }

    if (!validDate) {
      return;
    }

    const parsedStart = calendarDate.parse(`${date}T${start}`);

    const parsedEnd = calendarDate.parse(`${date}T${end}`);

    if (!parsedStart || !parsedEnd) {
      errors.push('planner.validation.time');

      return;
    }

    if (parsedEnd.timestamp <= parsedStart.timestamp) {
      errors.push('planner.validation.window');

      return;
    }

    // Match the backend's same-day editing rule.
    // A started window can still be used,
    // provided its end is in the future.

    if (parsedEnd.timestamp <= Date.now()) {
      errors.push('planner.validation.expiredWindow');
    }
  }

  // ========================================
  // GROUP AND BUDGET
  // ========================================

  function validateGroupAndBudget(): void {
    if (
      !Number.isInteger(settings.people) ||
      settings.people < DAY_PLANNER_LIMITS.minPeople ||
      settings.people > DAY_PLANNER_LIMITS.maxPeople
    ) {
      errors.push('planner.validation.people');
    }

    const budget = settings.totalBudget;

    if (budget !== null) {
      const cents = Math.round(budget * 100);

      if (
        !Number.isFinite(budget) ||
        budget < 0 ||
        !Number.isSafeInteger(cents) ||
        Math.abs(budget * 100 - cents) > 0.000001
      ) {
        errors.push('planner.validation.budget');
      }
    }

    if (
      !Number.isInteger(settings.breakMinutes) ||
      settings.breakMinutes < 0 ||
      settings.breakMinutes > DAY_PLANNER_LIMITS.maxBreakMinutes
    ) {
      errors.push('planner.validation.break');
    }

    if (
      !Number.isInteger(settings.maxActivities) ||
      settings.maxActivities < 1 ||
      settings.maxActivities > DAY_PLANNER_LIMITS.maxActivities
    ) {
      errors.push('planner.validation.activities');
    }
  }

  // ========================================
  // PREFERENCES
  // ========================================

  function validatePreferences(): void {
    if (settings.mood !== null && !PLANNER_MOODS.some((mood) => mood.value === settings.mood)) {
      errors.push('planner.validation.mood');
    }

    const categoryIds = settings.preferredCategoryIds;

    const availableIds = new Set(lookups.categories.map((category) => category.id));

    if (
      categoryIds.length > DAY_PLANNER_LIMITS.maxPreferredCategories ||
      new Set(categoryIds).size !== categoryIds.length ||
      categoryIds.some((id) => !availableIds.has(id))
    ) {
      errors.push('planner.validation.categories');
    }
  }
}
