import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TranslationService } from '../../../../../core/services/translation.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import type { TranslationKey } from '../../../../../core/localization/translations';

import { EventDisplayService } from '../../../events/services/event-display.service';

import { DayPlannerStateService } from '../../services/day-planner-state.service';
import { DayPlannerBasketService } from '../../services/day-planner-basket.service';
import { DayPlannerDisplayService } from '../../services/day-planner-display.service';

import { PlannerIssuesComponent } from '../planner-issues/planner-issues.component';
import { getPlannerSelectionKey } from '../../constants/day-planner.constants';

import type { PlannerBasketItemResult, PlannerSelection } from '../../models/day-planner.model';

@Component({
  selector: 'app-planner-basket-summary',
  standalone: true,
  imports: [RouterLink, PlannerIssuesComponent],
  templateUrl: './planner-basket-summary.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlannerBasketSummaryComponent {
  protected readonly state = inject(DayPlannerStateService);
  protected readonly purchase = inject(DayPlannerBasketService);
  protected readonly translation = inject(TranslationService);
  protected readonly localeFormat = inject(LocaleFormatService);
  protected readonly display = inject(EventDisplayService);
  protected readonly plannerDisplay = inject(DayPlannerDisplayService);

  readonly reviewRequired = input(false);
  readonly planningOpen = input(false);

  readonly checkPlan = output<void>();

  // Current itinerary and budget

  protected readonly plan = computed(() =>
    this.state.rejectedGeneration() !== null ? null : this.state.plan(),
  );

  protected readonly budget = computed(() => this.state.settings().totalBudget);

  protected readonly total = computed(() => this.plan()?.totalPrice ?? null);

  protected readonly remaining = computed(() => this.plan()?.remainingBudget ?? null);

  protected readonly isIncomplete = computed(() => {
    const plan = this.plan();

    return this.state.hasDraft() && (!plan || plan.unresolvedSelections.length > 0);
  });

  protected readonly isOverBudget = computed(() => this.plan()?.isWithinBudget === false);

  protected readonly budgetProgress = computed<number | null>(() => {
    const budget = this.budget();
    const total = this.total();

    if (budget === null || budget <= 0 || total === null || this.isIncomplete()) {
      return null;
    }

    return Math.min(100, Math.max(0, (total / budget) * 100));
  });

  // Explicit purchase selection

  protected readonly selectedCount = computed(() => this.state.selectedActivities().length);

  protected readonly selectedTotal = computed<number | null>(() => {
    const ids = new Set(this.state.selectedEventIds());

    if (ids.size === 0) {
      return 0;
    }

    const plan = this.plan();

    if (!plan || !this.state.hasResolvedPurchaseSelection()) {
      return null;
    }

    const selected = plan.activities.filter((activity) => ids.has(activity.selection.eventId));

    if (selected.length !== ids.size) {
      return null;
    }

    return (
      selected.reduce((total, activity) => total + Math.round(activity.totalPrice * 100), 0) / 100
    );
  });

  protected readonly hasFlexibleActivity = computed(() => {
    const ids = new Set(this.state.selectedEventIds());

    return (
      this.plan()?.activities.some(
        (activity) => ids.has(activity.selection.eventId) && activity.scheduleType === 'Flexible',
      ) ?? false
    );
  });

  // Primary action

  protected readonly needsPlanReview = computed(() => {
    if (!this.state.hasDraft()) {
      return false;
    }

    const plan = this.plan();

    return (
      this.reviewRequired() ||
      this.state.rejectedGeneration() !== null ||
      !plan ||
      !plan.isTimelineValid ||
      !plan.isTravelVerified ||
      plan.unresolvedSelections.length > 0
    );
  });

  protected readonly canPurchase = computed(() => {
    const plan = this.plan();

    return (
      !this.planningOpen() &&
      !this.needsPlanReview() &&
      plan !== null &&
      plan.isValid &&
      plan.isTimelineValid &&
      plan.isTravelVerified &&
      plan.isWithinBudget &&
      this.selectedTotal() !== null &&
      this.purchase.canStart()
    );
  });

  protected readonly canCheckPlan = computed(
    () =>
      this.state.hasDraft() &&
      !this.state.busy() &&
      !this.planningOpen() &&
      !this.purchase.reviewLoading(),
  );

  protected readonly primaryEnabled = computed(() =>
    this.needsPlanReview() ? this.canCheckPlan() : this.canPurchase(),
  );

  protected readonly primaryLabel = computed<TranslationKey>(() => {
    if (this.purchase.isRunning()) {
      return this.purchase.report()?.status === 'validating'
        ? 'planner.basket.validating'
        : 'planner.basket.adding';
    }

    return this.needsPlanReview() ? 'planner.workspace.validate' : 'planner.basket.add';
  });

  protected readonly actionHint = computed<TranslationKey | null>(() => {
    if (this.state.busy()) {
      return null;
    }

    if (this.planningOpen()) {
      return 'planner.basket.finishEditing';
    }

    if (this.needsPlanReview()) {
      return this.plan()?.isTimelineValid === false || this.plan()?.isTravelVerified === false
        ? 'planner.basket.timelineAttention'
        : 'planner.basket.refreshPlan';
    }

    if (this.isOverBudget()) {
      return 'planner.basket.budgetAttention';
    }

    if (this.selectedCount() === 0) {
      return 'planner.basket.noSelection';
    }

    if (this.state.hasPendingPurchaseAgeConfirmation()) {
      return 'planner.basket.agePending';
    }

    if (!this.plan()?.isValid || !this.state.hasResolvedPurchaseSelection()) {
      return 'planner.basket.selectionAttention';
    }

    return null;
  });

  // Purchase feedback and historical mutation outcomes

  protected readonly report = computed(() => {
    const report = this.purchase.report();

    if (!report) {
      return null;
    }

    if (
      !this.purchase.isRunning() &&
      !this.purchase.hasMutationOutcomes() &&
      (this.needsPlanReview() || !this.purchase.hasCurrentReview())
    ) {
      return null;
    }

    return report;
  });

  protected readonly purchaseIssues = computed(() => {
    if (this.needsPlanReview() || this.purchase.isRunning()) {
      return [];
    }

    const report = this.report();

    return this.purchase
      .currentPurchaseIssues()
      .filter(
        (issue) =>
          !(report?.status === 'existingItems' && issue.code === 'DayPlanner.AlreadyInBasket'),
      );
  });

  protected readonly reportStatus = computed<TranslationKey | null>(() => {
    const report = this.report();

    if (!report) {
      return null;
    }

    switch (report.status) {
      case 'validating':
        return 'planner.basket.validating';

      case 'adding':
        return 'planner.basket.adding';

      case 'validationRejected':
        if (report.ageRequirementChangedEventIds.length > 0) {
          return 'planner.basket.ageChanged';
        }

        if (
          this.purchaseIssues().length > 0 ||
          this.state.hasPendingPurchaseAgeConfirmation() ||
          this.isOverBudget() ||
          this.needsPlanReview()
        ) {
          return null;
        }

        return 'planner.basket.validationRejected';

      case 'priceChanged':
        return 'planner.basket.priceChanged';

      case 'existingItems':
        return 'planner.basket.existingItems';

      case 'error':
        return 'planner.basket.requestError';

      case 'completed':
        if (
          this.purchase.totalCount() > 0 &&
          this.purchase.addedCount() === this.purchase.totalCount()
        ) {
          return 'planner.basket.completed';
        }

        return this.purchase.addedCount() > 0
          ? 'planner.basket.partial'
          : 'planner.basket.noneAdded';
    }
  });

  protected readonly processedCount = computed(() =>
    this.purchase.isRunning()
      ? this.purchase.addedCount() + this.purchase.failedCount()
      : this.purchase.processedCount(),
  );

  protected readonly progress = computed(() => {
    const total = this.purchase.totalCount();

    return total > 0 ? Math.min(100, (this.processedCount() / total) * 100) : 0;
  });

  protected readonly uncertainRecords = computed(() =>
    this.state.basketRecords().filter((record) => record.status === 'uncertain'),
  );

  protected readonly showReport = computed(() => {
    const report = this.report();

    return (
      report !== null &&
      !this.purchase.isRunning() &&
      (this.reportStatus() !== null ||
        report.errorCodes.length > 0 ||
        this.purchase.hasMutationOutcomes())
    );
  });

  // Display helpers

  protected currency(value: number | null): string {
    return value === null
      ? this.translation.t('common.notAvailable')
      : this.localeFormat.formatCurrency(value, 'EGP');
  }

  protected activityName(selection: PlannerSelection): string {
    const event = this.state
      .lastPlan()
      ?.activities.find((activity) => activity.event.id === selection.eventId)?.event;

    return event
      ? this.display.title(event)
      : this.translation.t('planner.timeline.eventId', {
          id: this.localeFormat.formatNumber(selection.eventId),
        });
  }

  protected selectionKey(selection: PlannerSelection): string {
    return getPlannerSelectionKey(selection);
  }

  protected itemStatus(item: PlannerBasketItemResult): string {
    const key: TranslationKey = `planner.basket.${item.status}`;

    return this.translation.t(key);
  }

  protected reviewedQuantity(key: string): number | null {
    return this.purchase.reviewItems().find((item) => item.key === key)?.currentQuantity ?? null;
  }

  protected performPrimaryAction(): void {
    if (!this.primaryEnabled()) {
      return;
    }

    if (this.needsPlanReview()) {
      this.checkPlan.emit();
      return;
    }

    if (this.canPurchase()) {
      this.purchase.start();
    }
  }
}
