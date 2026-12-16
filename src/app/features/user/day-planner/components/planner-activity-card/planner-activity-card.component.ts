import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TranslationService } from '../../../../../core/services/translation.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';
import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';

import { EventDisplayService } from '../../../events/services/event-display.service';
import { DayPlannerDisplayService } from '../../services/day-planner-display.service';
import { hasDemoDuration } from '../../helpers/day-planner-demo.helper';
import { PlannerIssuesComponent } from '../planner-issues/planner-issues.component';

import type {
  PlannerActivityResponse,
  PlannerIssue,
  PlannerSelection,
} from '../../models/day-planner.model';

@Component({
  selector: 'app-planner-activity-card',
  standalone: true,
  imports: [RouterLink, PlannerIssuesComponent],
  templateUrl: './planner-activity-card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlannerActivityCardComponent {
  protected readonly translation = inject(TranslationService);
  protected readonly localeFormat = inject(LocaleFormatService);
  protected readonly display = inject(EventDisplayService);
  protected readonly plannerDisplay = inject(DayPlannerDisplayService);

  readonly activity = input.required<PlannerActivityResponse>();
  readonly selection = input.required<PlannerSelection>();
  readonly issues = input<PlannerIssue[]>([]);
  readonly selected = input(false);
  readonly disabled = input(false);
  readonly stale = input(false);
  readonly ageRequirementChanged = input(false);
  readonly basketStatus = input<'added' | 'uncertain' | null>(null);

  readonly lockToggle = output<number>();
  readonly purchaseToggle = output<number>();
  readonly ageConfirmationChange = output<boolean>();
  readonly removeActivity = output<number>();
  readonly editActivity = output<number>();
  readonly replaceActivity = output<number>();

  protected readonly getImageUrl = getImageUrl;
  protected readonly handleImageError = handleImageError;

  protected readonly demoDuration = computed(() => hasDemoDuration(this.activity()));

  protected readonly duration = computed(() =>
    this.stale()
      ? null
      : this.plannerDisplay.durationMinutes(
          this.activity().plannedStart,
          this.activity().plannedEnd,
        ),
  );

  protected readonly minimumAge = computed<number | null>(() => {
    if (this.stale()) {
      return null;
    }

    const age = this.activity().event.minimumAge;

    return typeof age === 'number' && Number.isFinite(age) && age > 0 ? age : null;
  });

  // The draft owns the current confirmation.
  protected readonly ageConfirmed = computed(
    () => this.minimumAge() !== null && this.selection().confirmRestrictions,
  );

  protected readonly needsAgeConfirmation = computed(
    () => this.minimumAge() !== null && !this.ageConfirmed(),
  );

  protected readonly canConfirmAge = computed(
    () => !this.disabled() && !this.stale() && !this.basketStatus() && this.minimumAge() !== null,
  );

  protected readonly canTogglePurchase = computed(
    () => !this.disabled() && !this.basketStatus() && (!this.stale() || this.selected()),
  );

  protected readonly canEdit = computed(() => !this.disabled() && !this.selection().isLocked);

  protected readonly visibleIssues = computed(() => {
    if (this.stale()) {
      return [];
    }

    return this.issues().filter(
      (issue) =>
        issue.scope === 'Plan' &&
        !(
          issue.code === 'DayPlanner.AgeConfirmationRequired' &&
          issue.severity === 'RequiresInput' &&
          this.minimumAge() !== null
        ),
    );
  });

  protected readonly reasons = computed(() =>
    this.stale()
      ? []
      : [
          ...new Set(
            this.activity()
              .reasonCodes.map((code) => this.plannerDisplay.reason(code))
              .filter(Boolean),
          ),
        ],
  );

  protected toggleLock(): void {
    if (!this.disabled()) {
      this.lockToggle.emit(this.selection().eventId);
    }
  }

  protected togglePurchase(): void {
    if (this.canTogglePurchase()) {
      this.purchaseToggle.emit(this.selection().eventId);
    }
  }

  protected confirmAge(confirmed: boolean): void {
    if (this.canConfirmAge() && confirmed !== this.ageConfirmed()) {
      this.ageConfirmationChange.emit(confirmed);
    }
  }

  protected edit(): void {
    if (this.canEdit()) {
      this.editActivity.emit(this.selection().eventId);
    }
  }

  protected replace(): void {
    if (this.canEdit()) {
      this.replaceActivity.emit(this.selection().eventId);
    }
  }

  protected remove(): void {
    if (this.canEdit()) {
      this.removeActivity.emit(this.selection().eventId);
    }
  }
}
