import { DOCUMENT } from '@angular/common';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { AuthService, SessionChangedError } from '../../../../auth/services/auth.service';
import { TranslationService } from '../../../../../core/services/translation.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';
import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';
import type { TranslationKey } from '../../../../../core/localization/translations';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import { DayPlannerService } from '../../services/day-planner.service';
import { DayPlannerStateService } from '../../services/day-planner-state.service';
import { DayPlannerDisplayService } from '../../services/day-planner-display.service';
import { DayPlannerBasketService } from '../../services/day-planner-basket.service';

import { PlannerBasketSummaryComponent } from '../../components/planner-basket-summary/planner-basket-summary.component';
import { PlannerWizardComponent } from '../../components/planner-wizard/planner-wizard.component';
import { PlannerTimelineComponent } from '../../components/planner-timeline/planner-timeline.component';
import { PlannerIssuesComponent } from '../../components/planner-issues/planner-issues.component';
import { PlannerOptionsComponent } from '../../components/planner-options/planner-options.component';

import { PLANNER_CITIES } from '../../constants/day-planner.constants';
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
    PlannerIssuesComponent,
    PlannerOptionsComponent,
    PlannerBasketSummaryComponent,
    SkeletonComponent,
    ErrorStateComponent,
  ],
  templateUrl: './day-planner-page.component.html',
  styleUrl: './day-planner-page.component.css',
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
  protected readonly purchase = inject(DayPlannerBasketService);

  private readonly api = inject(DayPlannerService);
  private readonly auth = inject(AuthService);
  private readonly feedback = inject(UiFeedbackService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);

  // ========================================
  // WORKSPACE STATE
  // ========================================

  protected readonly requestErrors = signal<string[] | null>(null);
  protected readonly reviewRequired = signal(false);

  private readonly retryOperation = signal<RetryOperation>('generate');

  protected readonly manualPanelOpen = signal(false);
  protected readonly manualTarget = signal<PlannerEditTarget | null>(null);

  private readonly manualDialog = viewChild<ElementRef<HTMLDialogElement>>('manualDialog');
  private readonly workspaceHeading = viewChild<ElementRef<HTMLElement>>('workspaceHeading');

  private dialogOpener: HTMLElement | null = null;
  private previousOverflow: string | null = null;

  // ========================================
  // COMPUTED WORKSPACE INFORMATION
  // ========================================

  protected readonly cityName = computed(() => {
    const city = PLANNER_CITIES.find((item) => item.id === this.state.settings().cityId);

    return city ? this.translation.t(city.nameKey) : '';
  });

  protected readonly activityLimitReached = computed(
    () => this.state.draft().length >= this.state.settings().maxActivities,
  );

  protected readonly generationOutcome = computed<TranslationKey | null>(() => {
    const plan = this.state.plan();

    if (
      !plan ||
      this.reviewRequired() ||
      this.state.rejectedGeneration() !== null ||
      plan.validatedAtUtc !== null
    ) {
      return null;
    }

    switch (plan.status) {
      case 'PartialPlan':
        return 'planner.workspace.partialOutcome';
      case 'NoMatches':
        return 'planner.status.NoMatches';
      default:
        return null;
    }
  });

  protected readonly searchNotice = computed<TranslationKey | null>(() => {
    const plan = this.state.plan();

    if (
      !plan ||
      plan.validatedAtUtc !== null ||
      this.reviewRequired() ||
      this.state.rejectedGeneration() !== null
    ) {
      return null;
    }

    if (
      plan.status !== 'Generated' &&
      plan.status !== 'PartialPlan' &&
      plan.status !== 'NoMatches'
    ) {
      return null;
    }

    const searchCodes = new Set(
      plan.issues.filter((issue) => issue.scope === 'Search').map((issue) => issue.code),
    );

    // Candidate exclusions are search diagnostics, not individual plan failures.

    if (plan.alternativeType === 'Repeated' || searchCodes.has('DayPlanner.NoAlternativePlan')) {
      return 'DayPlanner.NoAlternativePlan';
    }

    if (plan.searchLimited || searchCodes.has('DayPlanner.SearchLimited')) {
      return 'DayPlanner.SearchLimited';
    }

    if (searchCodes.has('DayPlanner.ManualInputAvailable') && !this.activityLimitReached()) {
      return 'DayPlanner.ManualInputAvailable';
    }

    return null;
  });

  // ========================================
  // PLAN AND REGENERATION ISSUES
  // ========================================

  protected readonly planIssues = computed<PlannerIssue[]>(() => {
    const plan = this.state.plan();

    if (!plan || this.state.rejectedGeneration() !== null) {
      return [];
    }

    const draftIds = new Set(this.state.draft().map((selection) => selection.eventId));

    return plan.issues.filter((issue) => {
      if (issue.scope !== 'Plan') {
        return false;
      }

      // Timeline activities and transitions own their contextual issues.

      if (issue.eventId !== null && draftIds.has(issue.eventId)) {
        return false;
      }

      if (
        issue.code === 'DayPlanner.EstimatedTotalExcludesExtras' ||
        issue.code === 'DayPlanner.TotalExcludesUnresolved'
      ) {
        return false;
      }

      if (
        issue.code === 'DayPlanner.BudgetExceeded' &&
        !plan.isWithinBudget &&
        plan.remainingBudget !== null
      ) {
        return false;
      }

      if (issue.code === 'DayPlanner.NoActivities' && !this.state.hasDraft()) {
        return false;
      }

      return true;
    });
  });

  protected readonly rejectedIssues = computed<PlannerIssue[]>(() => {
    const rejected = this.state.rejectedGeneration();

    if (!rejected) {
      return [];
    }

    const seen = new Set<string>();

    return rejected.issues.filter((issue) => {
      if (issue.scope !== 'Plan') {
        return false;
      }

      if (
        issue.code === 'DayPlanner.AgeConfirmationRequired' &&
        issue.severity === 'RequiresInput'
      ) {
        return false;
      }

      if (
        issue.code === 'DayPlanner.EstimatedTotalExcludesExtras' ||
        issue.code === 'DayPlanner.TotalExcludesUnresolved'
      ) {
        return false;
      }

      const key = JSON.stringify([issue.code, issue.severity, issue.limit, issue.actual]);

      if (seen.has(key)) {
        return false;
      }

      seen.add(key);

      return true;
    });
  });

  protected readonly stickySummary = computed(
    () =>
      !this.purchase.hasMutationOutcomes() &&
      this.state.uncertainKeys().length === 0 &&
      this.purchase.currentPurchaseIssues().length === 0,
  );

  // ========================================
  // CONSTRUCTOR AND LIFECYCLE
  // ========================================

  constructor() {
    afterRenderEffect(() => {
      const dialog = this.manualDialog()?.nativeElement;
      const open = this.manualPanelOpen();

      if (!dialog) {
        return;
      }

      if (open && !dialog.open) {
        this.lockPageScroll();
        dialog.showModal();
      } else if (!open && dialog.open) {
        dialog.close();
        this.unlockPageScroll();
        this.restoreFocus();
      }
    });

    this.destroyRef.onDestroy(() => {
      const dialog = this.manualDialog()?.nativeElement;

      if (dialog?.open) {
        dialog.close();
      }

      this.unlockPageScroll();
      this.dialogOpener = null;
    });
  }

  ngOnInit(): void {
    this.state.synchronizeSession();

    this.auth.sessionChanges$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.requestErrors.set(null);
      this.reviewRequired.set(false);
      this.manualPanelOpen.set(false);
      this.manualTarget.set(null);
      this.dialogOpener = null;
      this.validateRestoredDraft();
    });

    this.validateRestoredDraft();

    if (this.state.workspaceOpen() && this.state.mode() === 'manual' && !this.state.hasDraft()) {
      this.manualPanelOpen.set(true);
    }
  }

  private validateRestoredDraft(): void {
    if (
      this.state.workspaceOpen() &&
      this.state.hasDraft() &&
      !this.state.hasCurrentPlan() &&
      !this.state.busy()
    ) {
      this.validate();
    }
  }

  // ========================================
  // PLANNING OPERATIONS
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
        settings: structuredClone(this.state.settings()),
        lockedActivities: structuredClone(this.state.lockedActivities()),
        previousActivities: structuredClone(this.state.draft()),
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.state.finishRequest(context)),
      )
      .subscribe({
        next: (response) => {
          if (!this.state.isCurrentRequest(context)) {
            return;
          }

          const accepted = this.state.acceptPlan(response, context);

          this.reviewRequired.set(!accepted);
        },
        error: (error: unknown) => {
          if (this.state.isActiveRequest(context) && !(error instanceof SessionChangedError)) {
            this.reviewRequired.set(true);
            this.requestErrors.set(this.plannerDisplay.errorCodes(error));
          }
        },
      });
  }

  protected validate(): void {
    if (this.state.busy() || !this.state.hasDraft()) {
      return;
    }

    this.requestErrors.set(null);
    this.retryOperation.set('validate');

    const context = this.state.beginRequest('validate');

    this.api
      .validate({
        settings: structuredClone(this.state.settings()),
        activities: structuredClone(this.state.draft()),

        // Itinerary validation does not authorize a purchase.
        selectedEventIds: [],
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.state.finishRequest(context)),
      )
      .subscribe({
        next: (response) => {
          if (!this.state.isCurrentRequest(context)) {
            return;
          }

          const accepted = this.state.acceptPlan(response, context);

          this.reviewRequired.set(!accepted);
        },
        error: (error: unknown) => {
          if (this.state.isActiveRequest(context) && !(error instanceof SessionChangedError)) {
            this.reviewRequired.set(true);
            this.requestErrors.set(this.plannerDisplay.errorCodes(error));
          }
        },
      });
  }

  // ========================================
  // MANUAL PLANNING ACTIONS
  // ========================================

  protected openManual(): void {
    if (this.state.busy() || this.manualPanelOpen() || this.activityLimitReached()) {
      return;
    }

    this.captureDialogOpener();
    this.state.setMode('manual');
    this.manualTarget.set(null);
    this.manualPanelOpen.set(true);
  }

  protected editActivity(eventId: number): void {
    this.openActivityEditor(eventId, 'edit');
  }

  protected replaceActivity(eventId: number): void {
    this.openActivityEditor(eventId, 'replace');
  }

  protected onManualApplied(): void {
    this.closeManual();
    this.requestErrors.set(null);
    this.reviewRequired.set(false);

    this.feedback.success(
      this.translation.t('planner.manual.saved'),
      this.translation.t('planner.title'),
    );
  }

  protected cancelManualDialog(event: Event): void {
    // Escape follows the same cancellation rules as the explicit close action.

    event.preventDefault();
    this.closeManual();
  }

  protected closeManual(): void {
    if (this.state.busy()) {
      return;
    }

    this.state.cancelOptionsRequest();
    this.manualPanelOpen.set(false);
    this.manualTarget.set(null);
  }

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
    } else {
      this.reviewRequired.set(false);
    }
  }

  // ========================================
  // WORKSPACE ACTIONS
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

  protected reset(): void {
    if (this.state.busy()) {
      return;
    }

    this.closeManual();
    this.requestErrors.set(null);
    this.reviewRequired.set(false);
    this.purchase.clearReport();
    this.state.reset();
  }

  protected retry(): void {
    if (this.state.busy() || this.manualPanelOpen()) {
      return;
    }

    if (this.retryOperation() === 'generate') {
      this.generate();
    } else {
      this.validate();
    }
  }

  // ========================================
  // MANUAL DIALOG MANAGEMENT
  // ========================================

  private openActivityEditor(eventId: number, mode: PlannerEditTarget['mode']): void {
    if (this.state.busy() || this.manualPanelOpen()) {
      return;
    }

    const activity = this.state.draft().find((selection) => selection.eventId === eventId);

    if (!activity || activity.isLocked) {
      return;
    }

    this.captureDialogOpener();
    this.state.setMode('manual');
    this.manualTarget.set({ eventId, mode });
    this.manualPanelOpen.set(true);
  }

  private captureDialogOpener(): void {
    const active = this.document.activeElement;

    this.dialogOpener = active instanceof HTMLElement ? active : null;
  }

  private lockPageScroll(): void {
    if (this.previousOverflow !== null) {
      return;
    }

    const style = this.document.documentElement.style;

    this.previousOverflow = style.overflow;
    style.overflow = 'hidden';
  }

  private unlockPageScroll(): void {
    if (this.previousOverflow === null) {
      return;
    }

    this.document.documentElement.style.overflow = this.previousOverflow;
    this.previousOverflow = null;
  }

  private restoreFocus(): void {
    const opener = this.dialogOpener;

    this.dialogOpener = null;

    if (opener?.isConnected && !opener.matches(':disabled')) {
      opener.focus({ preventScroll: true });
      return;
    }

    this.workspaceHeading()?.nativeElement.focus({ preventScroll: true });
  }
}
