import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { TranslationService } from '../../../../../core/services/translation.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import type { TranslationKey } from '../../../../../core/localization/translations';

import type {
  PlannerTransitionResponse,
  PlannerTravelStatus,
} from '../../models/day-planner.model';

const TRAVEL_ISSUE_KEYS: Partial<Record<PlannerTravelStatus, TranslationKey>> = {
  NotChecked: 'DayPlanner.TravelNotChecked',

  LocationNotFound: 'DayPlanner.UnknownLocation',

  AmbiguousLocation: 'DayPlanner.AmbiguousLocation',

  NoRoute: 'DayPlanner.NoTravelRoute',

  Timeout: 'DayPlanner.TravelTimeout',

  QuotaExceeded: 'DayPlanner.TravelQuotaExceeded',

  ProviderUnavailable: 'DayPlanner.TravelUnavailable',

  SearchLimited: 'DayPlanner.TravelSearchLimited',
};

@Component({
  selector: 'app-planner-transition',
  standalone: true,
  templateUrl: './planner-transition.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlannerTransitionComponent {
  // ========================================
  // DEPENDENCIES
  // ========================================

  protected readonly translation = inject(TranslationService);

  protected readonly localeFormat = inject(LocaleFormatService);

  // ========================================
  // INPUTS
  // ========================================

  readonly transition = input.required<PlannerTransitionResponse>();

  readonly routeLabel = input<string | null>(null);

  readonly usesLiveTraffic = input(false);

  // ========================================
  // TRAVEL VERIFICATION
  // ========================================

  protected readonly isVerified = computed(() => {
    const value = this.transition();

    return (
      value.travelStatus === 'Success' &&
      this.isNonNegativeNumber(value.travelMinutes) &&
      this.isNonNegativeNumber(value.distanceMeters) &&
      this.isNonNegativeNumber(value.safetyMinutes) &&
      this.isNonNegativeNumber(value.requiredGapMinutes)
    );
  });

  protected readonly isSameLocation = computed(() => {
    const value = this.transition();

    return (
      this.isVerified() &&
      value.travelMinutes === 0 &&
      value.distanceMeters === 0 &&
      value.safetyMinutes === 0
    );
  });

  // ========================================
  // TRANSITION STATUS
  // ========================================

  protected readonly isFeasible = computed(
    () => this.isVerified() && this.transition().isFeasible === true,
  );

  protected readonly isConflict = computed(() => this.transition().isFeasible === false);

  protected readonly statusKey = computed<TranslationKey>(() => {
    if (this.isConflict()) {
      return 'planner.travel.conflict';
    }

    if (this.isFeasible()) {
      return 'planner.travel.feasible';
    }

    return 'planner.travel.pending';
  });

  protected readonly issueKey = computed<TranslationKey | null>(() => {
    if (this.isVerified()) {
      return null;
    }

    return TRAVEL_ISSUE_KEYS[this.transition().travelStatus] ?? 'DayPlanner.TravelUnavailable';
  });

  // ========================================
  // DISPLAY VALUES
  // ========================================

  protected readonly shortfallMinutes = computed<number | null>(() => {
    const value = this.transition();

    if (
      !this.isVerified() ||
      value.requiredGapMinutes === null ||
      !Number.isFinite(value.actualGapMinutes)
    ) {
      return null;
    }

    // Display-only difference.
    // Scheduling feasibility remains server-controlled.

    const difference = value.requiredGapMinutes - value.actualGapMinutes;

    return difference > 0 ? difference : null;
  });

  protected readonly overlapMinutes = computed<number | null>(() => {
    const actual = this.transition().actualGapMinutes;

    return Number.isFinite(actual) && actual < 0 ? Math.abs(actual) : null;
  });

  // ========================================
  // LOCALIZED FORMATTING
  // ========================================

  protected minutes(value: number | null): string {
    if (!this.isNonNegativeNumber(value)) {
      return this.translation.t('common.notAvailable');
    }

    return this.translation.t('planner.minutes', {
      value: this.localeFormat.formatNumber(value, {
        maximumFractionDigits: 2,
      }),
    });
  }

  protected distance(value: number | null): string {
    if (!this.isNonNegativeNumber(value)) {
      return this.translation.t('common.notAvailable');
    }

    return this.translation.t('planner.travel.kilometers', {
      value: this.localeFormat.formatNumber(value / 1000, {
        maximumFractionDigits: 2,
      }),
    });
  }

  // ========================================
  // NUMBER VALIDATION
  // ========================================

  private isNonNegativeNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0;
  }
}
