import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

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
  // ========================================
  // DEPENDENCIES
  // ========================================

  protected readonly state = inject(DayPlannerStateService);

  protected readonly purchase = inject(DayPlannerBasketService);

  protected readonly translation = inject(TranslationService);

  protected readonly localeFormat = inject(LocaleFormatService);

  protected readonly display = inject(EventDisplayService);

  protected readonly plannerDisplay = inject(DayPlannerDisplayService);

  // ========================================
  // SELECTION STATE
  // ========================================

  protected readonly selectedCount = computed(() => this.state.selectedActivities().length);

  protected readonly hasFlexibleActivity = computed(() => {
    const selected = new Set(this.state.selectedEventIds());

    return (
      this.state
        .plan()
        ?.activities.some(
          (activity) =>
            selected.has(activity.selection.eventId) && activity.scheduleType === 'Flexible',
        ) ?? false
    );
  });

  protected readonly reportStatus = computed<TranslationKey | null>(() => {
    const report = this.purchase.report();

    if (!report) {
      return null;
    }

    switch (report.status) {
      case 'validating':
        return 'planner.basket.validating';

      case 'adding':
        return 'planner.basket.adding';

      case 'validationRejected':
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

  // ========================================
  // PROGRESS
  // ========================================

  protected readonly progress = computed(() => {
    const total = this.purchase.totalCount();

    if (total === 0) {
      return 0;
    }

    // An in-flight uncertain item is not
    // considered processed until completion.

    const processed = this.purchase.isRunning()
      ? this.purchase.addedCount() + this.purchase.failedCount()
      : this.purchase.processedCount();

    return Math.min(100, (processed / total) * 100);
  });

  protected readonly processedCount = computed(() =>
    this.purchase.isRunning()
      ? this.purchase.addedCount() + this.purchase.failedCount()
      : this.purchase.processedCount(),
  );

  // ========================================
  // ACTIVITY DISPLAY
  // ========================================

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
    if (item.status === 'uncertain' && this.purchase.isRunning()) {
      return this.translation.t('planner.basket.adding');
    }

    const key: TranslationKey = `planner.basket.${item.status}`;

    return this.translation.t(key);
  }

  // ========================================
  // REVIEWED BASKET QUANTITY
  // ========================================

  protected reviewedQuantity(key: string): number | null {
    return this.purchase.reviewItems().find((item) => item.key === key)?.currentQuantity ?? null;
  }

  // ========================================
  // START PURCHASE
  // ========================================

  protected addSelected(): void {
    if (this.purchase.canStart()) {
      this.purchase.start();
    }
  }
}
