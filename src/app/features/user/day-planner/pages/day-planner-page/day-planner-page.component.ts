import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { RouterLink } from '@angular/router';

import { finalize } from 'rxjs';

import { SessionChangedError } from '../../../../auth/services/auth.service';

import { TranslationService } from '../../../../../core/services/translation.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';
import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import { DayPlannerService } from '../../services/day-planner.service';
import { DayPlannerStateService } from '../../services/day-planner-state.service';
import { DayPlannerDisplayService } from '../../services/day-planner-display.service';
import { DayPlannerBasketService } from '../../services/day-planner-basket.service';

import { PlannerBasketSummaryComponent } from '../../components/planner-basket-summary/planner-basket-summary.component';
import { PlannerWizardComponent } from '../../components/planner-wizard/planner-wizard.component';
import { PlannerTimelineComponent } from '../../components/planner-timeline/planner-timeline.component';
import { PlannerBudgetSummaryComponent } from '../../components/planner-budget-summary/planner-budget-summary.component';
import { PlannerIssuesComponent } from '../../components/planner-issues/planner-issues.component';
import { PlannerOptionsComponent } from '../../components/planner-options/planner-options.component';

import type { PlannerIssue, PlannerMode } from '../../models/day-planner.model';

import type { PlannerEditTarget } from '../../models/day-planner-manual.model';

type RetryOperation = 'generate' | 'validate';

@Component({
  selector: 'app-day-planner-page',
  standalone: true,
  imports: [
    RouterLink,
    PlannerWizardComponent,
    PlannerTimelineComponent,
    PlannerBudgetSummaryComponent,
    PlannerIssuesComponent,
    PlannerOptionsComponent,
    PlannerBasketSummaryComponent,
    SkeletonComponent,
    ErrorStateComponent,
  ],
  templateUrl: './day-planner-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DayPlannerPageComponent implements OnInit {
  // ========================================
  // DEPENDENCIES
  // ========================================

  protected readonly state = inject(DayPlannerStateService);

  protected readonly translation = inject(TranslationService);

  protected readonly localeFormat = inject(LocaleFormatService);

  protected readonly plannerDisplay = inject(DayPlannerDisplayService);

  private readonly api = inject(DayPlannerService);

  protected readonly purchase = inject(DayPlannerBasketService);

  private readonly feedback = inject(UiFeedbackService);

  private readonly destroyRef = inject(DestroyRef);

  // ========================================
  // REQUEST STATE
  // ========================================

  protected readonly requestErrors = signal<string[] | null>(null);

  private readonly retryOperation = signal<RetryOperation>('generate');

  // ========================================
  // MANUAL PLANNING
  // ========================================

  protected readonly manualPanelOpen = signal(false);

  protected readonly manualTarget = signal<PlannerEditTarget | null>(null);

  // ========================================
  // PLAN STATUS
  // ========================================

  protected readonly isSelectionChanged = computed(() => {
    const plan = this.state.plan();

    if (!plan?.validatedAtUtc) {
      return false;
    }

    const current = new Set(this.state.selectedEventIds());

    return (
      current.size !== plan.selectedEventIds.length ||
      plan.selectedEventIds.some((id) => !current.has(id))
    );
  });

  protected readonly planIssues = computed<PlannerIssue[]>(() => {
    const plan = this.state.plan();

    if (!plan) {
      return [];
    }

    return plan.issues.filter((issue) => {
      // Do not present old basket validation
      // results as current after selection changes.

      if (
        this.isSelectionChanged() &&
        (issue.code.startsWith('DayPlanner.Basket') ||
          issue.code === 'DayPlanner.AlreadyInBasket' ||
          issue.code === 'DayPlanner.OtherBasketItems')
      ) {
        return false;
      }

      // Activity-specific issues are
      // displayed on their own cards.

      const activity = plan.activities.find((item) => item.selection.eventId === issue.eventId);

      return !activity?.issues.some(
        (existing) => existing.code === issue.code && existing.severity === issue.severity,
      );
    });
  });

  // ========================================
  // INITIALIZATION
  // ========================================

  ngOnInit(): void {
    this.state.synchronizeSession();

    if (this.state.workspaceOpen() && this.state.mode() === 'manual') {
      this.manualPanelOpen.set(true);
    }
  }

  // ========================================
  // START PLANNING
  // ========================================

  protected startPlanning(mode: PlannerMode): void {
    if (this.state.busy()) {
      return;
    }

    this.state.setMode(mode);

    this.state.setWorkspaceOpen(true);

    if (mode === 'smart') {
      this.generate();
    } else {
      this.openManual();
    }
  }

  // ========================================
  // SMART GENERATION
  // ========================================

  protected generate(): void {
    if (this.state.busy()) {
      return;
    }

    this.closeManual();

    this.state.setMode('smart');

    this.requestErrors.set(null);

    this.retryOperation.set('generate');

    const context = this.state.beginRequest('generate');

    this.api
      .generate({
        settings: this.state.settings(),

        lockedActivities: this.state.lockedActivities(),

        previousActivities: this.state.draft(),
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),

        finalize(() => {
          this.state.finishRequest(context);
        }),
      )
      .subscribe({
        next: (response) => {
          this.state.acceptPlan(response, context);
        },

        error: (error: unknown) => {
          if (this.state.isActiveRequest(context) && !(error instanceof SessionChangedError)) {
            this.requestErrors.set(this.plannerDisplay.errorCodes(error));
          }
        },
      });
  }

  // ========================================
  // VALIDATE CURRENT PLAN
  // ========================================

  protected validate(): void {
    if (this.state.busy() || !this.state.hasDraft()) {
      return;
    }

    this.requestErrors.set(null);

    this.retryOperation.set('validate');

    const context = this.state.beginRequest('validate');

    this.api
      .validate({
        settings: this.state.settings(),

        activities: this.state.draft(),

        selectedEventIds: this.state.selectedEventIds(),
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),

        finalize(() => {
          this.state.finishRequest(context);
        }),
      )
      .subscribe({
        next: (response) => {
          this.state.acceptPlan(response, context);
        },

        error: (error: unknown) => {
          if (this.state.isActiveRequest(context) && !(error instanceof SessionChangedError)) {
            this.requestErrors.set(this.plannerDisplay.errorCodes(error));
          }
        },
      });
  }

  // ========================================
  // ADD MANUAL ACTIVITY
  // ========================================

  protected openManual(): void {
    if (this.state.busy()) {
      return;
    }

    this.state.setMode('manual');

    this.manualTarget.set(null);

    this.manualPanelOpen.set(true);
  }

  // ========================================
  // EDIT EXISTING ACTIVITY
  // ========================================

  protected editActivity(eventId: number): void {
    this.openActivityEditor(eventId, 'edit');
  }

  // ========================================
  // REPLACE EXISTING ACTIVITY
  // ========================================

  protected replaceActivity(eventId: number): void {
    this.openActivityEditor(eventId, 'replace');
  }

  private openActivityEditor(eventId: number, mode: PlannerEditTarget['mode']): void {
    if (this.state.busy()) {
      return;
    }

    const activity = this.state.draft().find((selection) => selection.eventId === eventId);

    if (!activity || activity.isLocked) {
      return;
    }

    this.state.setMode('manual');

    this.manualTarget.set({
      eventId,
      mode,
    });

    this.manualPanelOpen.set(true);
  }

  // ========================================
  // MANUAL EDIT SUCCESS
  // ========================================

  protected onManualApplied(): void {
    this.manualTarget.set(null);

    this.requestErrors.set(null);

    this.feedback.success(
      this.translation.t('planner.manual.saved'),

      this.translation.t('planner.title'),
    );
  }

  // ========================================
  // CLOSE MANUAL PANEL
  // ========================================

  protected closeManual(): void {
    if (this.state.busy()) {
      return;
    }

    this.state.cancelOptionsRequest();

    this.manualPanelOpen.set(false);

    this.manualTarget.set(null);
  }

  // ========================================
  // REMOVE ACTIVITY
  // ========================================

  protected remove(eventId: number): void {
    if (this.state.busy()) {
      return;
    }

    const activity = this.state.draft().find((selection) => selection.eventId === eventId);

    if (!activity || activity.isLocked) {
      return;
    }

    if (this.manualTarget()?.eventId === eventId) {
      this.closeManual();
    }

    this.state.replaceDraft(
      this.state.draft().filter((selection) => selection.eventId !== eventId),
    );

    this.requestErrors.set(null);

    if (this.state.hasDraft()) {
      this.validate();
    }
  }

  // ========================================
  // EDIT SETTINGS
  // ========================================

  protected editSettings(): void {
    if (this.state.busy()) {
      return;
    }

    this.closeManual();

    this.requestErrors.set(null);

    this.state.setStep(1);

    this.state.setWorkspaceOpen(false);
  }

  // ========================================
  // START NEW PLAN
  // ========================================

  protected reset(): void {
    if (this.state.busy()) {
      return;
    }

    this.closeManual();

    this.requestErrors.set(null);

    this.purchase.clearReport();

    this.state.reset();
  }

  // ========================================
  // RETRY FAILED REQUEST
  // ========================================

  protected retry(): void {
    switch (this.retryOperation()) {
      case 'generate':
        this.generate();
        break;

      case 'validate':
        this.validate();
        break;
    }
  }
}
