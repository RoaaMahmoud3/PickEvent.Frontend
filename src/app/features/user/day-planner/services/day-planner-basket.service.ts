import { HttpErrorResponse } from '@angular/common/http';

import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { catchError, concatMap, defer, EMPTY, finalize, from, takeUntil, tap } from 'rxjs';

import { AuthService, SessionChangedError } from '../../../auth/services/auth.service';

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

  private readonly destroyRef = inject(DestroyRef);

  // ========================================
  // PURCHASE STATE
  // ========================================

  private readonly _report = signal<PlannerPurchaseReport | null>(null);

  readonly report = this._report.asReadonly();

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

  readonly addedCount = computed(() => this.count('added'));

  readonly failedCount = computed(() => this.count('failed'));

  readonly uncertainCount = computed(() => this.count('uncertain'));

  readonly notAttemptedCount = computed(() => this.count('notAttempted'));

  readonly processedCount = computed(
    () => this.addedCount() + this.failedCount() + this.uncertainCount(),
  );

  readonly totalCount = computed(() => this._report()?.items.length ?? 0);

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

    // Capture the prices the user reviewed
    // before initiating the purchase.

    const reviewedPrices = new Map<
      string,
      {
        unitPrice: number;
        totalPrice: number;
      }
    >();

    for (const selection of selected) {
      const key = getPlannerSelectionKey(selection);

      const activity = currentPlan.activities.find(
        (item) =>
          getPlannerSelectionKey(item.selection) === key &&
          item.selection.quantity === selection.quantity,
      );

      if (activity) {
        reviewedPrices.set(key, {
          unitPrice: activity.unitPrice,

          totalPrice: activity.totalPrice,
        });
      }
    }

    this.resetReview();

    const context = this.state.beginRequest('purchase');

    this._report.set({
      status: 'validating',

      items: selected.map((selection) => ({
        selection,

        status: 'notAttempted',
      })),

      issues: [],

      errorCodes: [],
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

          const accepted = this.state.acceptPlan(response, context);

          if (!accepted || !response.canAddToBasket || !this.state.hasCurrentValidation()) {
            this.updateReport(context, {
              status: 'validationRejected',

              issues: response.issues,
            });

            return EMPTY;
          }

          // ========================================
          // PREVENT UNINTENDED DUPLICATES
          // ========================================

          const selectedSet = new Set(selectedIds);

          const alreadyInBasket = response.issues.some(
            (issue) =>
              issue.code === 'DayPlanner.AlreadyInBasket' &&
              (issue.eventId === null || selectedSet.has(issue.eventId)),
          );

          if (alreadyInBasket) {
            this.updateReport(context, {
              status: 'existingItems',

              issues: response.issues,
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
                this.toCents(previous.unitPrice) !== this.toCents(activity.unitPrice) ||
                this.toCents(previous.totalPrice) !== this.toCents(activity.totalPrice)
              );
            });

          if (pricesChanged) {
            // The new plan has already been
            // accepted into the shared state.
            //
            // Stop so the user can review
            // the updated prices.

            this.updateReport(context, {
              status: 'priceChanged',

              issues: response.issues,
            });

            return EMPTY;
          }

          // ========================================
          // SEQUENTIAL BASKET ADDITIONS
          // ========================================

          this.updateReport(context, {
            status: 'adding',

            issues: response.issues,
          });

          return this.addSequentially(
            validatedActivities.map((activity) => activity.selection),
            context,
          );
        }),

        catchError((error: unknown) => {
          if (this.state.isActiveRequest(context) && !(error instanceof SessionChangedError)) {
            this.updateReport(context, {
              status: 'error',

              errorCodes: this.display.errorCodes(error),
            });
          }

          return EMPTY;
        }),

        // Stop the purchase sequence when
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

          this.state.finishRequest(context);
        }),
      )
      .subscribe();
  }

  // ========================================
  // SEQUENTIAL ADDITIONS
  // ========================================

  private addSequentially(selections: PlannerSelection[], context: PlannerRequestContext) {
    let stopped = false;

    return from(selections).pipe(
      concatMap((selection) =>
        defer(() => {
          if (stopped || !this.state.isActiveRequest(context)) {
            return EMPTY;
          }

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

                // Never retry a failed or
                // uncertain business mutation.

                return EMPTY;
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
          }
        : null,
    );
  }

  // ========================================
  // REFRESH BASKET FOR REVIEW
  // ========================================

  reviewBasket(): void {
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
              .reduce((sum, item) => sum + item.quantity, 0);

            return {
              key: record.key,

              currentQuantity,
            };
          });

          this._reviewItems.set(items);

          // The current basket quantity
          // does not prove which request succeeded.
          //
          // Do not automatically unblock or
          // retry an uncertain selection.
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
    }
  }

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
    return this._report()?.items.filter((item) => item.status === status).length ?? 0;
  }

  private toCents(value: number): number {
    return Math.round(value * 100);
  }
}
