import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { TranslationService } from '../../../../../core/services/translation.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import type { TranslationKey } from '../../../../../core/localization/translations';

import type {
  PlannerIssue,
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

// Presentation ownership only. This does not change validation rules.
export function transitionOwnsIssue(
  issue: PlannerIssue,
  transition: PlannerTransitionResponse,
): boolean {
  if (
    issue.scope !== 'Plan' ||
    issue.severity !== 'Error' ||
    issue.eventId === null ||
    transition.isFeasible === true
  ) {
    return false;
  }

  const matchesEndpoint =
    (issue.eventId === transition.fromEventId && issue.sessionId === transition.fromSessionId) ||
    (issue.eventId === transition.toEventId && issue.sessionId === transition.toSessionId);

  if (!matchesEndpoint) {
    return false;
  }

  const actual = transition.actualGapMinutes;

  if (issue.code === 'DayPlanner.TimelineConflict') {
    // A negative gap represents an actual activity overlap.
    if (actual < 0) {
      return issue.limit === null && issue.actual === null;
    }

    // A non-overlapping transition may still have insufficient rest.
    return (
      actual < transition.breakMinutes &&
      issue.limit === transition.breakMinutes &&
      issue.actual === actual
    );
  }

  if (issue.code === 'DayPlanner.InsufficientTravelTime') {
    return (
      transition.travelStatus === 'Success' &&
      transition.requiredGapMinutes !== null &&
      actual >= transition.breakMinutes &&
      actual < transition.requiredGapMinutes &&
      issue.limit === transition.requiredGapMinutes &&
      issue.actual === actual
    );
  }

  // When the rest time already fails, the backend reports
  // a timeline conflict rather than a route failure.
  if (actual < transition.breakMinutes) {
    return false;
  }

  return (
    transition.travelStatus !== 'Success' &&
    issue.code === TRAVEL_ISSUE_KEYS[transition.travelStatus] &&
    issue.limit === null &&
    issue.actual === null
  );
}

@Component({
  selector: 'app-planner-transition',
  standalone: true,
  templateUrl: './planner-transition.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlannerTransitionComponent {
  protected readonly translation = inject(TranslationService);
  protected readonly localeFormat = inject(LocaleFormatService);

  readonly transition = input.required<PlannerTransitionResponse>();
  readonly routeLabel = input<string | null>(null);
  readonly usesLiveTraffic = input(false);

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

  protected readonly isFeasible = computed(
    () => this.isVerified() && this.transition().isFeasible === true,
  );

  protected readonly isConflict = computed(() => this.transition().isFeasible === false);

  protected readonly statusKey = computed<TranslationKey>(() => {
    if (this.isConflict()) {
      return 'planner.travel.conflict';
    }

    return this.isFeasible() ? 'planner.travel.feasible' : 'planner.travel.pending';
  });

  protected readonly overlapMinutes = computed<number | null>(() => {
    const actual = this.transition().actualGapMinutes;

    return Number.isFinite(actual) && actual < 0 ? Math.abs(actual) : null;
  });

  protected readonly shortfallMinutes = computed<number | null>(() => {
    const value = this.transition();

    if (
      !this.isVerified() ||
      value.requiredGapMinutes === null ||
      !Number.isFinite(value.actualGapMinutes) ||
      value.actualGapMinutes < 0
    ) {
      return null;
    }

    const shortfall = value.requiredGapMinutes - value.actualGapMinutes;

    return shortfall > 0 ? shortfall : null;
  });

  protected readonly issueKey = computed<TranslationKey | null>(() => {
    const value = this.transition();

    if (this.overlapMinutes() !== null) {
      return null;
    }

    if (value.actualGapMinutes < value.breakMinutes) {
      return 'DayPlanner.TimelineConflict';
    }

    if (this.isVerified()) {
      return this.isConflict() ? 'DayPlanner.InsufficientTravelTime' : null;
    }

    return TRAVEL_ISSUE_KEYS[value.travelStatus] ?? 'DayPlanner.TravelUnavailable';
  });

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

  private isNonNegativeNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0;
  }
}
