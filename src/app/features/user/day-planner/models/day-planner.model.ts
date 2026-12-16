import type {
  EventResponse,
  EventSessionResponse,
  PackageAvailability,
} from '../../events/models/event.model';

// ========================================
// PLANNING TYPES
// ========================================

export type PlannerMode = 'smart' | 'manual';

export type PlannerStep = 1 | 2 | 3 | 4;

export type PlannerMood = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type PlannerScheduleType = 'FixedTime' | 'TimeSlot' | 'Flexible' | 'Unknown';

export type PlannerEligibility = 'Ready' | 'RequiresInput' | 'Unavailable';

export type PlannerIssueSeverity = 'Error' | 'Warning' | 'RequiresInput';

// ========================================
// ISSUE SCOPES
// ========================================

// Scope identifies the origin of an issue.
// Severity remains independent of its scope.

export type PlannerIssueScope = 'Plan' | 'Search' | 'Purchase';

// ========================================
// PLAN STATUS
// ========================================

export type DayPlanStatus =
  | 'Generated'
  | 'PartialPlan'
  | 'NoMatches'
  | 'InvalidLockedActivities'
  | 'Invalid'
  | 'BudgetExceeded'
  | 'RequiresConfirmation'
  | 'Validated'
  | 'NoSelection'
  | 'BasketIncompatible';

export type PlannerAlternativeType =
  'None' | 'DifferentEvents' | 'DifferentSelections' | 'DifferentTimes' | 'Repeated';

export type PlannerPageUnit = 'Events' | 'Selections';

// ========================================
// TRAVEL TYPES
// ========================================

export type PlannerTravelStatus =
  | 'NotChecked'
  | 'Success'
  | 'LocationNotFound'
  | 'AmbiguousLocation'
  | 'NoRoute'
  | 'Timeout'
  | 'QuotaExceeded'
  | 'ProviderUnavailable'
  | 'SearchLimited';

export type PlannerTransportMode = 'Drive';

// ========================================
// PLANNER SETTINGS
// ========================================

export interface PlannerSettings {
  date: string;

  cityId: number;

  areaId: number | null;

  startTime: string | null;

  endTime: string | null;

  people: number;

  totalBudget: number | null;

  mood: PlannerMood | null;

  preferredCategoryIds: number[];

  breakMinutes: number;

  maxActivities: number;
}

// ========================================
// ACTIVITY SELECTION
// ========================================

export interface PlannerSelection {
  eventId: number;

  sessionId: number | null;

  ticketPackageId: number | null;

  quantity: number;

  plannedStart: string | null;

  plannedEnd: string | null;

  isLocked: boolean;

  confirmGroupCoverage: boolean;

  confirmedPeoplePerUnit: number | null;

  confirmVisitorCategory: boolean;

  confirmOpeningHours: boolean;

  confirmedOpeningStart: string | null;

  confirmedOpeningEnd: string | null;

  confirmEstimatedDuration: boolean;

  plannedVisitDurationMinutes?: number | null;

  // Explicit user confirmation of the currently
  // displayed minimum-age requirement.
  //
  // This does not represent verified participant ages.

  confirmRestrictions: boolean;
}

// ========================================
// PLANNER ISSUES
// ========================================

export interface PlannerIssue {
  code: string;

  severity: PlannerIssueSeverity;

  scope: PlannerIssueScope;

  eventId: number | null;

  sessionId: number | null;

  ticketPackageId: number | null;

  limit: number | null;

  actual: number | null;
}

// ========================================
// PACKAGE RESPONSE
// ========================================

// The planner package DTO is different from
// the complete event ticket package response.

export interface PlannerPackageResponse {
  id: number;

  name: string;

  nameAr: string | null;

  nameEn: string | null;

  displayName: string;

  description: string | null;

  descriptionAr: string | null;

  descriptionEn: string | null;

  displayDescription: string | null;

  detailsJson: string | null;

  detailsTranslationsJson: string | null;

  displayDetailsJson: string | null;
  availability?: PackageAvailability;
}

// ========================================
// BOOKING CONFIGURATION
// ========================================

export interface PlannerConfigurationResponse {
  bookingModel: string | null;

  pricingType: string | null;

  durationMinutes: number | null;

  minPeople: number | null;

  maxPeople: number | null;

  peopleIncluded: number | null;

  openingHoursJson: string | null;

  detailsJson: string | null;

  detailsTranslationsJson: string | null;
}

// ========================================
// TIME WINDOW
// ========================================

export interface PlannerTimeWindow {
  start: string;

  end: string;
}

// ========================================
// PLANNED ACTIVITY
// ========================================

export interface PlannerActivityResponse {
  selection: PlannerSelection;

  event: EventResponse;

  session: EventSessionResponse | null;

  package: PlannerPackageResponse | null;

  scheduleType: PlannerScheduleType;

  plannedStart: string;

  plannedEnd: string;

  isEstimatedDuration: boolean;

  unitPrice: number;

  availableQuantity: number;

  totalPrice: number;

  relevance: number;

  reasonCodes: string[];

  issues: PlannerIssue[];
}

// ========================================
// TRAVEL TRANSITION RESPONSE
// ========================================

export interface PlannerTransitionResponse {
  fromEventId: number;

  fromSessionId: number | null;

  toEventId: number;

  toSessionId: number | null;

  travelStatus: PlannerTravelStatus;

  travelMinutes: number | null;

  distanceMeters: number | null;

  safetyMinutes: number | null;

  breakMinutes: number;

  actualGapMinutes: number;

  requiredGapMinutes: number | null;

  extraFreeMinutes: number | null;

  isFeasible: boolean | null;
}

// ========================================
// DAY PLAN RESPONSE
// ========================================

export interface DayPlanResponse {
  status: DayPlanStatus;

  activities: PlannerActivityResponse[];

  unresolvedSelections: PlannerSelection[];

  issues: PlannerIssue[];

  totalPrice: number;

  remainingBudget: number | null;

  score: number;

  isValid: boolean;

  canAddToBasket: boolean;

  alternativeType: PlannerAlternativeType;

  searchLimited: boolean;

  isTimelineValid: boolean;

  isWithinBudget: boolean;

  requiresInput: boolean;

  isBasketCompatible: boolean | null;

  validatedAtUtc: string | null;

  // These properties describe the selection
  // submitted in the server request.
  //
  // The current local selection may differ.

  selectedEventIds: number[];

  selectedTotalPrice: number;

  // ========================================
  // TRAVEL INFORMATION
  // ========================================

  // The complete itinerary is the authoritative
  // chronological travel sequence.

  transitions: PlannerTransitionResponse[];

  // Retained for API compatibility.
  // Purchase selection has no independent route.

  selectedTransitions: PlannerTransitionResponse[];

  isTravelVerified: boolean;

  // Compatibility of the submitted purchase
  // selection with the validated full itinerary.

  isSelectedTimelineValid: boolean | null;

  travelMode: PlannerTransportMode;

  usesLiveTraffic: boolean;

  currency: string;

  timeZone: string;

  isReservation: boolean;
}

// ========================================
// MANUAL PLANNING OPTION
// ========================================

export interface PlannerManualProposalInput {
  sessionId: number;
  ticketPackageId: number | null;
  preferredStart: string | null;
  visitDurationMinutes: number | null;
  confirmVisitorCategory: boolean;
}

export interface PlannerOptionResponse {
  event: EventResponse;

  session: EventSessionResponse | null;

  package: PlannerPackageResponse | null;

  configuration: PlannerConfigurationResponse | null;

  scheduleType: PlannerScheduleType;

  sessionStart: string | null;

  sessionEnd: string | null;

  currency: string;

  unitPrice: number | null;

  availableQuantity: number;

  eligibility: PlannerEligibility;

  suggestedSelection: PlannerSelection | null;

  allowedWindows: PlannerTimeWindow[];

  knownDurationMinutes: number | null;

  suggestedQuantity: number | null;

  isEstimatedDuration: boolean;

  issues: PlannerIssue[];

  requiredInputs: string[];

  requiresTravelValidation: boolean;

  placements: PlannerSelection[];

  proposalVerified: boolean;
}

// ========================================
// PAGINATED OPTIONS
// ========================================

export interface PlannerOptionsResponse {
  hiddenOutsideWindowCount?: number;

  pageUnit: PlannerPageUnit;

  items: PlannerOptionResponse[];

  totalCount: number;

  pageNumber: number;

  pageSize: number;

  totalPages: number;

  draftIssues: PlannerIssue[];

  timeZone: string;
}

// ========================================
// GENERATE REQUEST
// ========================================

export interface GenerateDayPlanRequest {
  settings: PlannerSettings;

  lockedActivities: PlannerSelection[];

  previousActivities: PlannerSelection[];
}

// ========================================
// MANUAL OPTIONS REQUEST
// ========================================

export interface GetDayPlannerOptionsRequest {
  settings: PlannerSettings;

  draftActivities: PlannerSelection[];

  replaceEventId?: number | null;

  eventId?: number | null;

  catalogOnly?: boolean;

  proposal?: PlannerManualProposalInput | null;

  pageNumber?: number;

  pageSize?: number;
}

// ========================================
// VALIDATE REQUEST
// ========================================

export interface ValidateDayPlanRequest {
  settings: PlannerSettings;

  activities: PlannerSelection[];

  // Null or omitted: all activities.
  //
  // Empty array: itinerary-only validation.
  //
  // Explicit IDs: activities requested for purchase.

  selectedEventIds?: number[] | null;
}

// ========================================
// BASKET INTEGRATION
// ========================================

export interface PlannerBasketItemResult {
  selection: PlannerSelection;

  status: 'added' | 'failed' | 'uncertain' | 'notAttempted';

  errorCode?: string;
}

export interface PlannerBasketResult {
  items: PlannerBasketItemResult[];

  addedCount: number;

  failedCount: number;

  uncertainCount: number;

  notAttemptedCount: number;
}
