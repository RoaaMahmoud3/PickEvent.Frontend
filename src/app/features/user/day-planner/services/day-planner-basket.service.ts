import { HttpErrorResponse } from '@angular/common/http';

import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { catchError, concatMap, defer, EMPTY, finalize, from, takeUntil, tap } from 'rxjs';

import { AuthService, SessionChangedError } from '../../../auth/services/auth.service';
import { TranslationService } from '../../../../core/services/translation.service';
import { LocaleFormatService } from '../../../../core/services/locale-format.service';

import { BasketService } from '../../basket/services/basket.service';

import { DayPlannerService } from './day-planner.service';

import { DayPlannerStateService, type PlannerRequestContext } from './day-planner-state.service';

import { DayPlannerDisplayService } from './day-planner-display.service';

import { getPlannerSelectionKey } from '../constants/day-planner.constants';

import type { PlannerBasketItemResult, PlannerSelection } from '../models/day-planner.model';

import type {
  PlannerBasketReviewItem,
  PlannerPurchaseReport,
} from '../models/day-planner-basket.model';

// ========================================
// DEFINITIVE BASKET REJECTIONS
// ========================================

// These errors are returned before the
// basket mutation is committed.

const BASKET_REJECTION_CODES: Readonly<Record<string, string>> = {
  'Event.NotFound': 'DayPlanner.EventUnavailable',

  'Basket.EventUnavailable': 'DayPlanner.EventUnavailable',

  'Basket.SessionRequired': 'DayPlanner.SessionUnavailable',

  'Basket.InvalidSession': 'DayPlanner.SessionUnavailable',

  'Basket.SessionUnavailable': 'DayPlanner.SessionUnavailable',

  'Basket.InvalidPackage': 'DayPlanner.PackageUnavailable',

  'Basket.PackageUnavailable': 'DayPlanner.PackageUnavailable',

  'Basket.PackageSessionMismatch': 'DayPlanner.PackageSessionMismatch',
  'Basket.PackageRequired': 'DayPlanner.PackageRequired',
  'Basket.InvalidPackageMetadata': 'DayPlanner.InvalidMetadata',
  'Basket.VisitorCategoryRequired': 'DayPlanner.VisitorCategoryRequired',

  'Basket.SoldOut': 'DayPlanner.SoldOut',

  'Basket.MinimumQuantity': 'DayPlanner.MinimumQuantity',

  'Basket.MaximumQuantity': 'DayPlanner.MaximumQuantity',
};

@Injectable({
  providedIn: 'root',
})
export class DayPlannerBasketService {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly state = inject(DayPlannerStateService);

  private readonly api = inject(DayPlannerService);

  private readonly basket = inject(BasketService);

  private readonly authService = inject(AuthService);

  private readonly display = inject(DayPlannerDisplayService);
  private readonly translation = inject(TranslationService);
  private readonly localeFormat = inject(LocaleFormatService);

  private readonly destroyRef = inject(DestroyRef);

  // ========================================
  // PURCHASE STATE
  // ========================================

  private readonly _report = signal<PlannerPurchaseReport | null>(null);

  // ========================================
  // BASKET REVIEW STATE
  // ========================================

  private readonly _reviewItems = signal<PlannerBasketReviewItem[]>([]);

  private readonly _reviewLoading = signal(false);

  private readonly _reviewError = signal(false);

  private reviewSequence = 0;

  readonly reviewItems = this._reviewItems.asReadonly();

  readonly reviewLoading = this._reviewLoading.asReadonly();

  readonly reviewError = this._reviewError.asReadonly();

  // ========================================
  // DERIVED PURCHASE STATE
  // ========================================

  readonly isRunning = computed(() => this.state.isPurchasing());

  readonly canStart = computed(
    () =>
      !this.state.busy() &&
      !this._reviewLoading() &&
      this.state.hasCurrentPlan() &&
      this.state.canStartPurchase(),
  );

  // ========================================
  // CURRENT SERVER PURCHASE ISSUES
  // ========================================

  // Purchase issues belong to the exact
  // reviewed purchase selection.
  //
  // Do not display old basket compatibility
  // feedback after the selection changes.

  readonly currentPurchaseIssues = computed(() => {
    if (!this.state.hasCurrentPurchaseFeedback()) {
      return [];
    }

    return this.state.plan()?.issues.filter((issue) => issue.scope === 'Purchase') ?? [];
  });

  // ========================================
  // REPORT FRESHNESS
  // ========================================

  readonly hasCurrentReview = computed(() => {
    const report = this._report();

    return report !== null && report.reviewRevision === this.state.revision();
  });

  // A dispatched mutation is an actual
  // operation outcome, not temporary
  // validation feedback.
  //
  // An uncertain item is recorded before
  // the HTTP mutation is dispatched.

  readonly hasMutationOutcomes = computed(
    () => this._report()?.items.some((item) => item.status !== 'notAttempted') ?? false,
  );

  // ========================================
  // PRESENTATION REPORT
  // ========================================

  readonly report = computed<PlannerPurchaseReport | null>(() => {
    const report = this._report();

    if (!report) {
      return null;
    }

    const running = this.isRunning();

    const currentReview = this.hasCurrentReview();

    const hasMutationOutcomes = this.hasMutationOutcomes();

    // A stale review must disappear.
    //
    // Actual mutation outcomes remain
    // available for the current session.

    if (!running && !hasMutationOutcomes && (!currentReview || this.state.busy())) {
      return null;
    }

    const showPurchaseIssues =
      currentReview && this.state.hasCurrentPurchaseFeedback() && !hasMutationOutcomes;

    return {
      ...report,

      issues: showPurchaseIssues ? report.issues : [],

      ageRequirementChangedEventIds:
        currentReview && !hasMutationOutcomes ? report.ageRequirementChangedEventIds : [],

      errorCodes: running || currentReview || hasMutationOutcomes ? report.errorCodes : [],
    };
  });

  // ========================================
  // PURCHASE PROGRESS
  // ========================================

  readonly addedCount = computed(() => this.count('added'));

  readonly failedCount = computed(() => this.count('failed'));

  readonly uncertainCount = computed(() => this.count('uncertain'));

  readonly notAttemptedCount = computed(() => this.count('notAttempted'));

  readonly processedCount = computed(
    () => this.addedCount() + this.failedCount() + this.uncertainCount(),
  );

  readonly totalCount = computed(() => this.report()?.items.length ?? 0);

  // ========================================
  // INITIALIZATION
  // ========================================

  constructor() {
    this.authService.sessionChanges$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this._report.set(null);

      this.resetReview();
    });
  }

  // ========================================
  // START PURCHASE
  // ========================================

  start(): void {
    this.state.synchronizeSession();

    if (!this.canStart()) {
      return;
    }

    const currentPlan = this.state.plan();

    if (!currentPlan) {
      return;
    }

    const selected = structuredClone(this.state.selectedActivities());

    if (
      selected.length === 0 ||
      selected.some((selection) => this.state.isBasketBlocked(selection))
    ) {
      return;
    }

    const settings = structuredClone(this.state.settings());

    const draft = structuredClone(this.state.draft());

    const selectedIds = selected.map((selection) => selection.eventId);

    const selectedSet = new Set(selectedIds);

    // ========================================
    // CAPTURE REVIEWED PRICES
    // ========================================

    // Preserve the exact prices displayed
    // before the user initiated the operation.

    const reviewedVisitorCategories = new Map<string, string>();

    const reviewedPrices = new Map<
      string,
      {
        unitPrice: number;
        totalPrice: number;
        quantity: number;
      }
    >();

    for (const selection of selected) {
      const key = getPlannerSelectionKey(selection);

      const activity = currentPlan.activities.find(
        (item) =>
          getPlannerSelectionKey(item.selection) === key &&
          item.selection.quantity === selection.quantity,
      );

      if (!activity) {
        return;
      }

      // Bind explicit visitor consent to the exact reviewed package category and quantity.
      const category = activity.package?.availability?.confirmationCategory ?? null;

      if (category) {
        const packageName = activity.package?.displayName || activity.package?.name || category;
        const displayCategory =
          activity.package?.name?.trim() === category ? packageName : category;

        if (
          !selection.confirmVisitorCategory ||
          !window.confirm(
            this.translation.t('eventDetails.confirmVisitorCategory', {
              package: packageName,
              category: displayCategory,
              count: this.localeFormat.formatNumber(selection.quantity),
            }),
          )
        ) {
          return;
        }

        reviewedVisitorCategories.set(key, category);
      }

      reviewedPrices.set(key, {
        unitPrice: activity.unitPrice,

        totalPrice: activity.totalPrice,
        quantity: activity.selection.quantity,
      });
    }

    // Every selected item must have a
    // corresponding reviewed price.

    if (reviewedPrices.size !== selected.length) {
      return;
    }

    this.resetReview();

    const context = this.state.beginRequest('purchase');

    this._report.set({
      status: 'validating',

      reviewRevision: this.state.revision(),

      items: selected.map((selection) => ({
        selection,

        status: 'notAttempted',
      })),

      issues: [],

      errorCodes: [],

      ageRequirementChangedEventIds: [],
    });

    // ========================================
    // FRESH VALIDATION
    // ========================================

    this.api
      .validate({
        settings,

        activities: draft,

        selectedEventIds: selectedIds,
      })
      .pipe(
        concatMap((response) => {
          if (!this.state.isCurrentRequest(context)) {
            return EMPTY;
          }

          // Adopt current server data before
          // deciding whether purchasing may proceed.
          //
          // The state service independently
          // verifies exact selection identity,
          // age confirmation and authorization.

          const accepted = this.state.acceptPlan(response, context);

          if (!accepted) {
            this.updateReport(context, {
              status: 'validationRejected',

              issues: [],
            });

            return EMPTY;
          }

          // ========================================
          // AGE REQUIREMENT CHANGE PROTECTION
          // ========================================

          // The state service has already compared
          // the old and new age requirements.
          //
          // A changed requirement invalidates
          // the previous confirmation, even if
          // the API returned canAddToBasket = true
          // using the submitted Boolean value.

          const changedAgeIds = this.state
            .ageRequirementChangedEventIds()
            .filter((eventId) => selectedSet.has(eventId));

          if (changedAgeIds.length > 0) {
            this.updateReport(context, {
              status: 'validationRejected',

              issues: [],

              ageRequirementChangedEventIds: changedAgeIds,
            });

            // Never dispatch a basket mutation
            // for an outdated age confirmation.

            return EMPTY;
          }

          // ========================================
          // CURRENT PURCHASE FEEDBACK
          // ========================================

          const purchaseIssues = this.currentPurchaseIssues();

          // ========================================
          // FINAL AUTHORIZATION CHECK
          // ========================================

          if (
            !response.canAddToBasket ||
            !this.state.hasCurrentValidation() ||
            this.state.hasPendingPurchaseAgeConfirmation()
          ) {
            this.updateReport(context, {
              status: 'validationRejected',

              issues: purchaseIssues,
            });

            return EMPTY;
          }

          // ========================================
          // PREVENT UNINTENDED DUPLICATES
          // ========================================

          const alreadyInBasket = response.issues.some(
            (issue) =>
              issue.code === 'DayPlanner.AlreadyInBasket' &&
              (issue.eventId === null || selectedSet.has(issue.eventId)),
          );

          if (alreadyInBasket) {
            this.updateReport(context, {
              status: 'existingItems',

              issues: purchaseIssues,
            });

            return EMPTY;
          }

          // ========================================
          // CHECK PRICE CHANGES
          // ========================================

          const validatedActivities = response.activities.filter((activity) =>
            selectedSet.has(activity.selection.eventId),
          );

          const pricesChanged =
            validatedActivities.length !== selected.length ||
            validatedActivities.some((activity) => {
              const key = getPlannerSelectionKey(activity.selection);

              const previous = reviewedPrices.get(key);

              return (
                !previous ||
                previous.quantity !== activity.selection.quantity ||
                this.toCents(previous.unitPrice) !== this.toCents(activity.unitPrice) ||
                this.toCents(previous.totalPrice) !== this.toCents(activity.totalPrice)
              );
            });

          const visitorCategoryChanged = validatedActivities.some(
            (activity) =>
              (activity.package?.availability?.confirmationCategory ?? null) !==
              (reviewedVisitorCategories.get(getPlannerSelectionKey(activity.selection)) ?? null),
          );

          if (visitorCategoryChanged) {
            this.updateReport(context, {
              status: 'validationRejected',
              issues: [],
              errorCodes: ['DayPlanner.VisitorCategoryRequired'],
            });

            return EMPTY;
          }

          if (pricesChanged) {
            // The updated prices already exist
            // in the accepted server snapshot.
            //
            // Stop before any basket mutation.
            // The user must review the new prices.

            this.updateReport(context, {
              status: 'priceChanged',

              issues: [],
            });

            return EMPTY;
          }

          // ========================================
          // SEQUENTIAL BASKET ADDITIONS
          // ========================================

          this.updateReport(context, {
            status: 'adding',

            issues: [],
          });

          return this.addSequentially(
            validatedActivities.map((activity) => activity.selection),
            context,
            reviewedVisitorCategories,
          );
        }),

        // ========================================
        // REQUEST ERROR HANDLING
        // ========================================

        catchError((error: unknown) => {
          if (this.state.isActiveRequest(context) && !(error instanceof SessionChangedError)) {
            this.updateReport(context, {
              status: 'error',

              errorCodes: this.display.errorCodes(error),
            });
          }

          return EMPTY;
        }),

        // Stop the purchase operation when
        // the authentication session changes.

        takeUntil(this.authService.sessionChanges$),

        takeUntilDestroyed(this.destroyRef),

        finalize(() => {
          if (this.state.isActiveRequest(context)) {
            const report = this._report();

            if (report?.status === 'adding') {
              this.updateReport(context, {
                status: 'completed',
              });
            } else if (report?.status === 'validating') {
              this.updateReport(context, {
                status: 'error',
              });
            }
          }

          // Clear all remaining single-use
          // authorizations, including operations
          // rejected due to price or age changes.

          this.state.finishRequest(context);
        }),
      )
      .subscribe();
  }

  // ========================================
  // SEQUENTIAL ADDITIONS
  // ========================================

  private addSequentially(
    selections: PlannerSelection[],
    context: PlannerRequestContext,
    reviewedVisitorCategories: ReadonlyMap<string, string>,
  ) {
    let stopped = false;

    return from(selections).pipe(
      concatMap((selection) =>
        defer(() => {
          if (stopped || !this.state.isActiveRequest(context)) {
            return EMPTY;
          }

          // Every mutation requires an unused
          // authorization for the exact selection.

          if (!this.state.beginBasketItem(selection, context)) {
            stopped = true;

            return EMPTY;
          }

          // Mark the request as uncertain
          // before submitting the mutation.

          this.updateItem(context, selection, 'uncertain');

          return this.basket
            .addItem(
              selection.eventId,

              selection.sessionId,

              selection.ticketPackageId,

              selection.quantity,
              reviewedVisitorCategories.get(getPlannerSelectionKey(selection)) ?? null,
            )
            .pipe(
              tap((itemId) => {
                if (!this.state.isActiveRequest(context)) {
                  return;
                }

                const validItemId =
                  typeof itemId === 'string' &&
                  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(itemId) &&
                  itemId !== '00000000-0000-0000-0000-000000000000';

                const outcome = validItemId ? 'added' : 'uncertain';

                this.state.completeBasketItem(selection, outcome, context);

                this.updateItem(context, selection, outcome);

                if (!validItemId) {
                  stopped = true;
                }
              }),

              catchError((error: unknown) => {
                stopped = true;

                if (!this.state.isActiveRequest(context)) {
                  return EMPTY;
                }

                const rejectionCode = this.getDefinitiveRejection(error);

                const outcome = rejectionCode ? 'failed' : 'uncertain';

                this.state.completeBasketItem(selection, outcome, context);

                this.updateItem(context, selection, outcome, rejectionCode ?? undefined);

                // Never automatically retry
                // a failed or uncertain mutation.

                return EMPTY;
              }),

              // An unexpected empty completion
              // does not prove that the mutation
              // succeeded or failed.

              finalize(() => {
                const item = this._report()?.items.find(
                  (entry) =>
                    getPlannerSelectionKey(entry.selection) === getPlannerSelectionKey(selection),
                );

                if (item?.status === 'uncertain' && this.state.isActiveRequest(context)) {
                  stopped = true;

                  this.state.completeBasketItem(selection, 'uncertain', context);
                }
              }),
            );
        }),
      ),
    );
  }

  // ========================================
  // DEFINITIVE REJECTION CLASSIFICATION
  // ========================================

  private getDefinitiveRejection(error: unknown): string | null {
    if (!(error instanceof HttpErrorResponse) || ![400, 404, 409].includes(error.status)) {
      return null;
    }

    const code = error.error?.title;

    if (typeof code !== 'string' || !Object.hasOwn(BASKET_REJECTION_CODES, code)) {
      return null;
    }

    return BASKET_REJECTION_CODES[code];
  }

  // ========================================
  // UPDATE ITEM RESULT
  // ========================================

  private updateItem(
    context: PlannerRequestContext,

    selection: PlannerSelection,

    status: PlannerBasketItemResult['status'],

    errorCode?: string,
  ): void {
    if (!this.state.isActiveRequest(context)) {
      return;
    }

    const key = getPlannerSelectionKey(selection);

    this._report.update((report) =>
      report
        ? {
            ...report,

            reviewRevision: this.state.revision(),

            items: report.items.map((item) =>
              getPlannerSelectionKey(item.selection) === key
                ? {
                    ...item,

                    status,

                    errorCode,
                  }
                : item,
            ),
          }
        : null,
    );
  }

  // ========================================
  // UPDATE REPORT
  // ========================================

  private updateReport(
    context: PlannerRequestContext,

    changes: Partial<PlannerPurchaseReport>,
  ): void {
    if (!this.state.isActiveRequest(context)) {
      return;
    }

    this._report.update((report) =>
      report
        ? {
            ...report,

            ...changes,

            reviewRevision: this.state.revision(),
          }
        : null,
    );
  }

  // ========================================
  // REFRESH BASKET FOR REVIEW
  // ========================================

  reviewBasket(): void {
    this.state.synchronizeSession();

    if (this.state.busy() || this._reviewLoading()) {
      return;
    }

    const session = this.authService.getSessionContext();

    if (
      session.userId === null ||
      session.sessionId === null ||
      !this.authService.isCurrentSession(session)
    ) {
      return;
    }

    const records = structuredClone(this.state.basketRecords());

    if (records.length === 0) {
      return;
    }

    const requestId = ++this.reviewSequence;

    this._reviewLoading.set(true);

    this._reviewError.set(false);

    this._reviewItems.set([]);

    const isCurrentReview = (): boolean =>
      requestId === this.reviewSequence && this.authService.isCurrentSession(session);

    this.basket
      .getBasket()
      .pipe(
        takeUntil(this.authService.sessionChanges$),

        takeUntilDestroyed(this.destroyRef),

        finalize(() => {
          if (isCurrentReview()) {
            this._reviewLoading.set(false);
          }
        }),
      )
      .subscribe({
        next: (basket) => {
          if (!isCurrentReview()) {
            return;
          }

          const items = records.map((record) => {
            const selection = record.selection;

            const currentQuantity = basket.items
              .filter(
                (item) =>
                  item.event.id === selection.eventId &&
                  (item.session?.id ?? null) === selection.sessionId &&
                  (item.ticketPackage?.id ?? null) === selection.ticketPackageId,
              )
              .reduce(
                (sum, item) => sum + item.quantity,

                0,
              );

            return {
              key: record.key,

              currentQuantity,
            };
          });

          this._reviewItems.set(items);

          // The current basket quantity
          // does not prove which request succeeded.
          //
          // Do not automatically unblock
          // or retry an uncertain selection.
        },

        error: (error: unknown) => {
          if (isCurrentReview() && !(error instanceof SessionChangedError)) {
            this._reviewError.set(true);
          }
        },
      });
  }

  // ========================================
  // CLEAR REPORT
  // ========================================

  clearReport(): void {
    if (!this.state.busy()) {
      this._report.set(null);

      this.resetReview();

      // Shared basket records remain intact.
      // Clearing a presentation report must
      // not unblock an uncertain mutation.
    }
  }

  // ========================================
  // RESET BASKET REVIEW
  // ========================================

  private resetReview(): void {
    ++this.reviewSequence;

    this._reviewItems.set([]);

    this._reviewLoading.set(false);

    this._reviewError.set(false);
  }

  // ========================================
  // HELPERS
  // ========================================

  private count(status: PlannerBasketItemResult['status']): number {
    return this.report()?.items.filter((item) => item.status === status).length ?? 0;
  }

  private toCents(value: number): number {
    return Math.round(value * 100);
  }
}
