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

import type {
  DayPlanResponse,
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
  // REVISION STATE
  // ========================================

  private readonly _revision = signal(0);

  private readonly _draftRevision = signal(0);

  private readonly _planRevision = signal<number | null>(null);

  private readonly _validatedRevision = signal<number | null>(null);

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

  readonly revision = this._revision.asReadonly();

  readonly responseLanguage = this._responseLanguage.asReadonly();

  readonly activeOperation = this._activeOperation.asReadonly();

  readonly optionsLoading = this._optionsLoading.asReadonly();

  readonly basketRecords = this._basketRecords.asReadonly();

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

  // Indicates that the user can initiate
  // a fresh validation and purchase operation.

  readonly canStartPurchase = computed(() => !this.busy() && this.selectedActivities().length > 0);

  // Indicates that the current selection
  // passed the latest server validation.
  // This is not a ticket reservation.

  readonly canAddToBasket = computed(
    () =>
      this.hasCurrentValidation() &&
      this.plan()?.canAddToBasket === true &&
      this.selectedActivities().length > 0 &&
      !this.busy(),
  );

  // ========================================
  // INITIALIZATION
  // ========================================

  constructor() {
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
    }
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

    // Retain existing selections so that the
    // backend can report invalid activities.

    if (dateChanged || locationChanged || peopleChanged || timeWindowChanged) {
      this._draft.update((activities) =>
        activities.map((activity) => {
          const updated = {
            ...activity,
          };

          // Time confirmations must not be
          // transferred to a different day,
          // location or planning window.

          if (dateChanged || locationChanged || timeWindowChanged) {
            updated.confirmOpeningHours = false;

            updated.confirmedOpeningStart = null;

            updated.confirmedOpeningEnd = null;

            updated.confirmEstimatedDuration = false;
          }

          // Group eligibility must be confirmed
          // again if the number of people changes.

          if (peopleChanged || dateChanged || locationChanged) {
            updated.confirmGroupCoverage = false;

            updated.confirmedPeoplePerUnit = null;

            updated.confirmVisitorCategory = false;

            updated.confirmRestrictions = false;
          }

          return updated;
        }),
      );
    }

    this.invalidateDraft();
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

    this.applyDraft(activities, true);

    this.invalidateDraft();
  }

  // ========================================
  // INTERNAL DRAFT UPDATE
  // ========================================

  private applyDraft(activities: PlannerSelection[], preserveSelection: boolean): void {
    const previousIds = new Set(this._draft().map((activity) => activity.eventId));

    const selectedIds = new Set(this._selectedEventIds());

    const snapshot = structuredClone(activities);

    this._draft.set(snapshot);

    // Preserve existing purchase choices.
    // Newly added activities are selected
    // by default.

    const nextSelection = snapshot
      .filter(
        (activity) =>
          !preserveSelection ||
          !previousIds.has(activity.eventId) ||
          selectedIds.has(activity.eventId),
      )
      .map((activity) => activity.eventId);

    this.setPurchaseSelectionInternal(nextSelection);
  }

  // ========================================
  // LOCK / UNLOCK ACTIVITY
  // ========================================

  toggleLock(eventId: number): void {
    this.ensureSession();

    if (this.busy()) {
      return;
    }

    if (!this._draft().some((activity) => activity.eventId === eventId)) {
      return;
    }

    this._draft.update((activities) =>
      activities.map((activity) =>
        activity.eventId === eventId
          ? {
              ...activity,
              isLocked: !activity.isLocked,
            }
          : activity,
      ),
    );

    // Lock changes do not affect price or time.
    // Keep displayed activity data synchronized.

    const plan = this._lastPlan();

    if (plan) {
      const updateLock = (selection: PlannerSelection): PlannerSelection =>
        selection.eventId === eventId
          ? {
              ...selection,
              isLocked: !selection.isLocked,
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
      this.invalidateValidation();
    }
  }

  togglePurchaseSelection(eventId: number): void {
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

    if (operation === 'purchase' && this.selectedActivities().length === 0) {
      throw new Error('No activities are selected for purchase.');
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
    // the complete previous draft with only
    // the locked activities returned by the API.

    if (context.operation === 'generate' && response.status === 'InvalidLockedActivities') {
      this._rejectedGeneration.set(structuredClone(response));

      this._validatedRevision.set(null);

      return false;
    }

    const requestedSelections = structuredClone(this.selectedActivities());

    const requestedIds = [...this._selectedEventIds()];

    const resolvedSelections = response.activities.map((activity) => activity.selection);

    const allSelections = [...resolvedSelections, ...response.unresolvedSelections];

    // Preserve unresolved selections so the
    // user can correct or remove them manually.

    this.applyDraft(allSelections, true);

    this._lastPlan.set(structuredClone(response));

    this._responseLanguage.set(context.language);

    this._draftRevision.update((value) => value + 1);

    this._planRevision.set(this._draftRevision());

    this._revision.update((value) => value + 1);

    this._validatedRevision.set(null);

    // Generated plans have not been validated
    // against the current user's basket.

    if (context.operation === 'generate') {
      return true;
    }

    // ========================================
    // VERIFY VALIDATED PURCHASE SELECTION
    // ========================================

    const responseIds = response.selectedEventIds;

    const selectionMatches = this.sameIds(requestedIds, responseIds);

    const selected = new Set(responseIds);

    const returnedSelections = resolvedSelections.filter((activity) =>
      selected.has(activity.eventId),
    );

    const resolvedKeys = new Set(
      returnedSelections.map((activity) => getPlannerSelectionKey(activity)),
    );

    const selectionsResolved =
      returnedSelections.length === requestedSelections.length &&
      resolvedKeys.size === returnedSelections.length &&
      requestedSelections.every((requested) =>
        returnedSelections.some((returned) => this.sameSelection(requested, returned)),
      );

    // Keep the user's original purchase choices
    // if an unexpected response is received.

    this.setPurchaseSelectionInternal(selectionMatches ? responseIds : requestedIds);

    const validationAccepted =
      selectionMatches &&
      selectionsResolved &&
      this.sameIds(responseIds, this._selectedEventIds()) &&
      response.unresolvedSelections.length === 0 &&
      response.status === 'Validated' &&
      response.canAddToBasket &&
      response.isTimelineValid &&
      response.isWithinBudget &&
      response.isBasketCompatible === true &&
      responseIds.length > 0;

    if (!validationAccepted) {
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

    // Ensure the server returned exactly
    // the submitted draft.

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

    // The edited activity must be resolved.

    const editedActivity = response.activities.find(
      (activity) => activity.selection.eventId === editedEventId,
    );

    if (!editedActivity) {
      return false;
    }

    // Reject errors affecting the edited activity
    // or the complete draft.

    const hasBlockingIssue = response.issues.some(
      (issue) =>
        (issue.eventId === editedEventId || issue.eventId === null) &&
        (issue.severity === 'Error' || issue.severity === 'RequiresInput'),
    );

    if (hasBlockingIssue) {
      return false;
    }

    // Existing unresolved activities remain visible.
    // This allows users to repair their plan
    // one activity at a time.

    this.applyDraft(returnedDraft, true);

    this._lastPlan.set(structuredClone(response));

    this._responseLanguage.set(context.language);

    this._draftRevision.update((value) => value + 1);

    this._planRevision.set(this._draftRevision());

    this._rejectedGeneration.set(null);

    // An accepted manual edit is not
    // authorization to purchase tickets.

    this.invalidateValidation();

    return true;
  }

  // ========================================
  // FINISH EXCLUSIVE OPERATION
  // ========================================

  finishRequest(context: PlannerRequestContext): void {
    // An old request must not clear
    // a newer request's operation state.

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

      revision: this._revision(),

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
      this._revision() === context.revision &&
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

    if (
      !authorized ||
      !this.sameSelection(authorized, selection) ||
      this.isBasketBlocked(selection)
    ) {
      return false;
    }

    // Consume the authorization so the same
    // selection cannot be submitted twice.

    this.authorizedPurchaseItems.delete(key);

    this.inFlightBasketKey = key;

    // Record uncertainty BEFORE dispatching
    // the HTTP mutation. Cancellation or
    // a lost response must not allow retries.

    this.upsertBasketRecord(selection, 'uncertain');

    this.setPurchaseSelectionInternal(this._selectedEventIds());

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
      this.upsertBasketRecord(selection, 'added');
    } else if (outcome === 'failed') {
      // The server definitively rejected the mutation.
      // Restore the activity to the user's selection.

      this._basketRecords.update((records) => records.filter((record) => record.key !== key));

      this.setPurchaseSelectionInternal([...this._selectedEventIds(), selection.eventId]);
    } else {
      // Do not automatically retry requests
      // with an uncertain outcome.

      this.upsertBasketRecord(selection, 'uncertain');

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

  private upsertBasketRecord(
    selection: PlannerSelection,
    status: PlannerBasketRecord['status'],
  ): void {
    const key = getPlannerSelectionKey(selection);

    const record: PlannerBasketRecord = {
      key,

      selection: structuredClone(selection),

      status,
    };

    this._basketRecords.update((records) => [
      ...records.filter((item) => item.key !== key),
      record,
    ]);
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

    // The caller must first obtain fresh
    // basket data and resolve any ambiguity.
    //
    // Never infer mutation success from
    // the existence of an identical item alone.

    if (outcome === 'added') {
      this.upsertBasketRecord(record.selection, 'added');
    } else {
      this._basketRecords.update((records) => records.filter((item) => item.key !== key));
    }

    // Reconciliation never automatically
    // selects the activity for another purchase.

    this.setPurchaseSelectionInternal(this._selectedEventIds());

    this.invalidateValidation();
  }

  // ========================================
  // INVALIDATE DRAFT
  // ========================================

  private invalidateDraft(): void {
    this._draftRevision.update((value) => value + 1);

    this._rejectedGeneration.set(null);

    this.invalidateValidation();
  }

  // ========================================
  // INVALIDATE VALIDATION
  // ========================================

  private invalidateValidation(): void {
    this._revision.update((value) => value + 1);

    this._validatedRevision.set(null);

    this.cancelOptionsRequest();
  }

  // ========================================
  // START A NEW PLAN
  // ========================================

  reset(): void {
    this.ensureSession();

    if (!this.busy()) {
      // Retain basket records within the
      // current authentication session.

      this.resetState(false);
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

    this._responseLanguage.set(null);

    this._planRevision.set(null);

    this._validatedRevision.set(null);

    // Basket records must only be cleared
    // when the authentication session changes.

    if (clearBasketRecords) {
      this._basketRecords.set([]);
    }

    this.invalidateDraft();
  }

  // ========================================
  // SELECTION COMPARISON
  // ========================================

  private sameIds(first: readonly number[], second: readonly number[]): boolean {
    const firstSet = new Set(first);

    const secondSet = new Set(second);

    return (
      first.length === firstSet.size &&
      second.length === secondSet.size &&
      firstSet.size === secondSet.size &&
      [...firstSet].every((id) => secondSet.has(id))
    );
  }

  private sameSelection(first: PlannerSelection, second: PlannerSelection): boolean {
    const normalize = (value: string | null): string | null => {
      if (value === null) {
        return null;
      }

      const normalized = value.length === 5 ? `${value}:00` : value;

      return normalized.replace(/(\.\d*?[1-9])0+$|\.0+$/, '$1');
    };

    return (
      getPlannerSelectionKey(first) === getPlannerSelectionKey(second) &&
      first.quantity === second.quantity &&
      normalize(first.plannedStart) === normalize(second.plannedStart) &&
      normalize(first.plannedEnd) === normalize(second.plannedEnd)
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
