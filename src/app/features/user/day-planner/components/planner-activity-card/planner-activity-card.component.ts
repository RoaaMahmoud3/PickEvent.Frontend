import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';

import { RouterLink } from '@angular/router';

import { TranslationService } from '../../../../../core/services/translation.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';

import { EventDisplayService } from '../../../events/services/event-display.service';

import { DayPlannerDisplayService } from '../../services/day-planner-display.service';

import { PlannerIssuesComponent } from '../planner-issues/planner-issues.component';

import type { PlannerActivityResponse, PlannerSelection } from '../../models/day-planner.model';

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

  // ========================================
  // INPUTS
  // ========================================

  readonly activity = input.required<PlannerActivityResponse>();

  readonly selection = input.required<PlannerSelection>();

  readonly selected = input(false);

  readonly disabled = input(false);

  readonly stale = input(false);

  readonly basketStatus = input<'added' | 'uncertain' | null>(null);

  // ========================================
  // OUTPUTS
  // ========================================

  readonly lockToggle = output<number>();

  readonly purchaseToggle = output<number>();

  readonly removeActivity = output<number>();

  readonly editActivity = output<number>();

  readonly replaceActivity = output<number>();

  // ========================================
  // DISPLAY
  // ========================================

  protected readonly getImageUrl = getImageUrl;

  protected readonly handleImageError = handleImageError;

  protected readonly duration = computed(() =>
    this.stale()
      ? null
      : this.plannerDisplay.durationMinutes(
          this.activity().plannedStart,
          this.activity().plannedEnd,
        ),
  );

  protected readonly reasons = computed(() =>
    this.activity()
      .reasonCodes.map((code) => this.plannerDisplay.reason(code))
      .filter(Boolean),
  );

  protected toggleLock(): void {
    if (!this.disabled()) {
      this.lockToggle.emit(this.selection().eventId);
    }
  }

  protected togglePurchase(): void {
    if (!this.disabled() && !this.basketStatus()) {
      this.purchaseToggle.emit(this.selection().eventId);
    }
  }

  protected remove(): void {
    if (!this.disabled() && !this.selection().isLocked) {
      this.removeActivity.emit(this.selection().eventId);
    }
  }
  // ========================================
  // EDIT ACTIVITY
  // ========================================

  protected edit(): void {
    if (!this.disabled() && !this.selection().isLocked) {
      this.editActivity.emit(this.selection().eventId);
    }
  }

  // ========================================
  // REPLACE ACTIVITY
  // ========================================

  protected replace(): void {
    if (!this.disabled() && !this.selection().isLocked) {
      this.replaceActivity.emit(this.selection().eventId);
    }
  }
}
