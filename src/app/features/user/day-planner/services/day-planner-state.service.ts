import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  AuthService,
  SessionChangedError,
  type AuthSessionContext,
} from '../../../auth/services/auth.service';

import { CalendarDateService } from '../../calendar/services/calendar-date.service';

import { LanguageService, type Language } from '../../../../core/services/language.service';

import { createPlannerSettings, getPlannerSelectionKey } from '../constants/day-planner.constants';
import {
  clearPlannerDraft,
  readPlannerBasketJournal,
  readPlannerDraft,
  savePlannerBasketJournal,
  savePlannerDraft,
} from '../helpers/day-planner-storage.helper';

import type {
  DayPlanResponse,
  PlannerActivityResponse,
  PlannerMode,
  PlannerSelection,
  PlannerSettings,
  PlannerStep,
} from '../models/day-planner.model';

// ========================================
// OPERATION TYPES
// ========================================

export type PlannerOperation = 'generate' | 'validate' | 'purchase';

export interface PlannerRequestContext {
  readonly requestId: number;

  readonly revision: number;

  readonly session: AuthSessionContext;

  readonly language: Language;

  readonly languageVersion: number;

  readonly operation: PlannerOperation;
}

export interface PlannerOptionsContext {
  readonly requestId: number;

  readonly revision: number;

  readonly session: AuthSessionContext;

  readonly languageVersion: number;
}

// ========================================
// BASKET RECORD
// ========================================

export interface PlannerBasketRecord {
  readonly key: string;

  readonly selection: PlannerSelection;

  readonly status: 'added' | 'uncertain';
}

@Injectable({
  providedIn: 'root',
})
export class DayPlannerStateService {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly authService = inject(AuthService);

  private readonly calendarDate = inject(CalendarDateService);

  private readonly languageService = inject(LanguageService);

  private readonly destroyRef = inject(DestroyRef);

  // ========================================
  // PLANNER STATE
  // ========================================

  private readonly _settings = signal<PlannerSettings>(
    createPlannerSettings(this.calendarDate.todayKey()),
  );

  private readonly _step = signal<PlannerStep>(1);

  private readonly _mode = signal<PlannerMode>('smart');

  private readonly _draft = signal<PlannerSelection[]>([]);

  private readonly _lastPlan = signal<DayPlanResponse | null>(null);

  private readonly _rejectedGeneration = signal<DayPlanResponse | null>(null);

  private readonly _selectedEventIds = signal<number[]>([]);

  private readonly _responseLanguage = signal<Language | null>(null);

  private readonly _workspaceOpen = signal(false);

  // ========================================
  // AGE REQUIREMENT STATE
  // ========================================

  // Tracks activities whose displayed minimum-age
  // requirement changed in the latest accepted response.
  //
  // Confirmation remains part of the draft selection.

  private readonly _ageRequirementChangedEventIds = signal<number[]>([]);

  // ========================================
  // REVISION STATE
  // ========================================

  // General operation revision.
  // Changes invalidate previous purchase validation.

  private readonly _revision = signal(0);

  // Structural draft revision.
  // Changes invalidate the displayed server snapshot.

  private readonly _draftRevision = signal(0);

  private readonly _planRevision = signal<number | null>(null);

  // Options request revision.
  //
  // Purchase checkboxes and age confirmations
  // do not invalidate the options catalog.

  private readonly _optionsRevision = signal(0);

  private readonly _validatedRevision = signal<number | null>(null);

  // Purchase feedback may remain relevant even when
  // validation was rejected by the server.

  private readonly _purchaseFeedbackRevision = signal<number | null>(null);

  // ========================================
  // OPERATION STATE
  // ========================================

  private readonly _activeOperation = signal<PlannerOperation | null>(null);

  private readonly _optionsLoading = signal(false);

  private requestSequence = 0;

  private optionsSequence = 0;

  private activeRequestId: number | null = null;

  private activeOptionsId: number | null = null;

  // ========================================
  // AUTHENTICATION SESSION
  // ========================================

  private stateSession = this.authService.getSessionContext();

  // ========================================
  // BASKET TRACKING
  // ========================================

  private readonly _basketRecords = signal<PlannerBasketRecord[]>([]);
  private readonly _basketJournalAvailable = signal(true);
  private readonly _draftStorageUnavailable = signal(false);
  private readonly _savedDraftDiscarded = signal(false);

  private readonly authorizedPurchaseItems = new Map<string, PlannerSelection>();

  private inFlightBasketKey: string | null = null;

  // ========================================
  // PUBLIC STATE
  // ========================================

  readonly settings = this._settings.asReadonly();

  readonly step = this._step.asReadonly();

  readonly mode = this._mode.asReadonly();

  readonly draft = this._draft.asReadonly();

  readonly lastPlan = this._lastPlan.asReadonly();

  readonly rejectedGeneration = this._rejectedGeneration.asReadonly();

  readonly selectedEventIds = this._selectedEventIds.asReadonly();

  readonly ageRequirementChangedEventIds = this._ageRequirementChangedEventIds.asReadonly();

  readonly revision = this._revision.asReadonly();

  readonly draftRevision = this._draftRevision.asReadonly();

  readonly optionsRevision = this._optionsRevision.asReadonly();

  readonly responseLanguage = this._responseLanguage.asReadonly();

  readonly activeOperation = this._activeOperation.asReadonly();

  readonly optionsLoading = this._optionsLoading.asReadonly();

  readonly basketRecords = this._basketRecords.asReadonly();
  readonly basketJournalAvailable = this._basketJournalAvailable.asReadonly();
  readonly draftStorageUnavailable = this._draftStorageUnavailable.asReadonly();
  readonly savedDraftDiscarded = this._savedDraftDiscarded.asReadonly();

  readonly workspaceOpen = this._workspaceOpen.asReadonly();

  // ========================================
  // DERIVED OPERATION STATE
  // ========================================

  readonly busy = computed(() => this._activeOperation() !== null);

  readonly isGenerating = computed(() => this._activeOperation() === 'generate');

  readonly isValidating = computed(() => this._activeOperation() === 'validate');

  readonly isPurchasing = computed(() => this._activeOperation() === 'purchase');

  // ========================================
  // DERIVED DRAFT STATE
  // ========================================

  readonly hasDraft = computed(() => this._draft().length > 0);

  readonly lockedActivities = computed(() => this._draft().filter((activity) => activity.isLocked));

  readonly selectedActivities = computed(() => {
    const selectedIds = new Set(this._selectedEventIds());

    return this._draft().filter((activity) => selectedIds.has(activity.eventId));
  });

  // ========================================
  // SERVER RESPONSE FRESHNESS
  // ========================================

  readonly hasCurrentPlan = computed(
    () => this._lastPlan() !== null && this._planRevision() === this._draftRevision(),
  );

  readonly plan = computed(() => (this.hasCurrentPlan() ? this._lastPlan() : null));

  readonly isPlanStale = computed(() => this._lastPlan() !== null && !this.hasCurrentPlan());

  readonly isResponseLanguageCurrent = computed(
    () => this._responseLanguage() === this.languageService.language(),
  );

  // ========================================
  // RESOLVED PURCHASE SELECTION
  // ========================================

  readonly hasResolvedPurchaseSelection = computed(() => {
    const plan = this.plan();

    const selected = this.selectedActivities();

    if (!plan || selected.length === 0) {
      return false;
    }

    return selected.every((selection) =>
      plan.activities.some((activity) => this.samePlanningSelection(activity.selection, selection)),
    );
  });

  // ========================================
  // DERIVED AGE REQUIREMENTS
  // ========================================

  readonly pendingAgeConfirmationEventIds = computed(() => {
    const plan = this.plan();

    if (!plan) {
      return [];
    }

    const draft = this._draft();

    return plan.activities
      .filter((activity) => {
        const minimumAge = this.getMinimumAge(activity);

        if (minimumAge === null) {
          return false;
        }

        const selection = draft.find((item) =>
          this.samePlanningSelection(item, activity.selection),
        );

        return selection !== undefined && !selection.confirmRestrictions;
      })
      .map((activity) => activity.selection.eventId);
  });

  readonly selectedPendingAgeConfirmationEventIds = computed(() => {
    const selectedIds = new Set(this._selectedEventIds());

    return this.pendingAgeConfirmationEventIds().filter((eventId) => selectedIds.has(eventId));
  });

  readonly hasPendingPurchaseAgeConfirmation = computed(
    () => this.selectedPendingAgeConfirmationEventIds().length > 0,
  );

  // ========================================
  // DERIVED BASKET STATE
  // ========================================

  readonly alreadyAddedKeys = computed(() =>
    this._basketRecords()
      .filter((record) => record.status === 'added')
      .map((record) => record.key),
  );

  readonly uncertainKeys = computed(() =>
    this._basketRecords()
      .filter((record) => record.status === 'uncertain')
      .map((record) => record.key),
  );

  readonly alreadyAddedEventIds = computed(() => {
    const keys = new Set(this.alreadyAddedKeys());

    return this._draft()
      .filter((activity) => keys.has(getPlannerSelectionKey(activity)))
      .map((activity) => activity.eventId);
  });

  readonly uncertainEventIds = computed(() => {
    const keys = new Set(this.uncertainKeys());

    return this._draft()
      .filter((activity) => keys.has(getPlannerSelectionKey(activity)))
      .map((activity) => activity.eventId);
  });

  // ========================================
  // VALIDATION STATE
  // ========================================

  readonly hasCurrentValidation = computed(
    () =>
      this.hasCurrentPlan() &&
      this._validatedRevision() !== null &&
      this._validatedRevision() === this._revision(),
  );

  readonly hasCurrentPurchaseFeedback = computed(
    () =>
      this.hasCurrentPlan() &&
      this._purchaseFeedbackRevision() !== null &&
      this._purchaseFeedbackRevision() === this._revision(),
  );

  // Indicates that the user can initiate fresh
  // validation and purchase.
  //
  // This is not authorization to mutate the basket.

  readonly canStartPurchase = computed(
    () =>
      this._basketJournalAvailable() &&
      !this.busy() &&
      this.hasCurrentPlan() &&
      this.plan()?.isTimelineValid === true &&
      this.plan()?.isTravelVerified === true &&
      this.plan()?.unresolvedSelections.length === 0 &&
      this.hasResolvedPurchaseSelection() &&
      !this.hasPendingPurchaseAgeConfirmation() &&
      this.selectedActivities().length > 0,
  );

  // A successful server response alone is insufficient.
  //
  // The response must still match the current revision
  // and the explicit purchase selection.

  readonly canAddToBasket = computed(
    () =>
      this._basketJournalAvailable() &&
      this.hasCurrentValidation() &&
      this.plan()?.canAddToBasket === true &&
      this.hasResolvedPurchaseSelection() &&
      !this.hasPendingPurchaseAgeConfirmation() &&
      this.selectedActivities().length > 0 &&
      !this.busy(),
  );

  // ========================================
  // INITIALIZATION
  // ========================================

  constructor() {
    this.restorePersistentState();

    this.authService.sessionChanges$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.synchronizeSession();
    });
  }

  // ========================================
  // SESSION SYNCHRONIZATION
  // ========================================

  synchronizeSession(): void {
    const session = this.authService.getSessionContext();

    const changed =
      this.stateSession.version !== session.version ||
      this.stateSession.userId !== session.userId ||
      this.stateSession.sessionId !== session.sessionId;

    if (changed) {
      this.stateSession = session;

      this.resetState(true);
      this.restorePersistentState();
    }
  }

  // ========================================
  // PERSISTENT DRAFT AND MUTATION RECOVERY
  // ========================================

  private restorePersistentState(): void {
    this._draftStorageUnavailable.set(false);
    this._savedDraftDiscarded.set(false);
    this._basketJournalAvailable.set(true);

    const userId = this.stateSession.userId;
    if (userId === null || !this.isSameSession(this.stateSession)) return;

    const journal = readPlannerBasketJournal(userId);
    this._basketJournalAvailable.set(journal !== null);
    this._basketRecords.set(journal ?? []);

    const restored = readPlannerDraft(userId, (settings) => this.isCurrentDraftWindow(settings));
    this._draftStorageUnavailable.set(restored.status === 'unavailable');
    this._savedDraftDiscarded.set(restored.status === 'discarded');

    if (restored.status !== 'restored') return;

    this._settings.set(restored.draft.settings);
    this._draft.set(restored.draft.activities);
    this._workspaceOpen.set(true);
    this._step.set(4);

    // No server snapshot, validation, selection or authorization is restored.
    // The page must validate the recovered itinerary before it can be used.
    this.invalidateDraft();
  }

  private isCurrentDraftWindow(settings: PlannerSettings): boolean {
    const start = this.calendarDate.parse(`${settings.date}T${settings.startTime}`);
    const end = this.calendarDate.parse(`${settings.date}T${settings.endTime}`);
    return (
      settings.date >= this.calendarDate.todayKey() &&
      start !== null &&
      end !== null &&
      start.dateKey === settings.date &&
      end.dateKey === settings.date &&
      end.timestamp > start.timestamp &&
      end.timestamp > Date.now()
    );
  }

  private persistDraft(): void {
    const userId = this.stateSession.userId;
    if (userId === null || !this.isSameSession(this.stateSession)) return;

    this._draftStorageUnavailable.set(!savePlannerDraft(userId, this._settings(), this._draft()));
    this._savedDraftDiscarded.set(false);
  }

  // ========================================
  // UPDATE SETTINGS
  // ========================================

  updateSettings(changes: Partial<PlannerSettings>): void {
    this.ensureSession();

    if (this.busy()) {
      return;
    }

    const current = this._settings();

    const next: PlannerSettings = {
      ...current,
      ...structuredClone(changes),
    };

    // An area belongs to a specific city.

    if (next.cityId !== current.cityId) {
      next.areaId = null;
    }

    if (JSON.stringify(current) === JSON.stringify(next)) {
      return;
    }

    const dateChanged = next.date !== current.date;

    const locationChanged = next.cityId !== current.cityId || next.areaId !== current.areaId;

    const peopleChanged = next.people !== current.people;

    const timeWindowChanged =
      next.startTime !== current.startTime || next.endTime !== current.endTime;

    this._settings.set(next);

    // Retain the itinerary so the user can repair
    // invalid activities rather than losing the draft.

    if (dateChanged || locationChanged || peopleChanged || timeWindowChanged) {
      this._draft.update((activities) =>
        activities.map((activity) => {
          const updated = {
            ...activity,
          };

          // Time confirmations cannot be transferred
          // to an incompatible planning context.

          if (dateChanged || locationChanged || timeWindowChanged) {
            updated.confirmOpeningHours = false;

            updated.confirmedOpeningStart = null;

            updated.confirmedOpeningEnd = null;

            updated.confirmEstimatedDuration = false;
          }

          // Group eligibility must be reconfirmed
          // when its underlying context changes.

          if (peopleChanged || dateChanged || locationChanged) {
            updated.confirmGroupCoverage = false;

            updated.confirmedPeoplePerUnit = null;

            updated.confirmVisitorCategory = false;
          }

          // Do not transfer age confirmation to
          // a substantially changed planning context.

          updated.confirmRestrictions = false;

          return updated;
        }),
      );

      // Existing activities remain in the draft,
      // but the previous purchase selection is no
      // longer an exact reviewed choice.

      this._selectedEventIds.set([]);

      this._ageRequirementChangedEventIds.set([]);
    }

    this.invalidateDraft();
    this.persistDraft();
  }

  // ========================================
  // WIZARD NAVIGATION
  // ========================================

  setStep(step: PlannerStep): void {
    this.ensureSession();

    if (!this.busy()) {
      this._step.set(step);
    }
  }

  setMode(mode: PlannerMode): void {
    this.ensureSession();

    if (!this.busy()) {
      this._mode.set(mode);
    }
  }

  setWorkspaceOpen(value: boolean): void {
    this.ensureSession();

    if (!this.busy()) {
      this._workspaceOpen.set(value);
    }
  }

  // ========================================
  // REPLACE DRAFT
  // ========================================

  replaceDraft(activities: PlannerSelection[]): void {
    this.ensureSession();

    if (this.busy()) {
      return;
    }

    const previous = this._draft();

    const next = activities.map((activity) => {
      const existing = previous.find((item) => this.samePlanningSelection(item, activity));

      return {
        ...activity,

        // A generic draft replacement must not
        // introduce a new age confirmation.

        confirmRestrictions: activity.confirmRestrictions && existing?.confirmRestrictions === true,
      };
    });

    this.applyDraft(next);

    this.invalidateDraft();
  }

  // ========================================
  // INTERNAL DRAFT UPDATE
  // ========================================

  private applyDraft(activities: PlannerSelection[]): void {
    const previous = this._draft();

    const selectedIds = new Set(this._selectedEventIds());

    const snapshot = structuredClone(activities);

    // Preserve only exact, previously selected
    // planning choices.
    //
    // New activities are never selected automatically.
    // Lock and age confirmation are independent of
    // purchase selection identity.

    const nextSelection = snapshot
      .filter((activity) => {
        if (!selectedIds.has(activity.eventId)) {
          return false;
        }

        return previous.some((item) => this.samePlanningSelection(item, activity));
      })
      .map((activity) => activity.eventId);

    this._draft.set(snapshot);

    this.setPurchaseSelectionInternal(nextSelection);

    const remainingIds = new Set(snapshot.map((activity) => activity.eventId));

    this._ageRequirementChangedEventIds.update((ids) =>
      ids.filter((eventId) => remainingIds.has(eventId)),
    );
    this.persistDraft();
  }

  // ========================================
  // LOCK / UNLOCK ACTIVITY
  // ========================================

  toggleLock(eventId: number): void {
    this.ensureSession();

    if (this.busy()) {
      return;
    }

    const current = this._draft().find((activity) => activity.eventId === eventId);

    if (!current) {
      return;
    }

    const isLocked = !current.isLocked;

    this._draft.update((activities) =>
      activities.map((activity) =>
        activity.eventId === eventId
          ? {
              ...activity,
              isLocked,
            }
          : activity,
      ),
    );

    // Lock changes do not affect price or travel.
    //
    // Preserve the server snapshot while keeping
    // its lock metadata synchronized.

    const plan = this._lastPlan();

    if (plan) {
      const updateLock = (selection: PlannerSelection): PlannerSelection =>
        selection.eventId === eventId
          ? {
              ...selection,
              isLocked,
            }
          : selection;

      this._lastPlan.set({
        ...plan,

        activities: plan.activities.map((activity) => ({
          ...activity,

          selection: updateLock(activity.selection),
        })),

        unresolvedSelections: plan.unresolvedSelections.map(updateLock),
      });
    }

    this._rejectedGeneration.set(null);

    // Lock changes may affect edit and replacement
    // eligibility, so existing options are invalidated.

    this.invalidateOptions();

    this.invalidateValidation();
    this.persistDraft();
  }

  // ========================================
  // DIRECT AGE CONFIRMATION
  // ========================================

  setAgeConfirmation(eventId: number, confirmed: boolean): void {
    this.ensureSession();

    if (this.busy()) {
      return;
    }

    const plan = this.plan();

    if (!plan) {
      return;
    }

    const selection = this._draft().find((activity) => activity.eventId === eventId);

    if (!selection) {
      return;
    }

    const activity = plan.activities.find((item) =>
      this.samePlanningSelection(item.selection, selection),
    );

    // Never confirm a requirement for an unknown
    // or stale activity.

    if (!activity || this.getMinimumAge(activity) === null) {
      return;
    }

    if (selection.confirmRestrictions === confirmed) {
      return;
    }

    // Age confirmation is independent of locking.
    //
    // A locked activity may still be confirmed or
    // unconfirmed directly from its activity card.

    this._draft.update((activities) =>
      activities.map((item) =>
        item.eventId === eventId
          ? {
              ...item,

              confirmRestrictions: confirmed,
            }
          : item,
      ),
    );

    if (confirmed) {
      this._ageRequirementChangedEventIds.update((ids) => ids.filter((id) => id !== eventId));
    }

    // Do not invalidate the itinerary snapshot.
    // Do not invalidate the options catalog.
    // Do not trigger validation or Maps requests.
    //
    // Only the previous purchase authorization
    // and purchase feedback become stale.

    this.invalidateValidation();
  }

  // ========================================
  // PURCHASE SELECTION
  // ========================================

  setPurchaseSelection(eventIds: number[]): void {
    this.ensureSession();

    if (this.busy()) {
      return;
    }

    const previous = this._selectedEventIds();

    this.setPurchaseSelectionInternal(eventIds);

    if (!this.sameIds(previous, this._selectedEventIds())) {
      // Purchase selection is a local interaction.
      //
      // It does not change itinerary activities,
      // prices, timing or travel transitions.

      this.invalidateValidation();
    }
  }

  togglePurchaseSelection(eventId: number): void {
    this.ensureSession();

    if (this.busy()) {
      return;
    }

    const current = this._selectedEventIds();

    this.setPurchaseSelection(
      current.includes(eventId) ? current.filter((id) => id !== eventId) : [...current, eventId],
    );
  }

  private setPurchaseSelectionInternal(eventIds: number[]): void {
    const allowed = new Set(
      this._draft()
        .filter((activity) => !this.isBasketBlocked(activity))
        .map((activity) => activity.eventId),
    );

    this._selectedEventIds.set([...new Set(eventIds)].filter((id) => allowed.has(id)));
  }

  isBasketBlocked(selection: PlannerSelection): boolean {
    const key = getPlannerSelectionKey(selection);

    return this._basketRecords().some((record) => record.key === key);
  }

  // ========================================
  // BEGIN EXCLUSIVE OPERATION
  // ========================================

  beginRequest(operation: PlannerOperation): PlannerRequestContext {
    this.ensureSession();

    if (this.busy()) {
      throw new Error('A planner operation is already running.');
    }

    if (operation === 'purchase' && !this.canStartPurchase()) {
      throw new Error('The purchase selection is not ready for validation.');
    }

    this.cancelOptionsRequest();

    const context: PlannerRequestContext = {
      requestId: ++this.requestSequence,

      revision: this._revision(),

      session: this.authService.getSessionContext(),

      language: this.languageService.language(),

      languageVersion: this.languageService.languageVersion(),

      operation,
    };

    this.activeRequestId = context.requestId;

    this._activeOperation.set(operation);

    this._validatedRevision.set(null);

    this._purchaseFeedbackRevision.set(null);

    this._rejectedGeneration.set(null);

    this.authorizedPurchaseItems.clear();

    this.inFlightBasketKey = null;

    return context;
  }

  // ========================================
  // REQUEST IDENTITY
  // ========================================

  isActiveRequest(context: PlannerRequestContext): boolean {
    return (
      this.activeRequestId === context.requestId &&
      this._activeOperation() === context.operation &&
      this.isSameSession(context.session)
    );
  }

  isCurrentRequest(context: PlannerRequestContext): boolean {
    return this.isActiveRequest(context) && this._revision() === context.revision;
  }

  // ========================================
  // ACCEPT SERVER PLAN
  // ========================================

  acceptPlan(response: DayPlanResponse, context: PlannerRequestContext): boolean {
    if (!this.isCurrentRequest(context)) {
      return false;
    }

    // Failed regeneration must not replace
    // the previous draft with only the locked
    // activities returned by the API.

    if (context.operation === 'generate' && response.status === 'InvalidLockedActivities') {
      this._rejectedGeneration.set(structuredClone(response));

      this._validatedRevision.set(null);

      this._purchaseFeedbackRevision.set(null);

      return false;
    }

    // Capture the user's explicit choice before
    // adopting the new server response.

    const requestedSelections = structuredClone(this.selectedActivities());

    const requestedIds = [...this._selectedEventIds()];

    // ========================================
    // AGE REQUIREMENT RECONCILIATION
    // ========================================

    const reconciled = this.reconcileResponseSelections(response, context.operation === 'generate');

    const changedAgeIds = new Set(reconciled.changedAgeEventIds);

    const selectedAgeRequirementChanged = requestedIds.some((eventId) =>
      changedAgeIds.has(eventId),
    );

    // Adopt the latest prices, metadata and travel
    // information even when purchase is rejected.
    //
    // Preserve the server response as a snapshot.
    // The local draft owns the current confirmations.

    this.applyDraft(reconciled.selections);

    this._ageRequirementChangedEventIds.set(reconciled.changedAgeEventIds);

    this._lastPlan.set(structuredClone(response));

    this._responseLanguage.set(context.language);

    this._draftRevision.update((value) => value + 1);

    this._planRevision.set(this._draftRevision());

    this.invalidateOptions();

    this.invalidateValidation();

    // Generated plans are not authorized for purchase.

    if (context.operation === 'generate') {
      return true;
    }

    // ========================================
    // VERIFY PURCHASE SELECTION
    // ========================================

    const responseIds = response.selectedEventIds;

    const selectionMatches = this.sameIds(requestedIds, responseIds);

    const selected = new Set(responseIds);

    const returnedSelections = response.activities
      .map((activity) => activity.selection)
      .filter((activity) => selected.has(activity.eventId));

    const resolvedKeys = new Set(
      returnedSelections.map((activity) => getPlannerSelectionKey(activity)),
    );

    const selectionsResolved =
      returnedSelections.length === requestedSelections.length &&
      resolvedKeys.size === returnedSelections.length &&
      requestedSelections.every((requested) =>
        returnedSelections.some((returned) => this.sameSelection(requested, returned)),
      );

    // Never adopt purchase selections directly from
    // the server.
    //
    // applyDraft has already retained only exact,
    // explicit, previously selected activities.

    const currentSelectionMatches = this.sameIds(requestedIds, this._selectedEventIds());

    const currentSelections = this.selectedActivities();

    const currentSelectionsMatch =
      currentSelections.length === requestedSelections.length &&
      requestedSelections.every((requested) =>
        currentSelections.some((current) => this.sameSelection(requested, current)),
      );

    // ========================================
    // PURCHASE FEEDBACK FRESHNESS
    // ========================================

    if (
      selectionMatches &&
      selectionsResolved &&
      currentSelectionMatches &&
      currentSelectionsMatch &&
      !selectedAgeRequirementChanged
    ) {
      this._purchaseFeedbackRevision.set(this._revision());
    }

    // ========================================
    // FINAL PURCHASE AUTHORIZATION
    // ========================================

    const validationAccepted =
      selectionMatches &&
      selectionsResolved &&
      currentSelectionMatches &&
      currentSelectionsMatch &&
      !selectedAgeRequirementChanged &&
      !this.hasPendingPurchaseAgeConfirmation() &&
      response.unresolvedSelections.length === 0 &&
      response.status === 'Validated' &&
      response.canAddToBasket &&
      response.isTimelineValid &&
      response.isTravelVerified &&
      response.isWithinBudget &&
      response.isSelectedTimelineValid === true &&
      response.isBasketCompatible === true &&
      responseIds.length > 0;

    if (!validationAccepted) {
      // The response was adopted for presentation,
      // but no purchase authorization is granted.

      return true;
    }

    this._validatedRevision.set(this._revision());

    // Only a dedicated purchase operation can
    // authorize actual basket mutations.

    if (context.operation === 'purchase') {
      for (const selection of returnedSelections) {
        this.authorizedPurchaseItems.set(
          getPlannerSelectionKey(selection),

          structuredClone(selection),
        );
      }
    }

    return true;
  }

  // ========================================
  // ACCEPT VALIDATED MANUAL EDIT
  // ========================================

  acceptManualEdit(
    response: DayPlanResponse,
    context: PlannerRequestContext,
    expectedDraft: PlannerSelection[],
    editedEventId: number,
  ): boolean {
    if (context.operation !== 'validate' || !this.isCurrentRequest(context)) {
      return false;
    }

    const resolved = response.activities.map((activity) => activity.selection);

    const returnedDraft = [...resolved, ...response.unresolvedSelections];

    // Ensure the server returned the submitted
    // draft without replacing its booking inputs.

    if (
      returnedDraft.length !== expectedDraft.length ||
      !this.sameIds(
        returnedDraft.map((item) => item.eventId),

        expectedDraft.map((item) => item.eventId),
      ) ||
      !expectedDraft.every((expected) =>
        returnedDraft.some((returned) => this.sameSelection(expected, returned)),
      )
    ) {
      return false;
    }

    // Preserve locked selections independently of the editor's guard.
    if (
      !this._draft()
        .filter((item) => item.isLocked)
        .every((locked) => expectedDraft.some((item) => this.sameSelection(locked, item)))
    ) {
      return false;
    }

    // A valid itinerary cannot be degraded by a proposed edit. An already
    // invalid itinerary may only be repaired without adding a new problem.
    // Soft manual budget warnings are not timeline failures.
    const complete =
      response.isTimelineValid &&
      response.isTravelVerified &&
      response.unresolvedSelections.length === 0;
    if (!complete && !this.isSafeManualRepair(response, expectedDraft, editedEventId)) {
      return false;
    }

    // The edited activity must be resolved.

    const editedActivity = response.activities.find(
      (activity) => activity.selection.eventId === editedEventId,
    );

    if (!editedActivity) {
      return false;
    }

    // Reject actual errors affecting the edited
    // activity or the complete draft.
    //
    // Age confirmation is purchase-only once the
    // activity has been successfully resolved.
    //
    // Other required planning inputs must still
    // be satisfied.

    const hasBlockingIssue = response.issues.some((issue) => {
      const affectsEditedActivity = issue.eventId === editedEventId || issue.eventId === null;

      if (!affectsEditedActivity) {
        return false;
      }

      if (issue.scope === 'Search' || issue.scope === 'Purchase') {
        return false;
      }

      if (issue.severity === 'Error') {
        return true;
      }

      if (issue.severity !== 'RequiresInput') {
        return false;
      }

      const isAgeRequirement =
        issue.code === 'DayPlanner.AgeConfirmationRequired' && issue.eventId === editedEventId;

      return !isAgeRequirement;
    });

    if (hasBlockingIssue) {
      return false;
    }

    // An incomplete repair remains visibly invalid and never authorizes
    // basket mutation. Its unrelated unresolved selections are retained.
    const reconciled = this.reconcileResponseSelections(response, false);

    this.applyDraft(reconciled.selections);

    this._ageRequirementChangedEventIds.set(reconciled.changedAgeEventIds);

    this._lastPlan.set(structuredClone(response));

    this._responseLanguage.set(context.language);

    this._draftRevision.update((value) => value + 1);

    this._planRevision.set(this._draftRevision());

    this._rejectedGeneration.set(null);

    this.invalidateOptions();

    // An accepted manual edit does not authorize
    // any basket mutation.

    this.invalidateValidation();

    return true;
  }

  // ========================================
  // CONSERVATIVE REPAIR OF AN INVALID DRAFT
  // ========================================

  private isSafeManualRepair(
    response: DayPlanResponse,
    expectedDraft: PlannerSelection[],
    editedEventId: number,
  ): boolean {
    const previous = this.plan();

    if (
      !previous ||
      (previous.isTimelineValid &&
        previous.isTravelVerified &&
        previous.unresolvedSelections.length === 0) ||
      expectedDraft.length !== this._draft().length
    ) {
      return false;
    }

    // An incomplete repair is never a purchase-ready or fully verified plan.
    if (
      response.canAddToBasket ||
      response.isValid ||
      (response.unresolvedSelections.length > 0 &&
        (response.isTimelineValid || response.isTravelVerified))
    ) {
      return false;
    }

    const currentDraft = this._draft();
    const preserved = expectedDraft.filter((item) => item.eventId !== editedEventId);
    const replaced = currentDraft.filter(
      (item) => !preserved.some((other) => this.sameSelection(item, other)),
    );

    if (
      replaced.length !== 1 ||
      replaced[0].isLocked ||
      preserved.length !== currentDraft.length - 1 ||
      !preserved.every((item) => currentDraft.some((old) => this.sameSelection(old, item)))
    ) {
      return false;
    }

    // When unresolved selections remain, repair exactly one previously
    // unresolved activity. Refreshing travel evidence alone is not progress.
    if (
      response.unresolvedSelections.length > 0 &&
      (response.unresolvedSelections.length >= previous.unresolvedSelections.length ||
        !previous.unresolvedSelections.some(
          (old) =>
            this.samePlanningSelection(old, replaced[0]) && old.isLocked === replaced[0].isLocked,
        ))
    ) {
      return false;
    }

    const blocking = (issue: DayPlanResponse['issues'][number]) =>
      issue.scope === 'Plan' &&
      (issue.severity === 'Error' ||
        (issue.severity === 'RequiresInput' &&
          issue.code !== 'DayPlanner.AgeConfirmationRequired'));
    const oldIssues = previous.issues.filter(blocking);
    const newIssues = response.issues.filter(blocking);
    const oldTransitions = previous.transitions.filter(
      (item) => item.isFeasible !== true || item.travelStatus !== 'Success',
    );
    const newTransitions = response.transitions.filter(
      (item) => item.isFeasible !== true || item.travelStatus !== 'Success',
    );

    // Every unresolved selection and failing edge must predate the edit.
    // No newly affected neighbor or changed failure is silently accepted.
    // The prior response may contain age consent which was cleared when
    // its activity became unresolved. Never restore that consent.
    if (
      !response.unresolvedSelections.every(
        (item) =>
          item.eventId !== editedEventId &&
          previous.unresolvedSelections.some(
            (old) => this.samePlanningSelection(old, item) && old.isLocked === item.isLocked,
          ) &&
          currentDraft.some((old) => this.sameSelection(old, item)),
      ) ||
      !newIssues.every(
        (issue) =>
          issue.eventId !== editedEventId &&
          oldIssues.some(
            (old) =>
              old.code === issue.code &&
              old.eventId === issue.eventId &&
              old.sessionId === issue.sessionId &&
              old.ticketPackageId === issue.ticketPackageId &&
              old.severity === issue.severity &&
              old.limit === issue.limit &&
              old.actual === issue.actual,
          ),
      ) ||
      !newTransitions.every(
        (item) =>
          item.fromEventId !== editedEventId &&
          item.toEventId !== editedEventId &&
          oldTransitions.some(
            (old) =>
              old.fromEventId === item.fromEventId &&
              old.toEventId === item.toEventId &&
              old.fromSessionId === item.fromSessionId &&
              old.toSessionId === item.toSessionId &&
              old.travelStatus === item.travelStatus &&
              old.isFeasible === item.isFeasible &&
              old.actualGapMinutes === item.actualGapMinutes &&
              old.requiredGapMinutes === item.requiredGapMinutes,
          ),
      )
    ) {
      return false;
    }

    return (
      response.unresolvedSelections.length < previous.unresolvedSelections.length ||
      newIssues.length < oldIssues.length ||
      newTransitions.length < oldTransitions.length
    );
  }

  // ========================================
  // RESPONSE AGE RECONCILIATION
  // ========================================

  private reconcileResponseSelections(
    response: DayPlanResponse,

    preserveGeneratedConfirmation: boolean,
  ): {
    selections: PlannerSelection[];

    changedAgeEventIds: number[];
  } {
    const previousDraft = this._draft();

    const previousActivities = this._lastPlan()?.activities ?? [];

    const changedAgeEventIds = new Set<number>();

    const resolved = response.activities.map((activity) => {
      const returned = activity.selection;

      const key = getPlannerSelectionKey(returned);

      const previousActivity = previousActivities.find(
        (item) => getPlannerSelectionKey(item.selection) === key,
      );

      const previousSelection = previousDraft.find((item) =>
        this.samePlanningSelection(item, returned),
      );

      const minimumAge = this.getMinimumAge(activity);

      const previousMinimumAge = previousActivity ? this.getMinimumAge(previousActivity) : null;

      const ageRequirementChanged =
        previousActivity !== undefined && previousMinimumAge !== minimumAge;

      if (ageRequirementChanged) {
        changedAgeEventIds.add(returned.eventId);
      }

      // A confirmation must belong to the same
      // reviewed activity and requirement.
      //
      // A server response must never introduce
      // a new user confirmation.

      const preserveConfirmation =
        previousActivity !== undefined &&
        previousSelection !== undefined &&
        previousSelection.confirmRestrictions &&
        minimumAge !== null &&
        !ageRequirementChanged &&
        (preserveGeneratedConfirmation || returned.confirmRestrictions);

      return {
        ...returned,

        confirmRestrictions: preserveConfirmation,
      };
    });

    // An unresolved activity has no current
    // verified display metadata.
    //
    // Do not retain age consent for an unresolved
    // selection whose requirement cannot be reviewed.

    const unresolved = response.unresolvedSelections.map((selection) => ({
      ...selection,

      confirmRestrictions: false,
    }));

    return {
      selections: [...resolved, ...unresolved],

      changedAgeEventIds: [...changedAgeEventIds],
    };
  }

  // ========================================
  // MINIMUM AGE
  // ========================================

  private getMinimumAge(activity: PlannerActivityResponse): number | null {
    const age = activity.event.minimumAge;

    return typeof age === 'number' && Number.isFinite(age) && age > 0 ? age : null;
  }

  // ========================================
  // FINISH EXCLUSIVE OPERATION
  // ========================================

  finishRequest(context: PlannerRequestContext): void {
    // An old request must not clear the state
    // of a newer operation.

    if (this.activeRequestId !== context.requestId) {
      return;
    }

    this.activeRequestId = null;

    this._activeOperation.set(null);

    this.authorizedPurchaseItems.clear();

    // An interrupted basket request retains
    // its uncertain record until reconciliation.

    this.inFlightBasketKey = null;

    if (context.operation === 'purchase') {
      this._validatedRevision.set(null);
    }
  }

  // ========================================
  // BEGIN OPTIONS REQUEST
  // ========================================

  beginOptionsRequest(): PlannerOptionsContext {
    this.ensureSession();

    if (this.busy()) {
      throw new Error('Cannot browse options during a planner operation.');
    }

    const context: PlannerOptionsContext = {
      requestId: ++this.optionsSequence,

      // Options are tied to structural planning
      // changes rather than purchase interactions.

      revision: this._optionsRevision(),

      session: this.authService.getSessionContext(),

      languageVersion: this.languageService.languageVersion(),
    };

    this.activeOptionsId = context.requestId;

    this._optionsLoading.set(true);

    return context;
  }

  // ========================================
  // OPTIONS RESPONSE VALIDATION
  // ========================================

  isCurrentOptionsRequest(context: PlannerOptionsContext): boolean {
    return (
      this.activeOptionsId === context.requestId &&
      this._optionsRevision() === context.revision &&
      this.languageService.languageVersion() === context.languageVersion &&
      this.isSameSession(context.session) &&
      !this.busy()
    );
  }

  finishOptionsRequest(context: PlannerOptionsContext): void {
    if (this.activeOptionsId !== context.requestId) {
      return;
    }

    this.activeOptionsId = null;

    this._optionsLoading.set(false);
  }

  cancelOptionsRequest(): void {
    this.activeOptionsId = null;

    ++this.optionsSequence;

    this._optionsLoading.set(false);
  }

  // ========================================
  // AUTHORIZE SINGLE BASKET MUTATION
  // ========================================

  beginBasketItem(selection: PlannerSelection, context: PlannerRequestContext): boolean {
    if (
      context.operation !== 'purchase' ||
      !this.isActiveRequest(context) ||
      this.inFlightBasketKey !== null
    ) {
      return false;
    }

    const key = getPlannerSelectionKey(selection);

    const authorized = this.authorizedPurchaseItems.get(key);

    const current = this._draft().find((activity) => this.sameSelection(activity, selection));

    if (
      !authorized ||
      !current ||
      !this.sameSelection(authorized, selection) ||
      this.isBasketBlocked(selection) ||
      !this._selectedEventIds().includes(selection.eventId)
    ) {
      return false;
    }

    // Durably record uncertainty BEFORE consuming authorization and
    // dispatching the HTTP mutation. A storage failure stops the mutation.
    if (!this.updateBasketRecord(selection, 'uncertain', true)) {
      this.authorizedPurchaseItems.clear();
      this.setPurchaseSelectionInternal(this._selectedEventIds());
      this.invalidateValidation();
      return false;
    }

    this.authorizedPurchaseItems.delete(key);
    this.inFlightBasketKey = key;

    this.setPurchaseSelectionInternal(this._selectedEventIds());

    // Invalidate public validation state without
    // discarding the remaining single-use tokens
    // belonging to this active purchase operation.

    this.invalidateValidation();

    return true;
  }

  // ========================================
  // COMPLETE SINGLE BASKET MUTATION
  // ========================================

  completeBasketItem(
    selection: PlannerSelection,

    outcome: 'added' | 'failed' | 'uncertain',

    context: PlannerRequestContext,
  ): void {
    if (context.operation !== 'purchase' || !this.isActiveRequest(context)) {
      return;
    }

    const key = getPlannerSelectionKey(selection);

    if (this.inFlightBasketKey !== key) {
      return;
    }

    this.inFlightBasketKey = null;

    if (outcome === 'added') {
      this.updateBasketRecord(selection, 'added');
    } else if (outcome === 'failed') {
      // Restore only the user's previously
      // authorized purchase selection.
      //
      // This is not automatic selection of a
      // newly planned activity.

      const cleared = this.updateBasketRecord(selection, null);

      const current = this._draft().find((activity) => this.sameSelection(activity, selection));

      if (cleared && current) {
        this.setPurchaseSelectionInternal([...this._selectedEventIds(), current.eventId]);
      }
    } else {
      // An uncertain mutation must not be
      // automatically retried.

      this.updateBasketRecord(selection, 'uncertain');

      // Stop the remaining purchase sequence
      // until the basket has been reconciled.

      this.authorizedPurchaseItems.clear();
    }

    this.setPurchaseSelectionInternal(this._selectedEventIds());

    this.invalidateValidation();
  }

  // ========================================
  // STORE BASKET RECORD
  // ========================================

  private updateBasketRecord(
    selection: PlannerSelection,
    status: PlannerBasketRecord['status'] | null,
    requireAbsent = false,
  ): boolean {
    const userId = this.stateSession.userId;
    if (userId === null || !this.isSameSession(this.stateSession)) return false;

    // Re-read immediately before each mutation. Do not replace another
    // draft's journal with an obsolete in-memory snapshot.
    const stored = readPlannerBasketJournal(userId);
    if (stored === null) {
      this._basketJournalAvailable.set(false);
      return false;
    }

    const merged = new Map(this._basketRecords().map((record) => [record.key, record]));
    for (const record of stored) {
      merged.set(record.key, record);
    }

    const key = getPlannerSelectionKey(selection);
    if (requireAbsent && merged.has(key)) {
      this._basketRecords.set([...merged.values()]);
      return false;
    }

    merged.delete(key);
    if (status !== null) merged.set(key, { key, selection: structuredClone(selection), status });
    const records = [...merged.values()];

    if (!savePlannerBasketJournal(userId, records)) {
      // Keep the prior uncertain record and fail closed. Never retry a
      // request merely because the final journal write failed.
      this._basketJournalAvailable.set(false);
      return false;
    }

    this._basketRecords.set(records);
    this._basketJournalAvailable.set(true);
    return true;
  }

  // ========================================
  // RECONCILE BASKET RECORD
  // ========================================

  reconcileBasketRecord(
    selection: PlannerSelection,

    outcome: 'added' | 'notAdded',

    session: AuthSessionContext,
  ): void {
    if (!this.isSameSession(session) || this.busy()) {
      return;
    }

    const key = getPlannerSelectionKey(selection);

    const record = this._basketRecords().find((item) => item.key === key);

    if (!record) {
      return;
    }

    // The caller must first obtain fresh basket
    // data and resolve any ambiguity.
    //
    // The existence of an identical basket item
    // alone does not prove which mutation succeeded.

    if (outcome === 'added') {
      this.updateBasketRecord(record.selection, 'added');
    } else {
      this.updateBasketRecord(record.selection, null);
    }

    // Reconciliation never automatically selects
    // an activity for another purchase.

    this.setPurchaseSelectionInternal(this._selectedEventIds());

    this.invalidateValidation();
  }

  // ========================================
  // INVALIDATE OPTIONS
  // ========================================

  private invalidateOptions(): void {
    this._optionsRevision.update((value) => value + 1);

    this.cancelOptionsRequest();
  }

  // ========================================
  // INVALIDATE DRAFT
  // ========================================

  private invalidateDraft(): void {
    this._draftRevision.update((value) => value + 1);

    this._rejectedGeneration.set(null);

    this.invalidateOptions();

    this.invalidateValidation();
  }

  // ========================================
  // INVALIDATE VALIDATION
  // ========================================

  private invalidateValidation(): void {
    this._revision.update((value) => value + 1);

    this._validatedRevision.set(null);

    this._purchaseFeedbackRevision.set(null);

    // During sequential purchase, remaining
    // single-use authorizations belong to the
    // already validated exclusive operation.
    //
    // User mutations are blocked while busy.

    if (!this.isPurchasing()) {
      this.authorizedPurchaseItems.clear();
    }
  }

  // ========================================
  // START A NEW PLAN
  // ========================================

  reset(): void {
    this.ensureSession();

    if (!this.busy()) {
      // Retain basket records within the current
      // authentication session.

      const userId = this.stateSession.userId;
      const cleared = userId !== null && clearPlannerDraft(userId);
      this.resetState(false);
      this._savedDraftDiscarded.set(false);
      this._draftStorageUnavailable.set(!cleared);
    }
  }

  // ========================================
  // RESET INTERNAL STATE
  // ========================================

  private resetState(clearBasketRecords: boolean): void {
    this.activeRequestId = null;

    ++this.requestSequence;

    this.cancelOptionsRequest();

    this.authorizedPurchaseItems.clear();

    this.inFlightBasketKey = null;

    this._activeOperation.set(null);

    this._settings.set(createPlannerSettings(this.calendarDate.todayKey()));

    this._step.set(1);

    this._workspaceOpen.set(false);

    this._mode.set('smart');

    this._draft.set([]);

    this._lastPlan.set(null);

    this._rejectedGeneration.set(null);

    this._selectedEventIds.set([]);

    this._ageRequirementChangedEventIds.set([]);

    this._responseLanguage.set(null);

    this._planRevision.set(null);

    this._validatedRevision.set(null);

    this._purchaseFeedbackRevision.set(null);

    // Basket records must only be cleared when
    // the authentication session changes.

    if (clearBasketRecords) {
      this._basketRecords.set([]);
    }

    this.invalidateDraft();
  }

  // ========================================
  // ID COMPARISON
  // ========================================

  private sameIds(
    first: readonly number[],

    second: readonly number[],
  ): boolean {
    const firstSet = new Set(first);

    const secondSet = new Set(second);

    return (
      first.length === firstSet.size &&
      second.length === secondSet.size &&
      firstSet.size === secondSet.size &&
      [...firstSet].every((id) => secondSet.has(id))
    );
  }

  // ========================================
  // NORMALIZE PLANNED TIME
  // ========================================

  private normalizeTime(value: string | null): string | null {
    if (value === null) {
      return null;
    }

    const normalized = value.length === 5 ? `${value}:00` : value;

    return normalized.replace(
      /(\.\d*?[1-9])0+$|\.0+$/,

      '$1',
    );
  }

  // ========================================
  // PLANNING SELECTION IDENTITY
  // ========================================

  // Determines whether the actual booking choice
  // remains unchanged.
  //
  // Lock and age confirmation are independent
  // interactions and do not select or deselect
  // an activity for purchase.

  private samePlanningSelection(
    first: PlannerSelection,

    second: PlannerSelection,
  ): boolean {
    return (
      getPlannerSelectionKey(first) === getPlannerSelectionKey(second) &&
      first.quantity === second.quantity &&
      this.normalizeTime(first.plannedStart) === this.normalizeTime(second.plannedStart) &&
      this.normalizeTime(first.plannedEnd) === this.normalizeTime(second.plannedEnd) &&
      first.confirmGroupCoverage === second.confirmGroupCoverage &&
      first.confirmedPeoplePerUnit === second.confirmedPeoplePerUnit &&
      first.confirmVisitorCategory === second.confirmVisitorCategory &&
      first.confirmOpeningHours === second.confirmOpeningHours &&
      this.normalizeTime(first.confirmedOpeningStart) ===
        this.normalizeTime(second.confirmedOpeningStart) &&
      this.normalizeTime(first.confirmedOpeningEnd) ===
        this.normalizeTime(second.confirmedOpeningEnd) &&
      first.confirmEstimatedDuration === second.confirmEstimatedDuration &&
      (first.plannedVisitDurationMinutes ?? null) === (second.plannedVisitDurationMinutes ?? null)
    );
  }

  // ========================================
  // EXACT AUTHORIZATION IDENTITY
  // ========================================

  // Server acceptance and basket mutations require
  // an exact match including confirmation state.

  private sameSelection(
    first: PlannerSelection,

    second: PlannerSelection,
  ): boolean {
    return (
      this.samePlanningSelection(first, second) &&
      first.confirmRestrictions === second.confirmRestrictions &&
      first.isLocked === second.isLocked
    );
  }

  // ========================================
  // SESSION VALIDATION
  // ========================================

  private isSameSession(session: AuthSessionContext): boolean {
    return (
      session.userId !== null &&
      session.sessionId !== null &&
      this.authService.isCurrentSession(session)
    );
  }

  // ========================================
  // SESSION GUARD
  // ========================================

  private ensureSession(): void {
    this.synchronizeSession();

    if (!this.authService.checkTabSession() || !this.isSameSession(this.stateSession)) {
      throw new SessionChangedError();
    }
  }
}
