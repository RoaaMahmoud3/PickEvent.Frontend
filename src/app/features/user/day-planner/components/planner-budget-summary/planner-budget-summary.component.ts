import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { TranslationService } from '../../../../../core/services/translation.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import { DayPlannerStateService } from '../../services/day-planner-state.service';

@Component({
  selector: 'app-planner-budget-summary',
  standalone: true,
  templateUrl: './planner-budget-summary.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlannerBudgetSummaryComponent {
  protected readonly state = inject(DayPlannerStateService);

  protected readonly translation = inject(TranslationService);

  protected readonly localeFormat = inject(LocaleFormatService);

  // ========================================
  // BUDGET STATE
  // ========================================

  protected readonly budget = computed(() => this.state.settings().totalBudget);

  protected readonly total = computed(() => this.state.plan()?.totalPrice ?? null);

  protected readonly remaining = computed(() => this.state.plan()?.remainingBudget ?? null);

  protected readonly isIncomplete = computed(() => {
    const plan = this.state.plan();

    return !plan || plan.unresolvedSelections.length > 0;
  });

  // ========================================
  // SELECTED ACTIVITY TOTAL
  // ========================================

  protected readonly selectedTotal = computed<number | null>(() => {
    const plan = this.state.plan();

    if (!plan) {
      return null;
    }

    const ids = new Set(this.state.selectedEventIds());

    const selected = plan.activities.filter((activity) => ids.has(activity.selection.eventId));

    if (selected.length !== ids.size) {
      return null;
    }

    // Sum server-calculated activity totals.
    // Do not calculate ticket prices in Angular.

    const cents = selected.reduce(
      (total, activity) => total + Math.round(activity.totalPrice * 100),
      0,
    );

    return cents / 100;
  });

  protected currency(value: number | null): string {
    return value === null
      ? this.translation.t('common.notAvailable')
      : this.localeFormat.formatCurrency(value, 'EGP');
  }
}
