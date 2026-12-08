import type { TranslationKey } from '../../../../core/localization/translations';

// ========================================
// EVENT MOOD FLAGS
// ========================================

export enum AdminEventMood {
  None = 0,

  LaughAndChill = 1,

  LiveEnergy = 2,

  CreativeMood = 4,

  AdventureMode = 8,

  CalmAndCozy = 16,

  FamilyTime = 32,

  DateNight = 64,
}

// ========================================
// VALID MOOD MASK
// ========================================

export const ALL_ADMIN_EVENT_MOODS =
  AdminEventMood.LaughAndChill |
  AdminEventMood.LiveEnergy |
  AdminEventMood.CreativeMood |
  AdminEventMood.AdventureMode |
  AdminEventMood.CalmAndCozy |
  AdminEventMood.FamilyTime |
  AdminEventMood.DateNight;

// ========================================
// MOOD OPTIONS
// ========================================

export interface AdminEventMoodOption {
  value: AdminEventMood;

  label: TranslationKey;
}

export const ADMIN_EVENT_MOOD_OPTIONS: readonly AdminEventMoodOption[] = [
  {
    value: AdminEventMood.LaughAndChill,
    label: 'forYou.mood.laughAndChill',
  },
  {
    value: AdminEventMood.LiveEnergy,
    label: 'forYou.mood.liveEnergy',
  },
  {
    value: AdminEventMood.CreativeMood,
    label: 'forYou.mood.creative',
  },
  {
    value: AdminEventMood.AdventureMode,
    label: 'forYou.mood.adventure',
  },
  {
    value: AdminEventMood.CalmAndCozy,
    label: 'forYou.mood.calmAndCozy',
  },
  {
    value: AdminEventMood.FamilyTime,
    label: 'forYou.mood.familyTime',
  },
  {
    value: AdminEventMood.DateNight,
    label: 'forYou.mood.dateNight',
  },
];

// ========================================
// MASK VALIDATION
// ========================================

export function isValidAdminEventMoodMask(value: unknown, allowNone = false): value is number {
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value >= (allowNone ? 0 : 1) &&
    value <= ALL_ADMIN_EVENT_MOODS &&
    (value & ~ALL_ADMIN_EVENT_MOODS) === 0
  );
}

// ========================================
// CHECK SELECTED MOOD
// ========================================

export function hasAdminEventMood(mask: number, mood: AdminEventMood): boolean {
  if (
    !isValidAdminEventMoodMask(mask, true) ||
    !ADMIN_EVENT_MOOD_OPTIONS.some((option) => option.value === mood)
  ) {
    return false;
  }

  return (mask & mood) === mood;
}

// ========================================
// TOGGLE MOOD
// ========================================

export function toggleAdminEventMood(mask: number, mood: AdminEventMood): number {
  if (!ADMIN_EVENT_MOOD_OPTIONS.some((option) => option.value === mood)) {
    return mask;
  }

  // Start a fresh selection only when the admin
  // explicitly changes an invalid legacy value.
  const currentMask = isValidAdminEventMoodMask(mask, true) ? mask : AdminEventMood.None;

  return (currentMask & mood) === mood ? currentMask & ~mood : currentMask | mood;
}

// ========================================
// SELECTED MOOD OPTIONS
// ========================================

export function getSelectedAdminEventMoods(mask: number): AdminEventMoodOption[] {
  return ADMIN_EVENT_MOOD_OPTIONS.filter((option) => hasAdminEventMood(mask, option.value));
}
