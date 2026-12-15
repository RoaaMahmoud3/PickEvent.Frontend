import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  OnChanges,
  output,
  signal,
  untracked,
} from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { finalize, type Subscription } from 'rxjs';

import { SessionChangedError } from '../../../../auth/services/auth.service';

import { LanguageService } from '../../../../../core/services/language.service';
import { TranslationService } from '../../../../../core/services/translation.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import type { TranslationKey } from '../../../../../core/localization/translations';

import { EventDisplayService } from '../../../events/services/event-display.service';
import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import { DayPlannerService } from '../../services/day-planner.service';
import { DayPlannerStateService } from '../../services/day-planner-state.service';
import { DayPlannerDisplayService } from '../../services/day-planner-display.service';

import { DAY_PLANNER_LIMITS } from '../../constants/day-planner.constants';

import { PlannerIssuesComponent } from '../planner-issues/planner-issues.component';
import { PlannerActivityEditorComponent } from '../planner-activity-editor/planner-activity-editor.component';

import {
  PlannerTransitionComponent,
  transitionOwnsIssue,
} from '../planner-transition/planner-transition.component';

import type { PlannerEditTarget } from '../../models/day-planner-manual.model';

import type {
  DayPlanResponse,
  PlannerEligibility,
  PlannerIssue,
  PlannerManualProposalInput,
  PlannerOptionResponse,
  PlannerOptionsResponse,
  PlannerSelection,
  PlannerTransitionResponse,
} from '../../models/day-planner.model';

@Component({
  selector: 'app-planner-options',
  standalone: true,
  imports: [
    RouterLink,
    SkeletonComponent,
    ErrorStateComponent,
    PlannerIssuesComponent,
    PlannerActivityEditorComponent,
    PlannerTransitionComponent,
  ],
  templateUrl: './planner-options.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlannerOptionsComponent implements OnChanges {
  protected readonly state = inject(DayPlannerStateService);
  protected readonly translation = inject(TranslationService);
  protected readonly localeFormat = inject(LocaleFormatService);
  protected readonly display = inject(EventDisplayService);
  protected readonly plannerDisplay = inject(DayPlannerDisplayService);

  private readonly language = inject(LanguageService);
  private readonly api = inject(DayPlannerService);
  private readonly destroyRef = inject(DestroyRef);

  readonly target = input<PlannerEditTarget | null>(null);
  readonly applied = output<void>();
  readonly closed = output<void>();

  // Browsing state

  protected readonly eventId = signal<number | null>(null);
  protected readonly pageNumber = signal(1);
  protected readonly response = signal<PlannerOptionsResponse | null>(null);
  protected readonly requestErrors = signal<string[] | null>(null);

  private readonly reloadVersion = signal(0);
  private completedQueryKey: string | null = null;

  // Editor state

  protected readonly editingOption = signal<PlannerOptionResponse | null>(null);
  protected readonly proposal = signal<PlannerOptionResponse | null>(null);
  protected readonly proposalInput = signal<PlannerManualProposalInput | null>(null);
  protected readonly proposalErrors = signal<string[]>([]);
  private proposalSubscription: Subscription | null = null;

  protected readonly validationIssues = signal<PlannerIssue[]>([]);
  protected readonly validationErrors = signal<string[] | null>(null);
  protected readonly editRejected = signal(false);

  private readonly rejectedPlan = signal<DayPlanResponse | null>(null);

  private editorRevision: number | null = null;
  private editorOptionsRevision: number | null = null;
  private editorLanguageVersion: number | null = null;

  protected readonly previousSelection = computed(
    () =>
      this.state.draft().find((selection) => selection.eventId === this.target()?.eventId) ?? null,
  );

  protected readonly limitReached = computed(
    () =>
      this.target() === null && this.state.draft().length >= this.state.settings().maxActivities,
  );

  protected readonly targetLocked = computed(
    () =>
      this.target() !== null &&
      (!this.previousSelection() || this.previousSelection()?.isLocked === true),
  );

  protected readonly getImageUrl = getImageUrl;
  protected readonly handleImageError = handleImageError;

  private readonly queryKey = computed(() => {
    const target = this.target();

    return JSON.stringify([
      this.state.optionsRevision(),
      this.language.languageVersion(),
      this.reloadVersion(),
      this.eventId(),
      this.pageNumber(),
      target?.eventId ?? null,
      target?.mode ?? null,
    ]);
  });

  protected readonly rejectedTransitions = computed(() =>
    (this.rejectedPlan()?.transitions ?? []).filter(
      (transition) =>
        transition.isFeasible !== true &&
        (transition.travelStatus !== 'NotChecked' || transition.isFeasible === false),
    ),
  );

  protected readonly usesLiveTraffic = computed(
    () => this.rejectedPlan()?.usesLiveTraffic ?? false,
  );

  constructor() {
    // Local purchase interactions do not discard unsaved editor inputs.
    effect(() => {
      const revision = this.state.revision();
      const optionsRevision = this.state.optionsRevision();
      const languageVersion = this.language.languageVersion();

      untracked(() => {
        this.refreshEditorRevision(revision, optionsRevision, languageVersion);
      });
    });

    // Options requests depend on planning inputs, not purchase interactions.
    effect((onCleanup) => {
      const queryKey = this.queryKey();
      const busy = this.state.busy();
      const blocked = this.limitReached() || this.targetLocked();

      if (busy) {
        return;
      }

      untracked(() => {
        if (blocked) {
          this.completedQueryKey = null;
          this.response.set(null);
          this.requestErrors.set(null);

          return;
        }

        if (
          this.completedQueryKey === queryKey &&
          (this.response() !== null || this.requestErrors() !== null)
        ) {
          return;
        }

        this.completedQueryKey = null;
        this.response.set(null);
        this.requestErrors.set(null);

        const context = this.state.beginOptionsRequest();
        const target = this.target();

        const subscription = this.api
          .getOptions({
            settings: structuredClone(this.state.settings()),
            draftActivities: structuredClone(this.state.draft()),
            replaceEventId: target?.eventId ?? null,
            eventId: this.eventId(),
            pageNumber: this.pageNumber(),
            pageSize: DAY_PLANNER_LIMITS.defaultPageSize,
            catalogOnly: true,
          })
          .pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => {
              this.state.finishOptionsRequest(context);
            }),
          )
          .subscribe({
            next: (result) => {
              if (this.state.isCurrentOptionsRequest(context) && this.queryKey() === queryKey) {
                this.completedQueryKey = queryKey;
                this.response.set(result);
              }
            },

            error: (error: unknown) => {
              if (
                this.state.isCurrentOptionsRequest(context) &&
                this.queryKey() === queryKey &&
                !(error instanceof SessionChangedError)
              ) {
                this.completedQueryKey = queryKey;

                this.requestErrors.set(this.plannerDisplay.errorCodes(error));
              }
            },
          });

        onCleanup(() => subscription.unsubscribe());
      });
    });
  }

  ngOnChanges(): void {
    const target = this.target();

    this.closeEditor();
    this.eventId.set(target?.mode === 'edit' ? target.eventId : null);
    this.pageNumber.set(1);
  }

  protected openEvent(eventId: number): void {
    if (
      this.state.busy() ||
      this.state.optionsLoading() ||
      !this.isCurrentCatalog() ||
      !this.response()?.items.some((item) => item.event.id === eventId)
    ) {
      return;
    }

    this.closeEditor();
    this.eventId.set(eventId);
    this.pageNumber.set(1);
  }

  protected backToEvents(): void {
    if (this.state.busy() || this.target()?.mode === 'edit') {
      return;
    }

    this.closeEditor();
    this.eventId.set(null);
    this.pageNumber.set(1);
  }

  protected changePage(page: number): void {
    const result = this.response();

    if (
      this.state.busy() ||
      this.state.optionsLoading() ||
      !this.isCurrentCatalog() ||
      !result ||
      page < 1 ||
      page > result.totalPages ||
      page === this.pageNumber()
    ) {
      return;
    }

    this.closeEditor();
    this.pageNumber.set(page);
  }

  protected retry(): void {
    if (!this.state.busy() && !this.state.optionsLoading()) {
      this.closeEditor();
      this.reloadVersion.update((value) => value + 1);
    }
  }

  private isCurrentCatalog(): boolean {
    return (
      this.completedQueryKey !== null &&
      this.completedQueryKey === this.queryKey() &&
      this.response() !== null
    );
  }

  protected chooseOption(option: PlannerOptionResponse): void {
    this.state.synchronizeSession();

    if (
      this.state.busy() ||
      this.state.optionsLoading() ||
      !this.isCurrentCatalog() ||
      this.planningEligibility(option) === 'Unavailable' ||
      this.targetLocked() ||
      this.limitReached() ||
      !this.response()?.items.includes(option)
    ) {
      return;
    }

    this.editorRevision = this.state.revision();
    this.editorOptionsRevision = this.state.optionsRevision();
    this.editorLanguageVersion = this.language.languageVersion();

    if (!option.session) return;

    const previous = this.previousSelection();
    const matching =
      previous !== null &&
      previous.eventId === option.event.id &&
      previous.sessionId === option.session.id &&
      previous.ticketPackageId === (option.package?.id ?? null);

    const previousActivity = matching
      ? this.state
          .plan()
          ?.activities.find(
            (activity) =>
              activity.selection.eventId === previous.eventId &&
              activity.selection.sessionId === previous.sessionId &&
              activity.selection.ticketPackageId === previous.ticketPackageId,
          )
      : null;

    const duration =
      matching && option.isEstimatedDuration
        ? (previous.plannedVisitDurationMinutes ??
          (previous.confirmEstimatedDuration && previousActivity?.isEstimatedDuration
            ? this.plannerDisplay.durationMinutes(
                previousActivity.plannedStart,
                previousActivity.plannedEnd,
              )
            : null))
        : null;

    this.clearValidationFeedback();
    this.editingOption.set(option);
    this.fetchProposal({
      sessionId: option.session.id,
      ticketPackageId: option.package?.id ?? null,
      preferredStart: matching ? previous.plannedStart : null,
      visitDurationMinutes: duration,
      confirmVisitorCategory: matching && previous.confirmVisitorCategory,
    });
  }

  // ========================================
  // EXACT MANUAL PROPOSAL
  // ========================================

  protected fetchProposal(input: PlannerManualProposalInput): void {
    this.state.synchronizeSession();

    const option = this.editingOption();
    if (
      !option ||
      !this.isCurrentCatalog() ||
      this.state.busy() ||
      this.targetLocked() ||
      this.limitReached() ||
      input.sessionId !== option.session?.id ||
      input.ticketPackageId !== (option.package?.id ?? null) ||
      !this.refreshEditorRevision(
        this.state.revision(),
        this.state.optionsRevision(),
        this.language.languageVersion(),
      )
    ) {
      return;
    }

    this.proposalSubscription?.unsubscribe();
    this.proposalSubscription = null;
    this.proposal.set(null);
    this.proposalErrors.set([]);
    this.proposalInput.set(structuredClone(input));
    this.clearValidationFeedback();

    const context = this.state.beginOptionsRequest();
    const requested = this.proposalInput();

    this.proposalSubscription = this.api
      .getOptions({
        settings: structuredClone(this.state.settings()),
        draftActivities: structuredClone(this.state.draft()),
        replaceEventId: this.target()?.eventId ?? null,
        eventId: option.event.id,
        pageNumber: 1,
        pageSize: 1,
        proposal: structuredClone(input),
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.state.finishOptionsRequest(context)),
      )
      .subscribe({
        next: (result) => {
          if (
            !this.state.isCurrentOptionsRequest(context) ||
            this.editingOption() !== option ||
            this.proposalInput() !== requested
          )
            return;

          const exact = result.items.length === 1 ? result.items[0] : null;
          if (
            !exact ||
            exact.event.id !== option.event.id ||
            exact.session?.id !== input.sessionId ||
            (exact.package?.id ?? null) !== input.ticketPackageId
          ) {
            this.proposalErrors.set(['DayPlanner.InvalidSelection']);
            return;
          }

          this.proposal.set(exact);
        },
        error: (error: unknown) => {
          if (
            this.state.isCurrentOptionsRequest(context) &&
            this.editingOption() === option &&
            this.proposalInput() === requested &&
            !(error instanceof SessionChangedError)
          ) {
            this.proposalErrors.set(this.plannerDisplay.errorCodes(error));
          }
        },
      });
  }

  protected closeEditor(): void {
    this.proposalSubscription?.unsubscribe();
    this.proposalSubscription = null;
    this.editingOption.set(null);
    this.proposal.set(null);
    this.proposalInput.set(null);
    this.proposalErrors.set([]);

    this.editorRevision = null;
    this.editorOptionsRevision = null;
    this.editorLanguageVersion = null;

    this.clearValidationFeedback();
  }

  protected clearValidationFeedback(): void {
    this.validationIssues.set([]);
    this.validationErrors.set(null);
    this.editRejected.set(false);
    this.rejectedPlan.set(null);
  }

  // Refresh only the interaction revision when planning data is unchanged.
  private refreshEditorRevision(
    revision: number,
    optionsRevision: number,
    languageVersion: number,
  ): boolean {
    if (this.editorRevision === null) {
      return false;
    }

    if (
      this.editorOptionsRevision !== optionsRevision ||
      this.editorLanguageVersion !== languageVersion
    ) {
      this.closeEditor();

      return false;
    }

    if (this.editorRevision !== revision) {
      this.editorRevision = revision;

      // Keep the editor snapshot and unsaved inputs intact.
      // Only previous validation feedback becomes outdated.
      this.clearValidationFeedback();
    }

    return true;
  }

  // The editor never owns the current age confirmation.
  private samePlanningInputs(current: PlannerSelection, proposed: PlannerSelection): boolean {
    const keys = Object.keys(current) as (keyof PlannerSelection)[];

    return (
      (current.plannedVisitDurationMinutes ?? null) ===
        (proposed.plannedVisitDurationMinutes ?? null) &&
      keys.every(
        (key) =>
          key === 'confirmRestrictions' ||
          key === 'plannedVisitDurationMinutes' ||
          current[key] === proposed[key],
      )
    );
  }

  protected apply(selection: PlannerSelection): void {
    this.state.synchronizeSession();

    if (this.state.busy() || this.state.optionsLoading()) {
      return;
    }

    if (
      !this.refreshEditorRevision(
        this.state.revision(),
        this.state.optionsRevision(),
        this.language.languageVersion(),
      )
    ) {
      return;
    }

    const option = this.editingOption();

    if (
      !option ||
      !this.isCurrentCatalog() ||
      this.editorRevision !== this.state.revision() ||
      this.editorOptionsRevision !== this.state.optionsRevision() ||
      this.editorLanguageVersion !== this.language.languageVersion() ||
      !this.response()?.items.includes(option) ||
      this.targetLocked() ||
      this.limitReached()
    ) {
      return;
    }

    this.clearValidationFeedback();

    // Only selections returned by the current exact verified proposal may be applied.
    const proposal = this.proposal();
    if (
      !proposal?.proposalVerified ||
      !proposal.placements.some(
        (placement) =>
          this.samePlanningInputs(placement, selection) &&
          placement.confirmRestrictions === selection.confirmRestrictions,
      )
    ) {
      return;
    }

    if (
      selection.eventId !== option.event.id ||
      selection.sessionId !== (option.session?.id ?? null) ||
      selection.ticketPackageId !== (option.package?.id ?? null)
    ) {
      return;
    }

    const target = this.target();
    const currentDraft = this.state.draft();

    const proposedDraft = currentDraft
      .filter((activity) => activity.eventId !== target?.eventId)
      .map((activity) => structuredClone(activity));

    if (proposedDraft.some((activity) => activity.eventId === selection.eventId)) {
      this.editRejected.set(true);
      this.validationErrors.set(['DayPlanner.DuplicateEvent']);

      return;
    }

    const proposedSelection: PlannerSelection = {
      ...structuredClone(selection),
      isLocked: false,
      confirmRestrictions: false,
    };

    const currentSelection = currentDraft.find(
      (activity) =>
        activity.eventId === target?.eventId && activity.eventId === proposedSelection.eventId,
    );

    // Preserve the latest consent only for an unchanged planning choice.
    if (
      currentSelection?.confirmRestrictions === true &&
      this.samePlanningInputs(currentSelection, proposedSelection)
    ) {
      proposedSelection.confirmRestrictions = true;
    }

    proposedDraft.push(proposedSelection);

    if (proposedDraft.length > this.state.settings().maxActivities) {
      this.editRejected.set(true);
      this.validationErrors.set(['DayPlanner.ActivityLimitExceeded']);

      return;
    }

    const settings = structuredClone(this.state.settings());
    const context = this.state.beginRequest('validate');

    let accepted = false;

    this.api
      .validate({
        settings,
        activities: proposedDraft,

        // This operation validates planning, not purchase eligibility.
        selectedEventIds: [],
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.state.finishRequest(context);

          if (accepted) {
            this.applied.emit();
          }
        }),
      )
      .subscribe({
        next: (response) => {
          if (
            !this.state.isCurrentRequest(context) ||
            this.language.languageVersion() !== context.languageVersion
          ) {
            return;
          }

          accepted = this.state.acceptManualEdit(
            response,
            context,
            proposedDraft,
            proposedSelection.eventId,
          );

          if (accepted) {
            this.closeEditor();
            this.eventId.set(null);
            this.pageNumber.set(1);

            return;
          }

          this.editRejected.set(true);
          this.rejectedPlan.set(structuredClone(response));

          const displayedTransitions = this.rejectedTransitions();

          // A displayed transition owns its matching travel issue.
          this.validationIssues.set(
            response.issues.filter(
              (issue) =>
                issue.scope === 'Plan' &&
                issue.code !== 'DayPlanner.AgeConfirmationRequired' &&
                (issue.eventId === null ||
                  issue.eventId === proposedSelection.eventId ||
                  issue.severity === 'Error' ||
                  issue.severity === 'RequiresInput') &&
                !displayedTransitions.some((transition) => transitionOwnsIssue(issue, transition)),
            ),
          );
        },

        error: (error: unknown) => {
          if (
            this.state.isCurrentRequest(context) &&
            this.language.languageVersion() === context.languageVersion &&
            !(error instanceof SessionChangedError)
          ) {
            this.editRejected.set(true);

            this.validationErrors.set(this.plannerDisplay.errorCodes(error));
          }
        },
      });
  }

  protected planningEligibility(option: PlannerOptionResponse): PlannerEligibility {
    // Provider facts cannot be completed by the customer in the new editor.
    if (
      option.requiredInputs.some(
        (code) =>
          code === 'DayPlanner.GroupCoverageRequired' ||
          code === 'DayPlanner.OpeningHoursRequired' ||
          code === 'DayPlanner.SpecialTimeRequired' ||
          code === 'DayPlanner.EstimatedDurationRequired',
      )
    ) {
      return 'Unavailable';
    }

    if (option.eligibility !== 'RequiresInput') {
      return option.eligibility;
    }

    const requiresPlanningInput = option.requiredInputs.some(
      (code) => code !== 'DayPlanner.AgeConfirmationRequired',
    );

    return !requiresPlanningInput && option.suggestedSelection !== null
      ? 'Ready'
      : option.eligibility;
  }

  protected requiresTravelValidation(option: PlannerOptionResponse): boolean {
    return (
      option.requiresTravelValidation === true ||
      option.issues.some((issue) => issue.code === 'DayPlanner.TravelNotChecked')
    );
  }

  protected eligibility(option: PlannerOptionResponse): string {
    const eligibility = this.planningEligibility(option);

    if (eligibility === 'Ready' && this.requiresTravelValidation(option)) {
      return this.translation.t('planner.travel.pending');
    }

    return this.translation.t(`planner.manual.${eligibility}` as TranslationKey);
  }

  protected optionIssues(option: PlannerOptionResponse): PlannerIssue[] {
    return option.issues.filter(
      (issue) =>
        issue.scope === 'Plan' &&
        issue.code !== 'DayPlanner.AgeConfirmationRequired' &&
        issue.code !== 'DayPlanner.TravelNotChecked',
    );
  }

  protected minimumAge(option: PlannerOptionResponse): number | null {
    const age = option.event.minimumAge;

    return typeof age === 'number' && Number.isFinite(age) && age > 0 ? age : null;
  }

  protected optionKey(option: PlannerOptionResponse): string {
    return [option.event.id, option.session?.id ?? 'none', option.package?.id ?? 'none'].join(':');
  }

  protected transitionKey(transition: PlannerTransitionResponse): string {
    return [
      `${transition.fromEventId}:${transition.fromSessionId ?? 'event'}`,
      `${transition.toEventId}:${transition.toSessionId ?? 'event'}`,
    ].join('>');
  }

  protected routeLabel(transition: PlannerTransitionResponse): string {
    return this.translation.t('planner.travel.routeLabel', {
      from: this.activityName(transition.fromEventId),
      to: this.activityName(transition.toEventId),
    });
  }

  private activityName(eventId: number): string {
    const activity = this.rejectedPlan()?.activities.find(
      (item) => item.selection.eventId === eventId,
    );

    return activity
      ? this.display.title(activity.event)
      : this.translation.t('planner.timeline.eventId', {
          id: this.localeFormat.formatNumber(eventId),
        });
  }
}
