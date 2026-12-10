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

import { finalize } from 'rxjs';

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

import type { PlannerEditTarget } from '../../models/day-planner-manual.model';

import type {
  PlannerIssue,
  PlannerOptionResponse,
  PlannerOptionsResponse,
  PlannerSelection,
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
  ],
  templateUrl: './planner-options.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlannerOptionsComponent implements OnChanges {
  // ========================================
  // DEPENDENCIES
  // ========================================

  protected readonly state = inject(DayPlannerStateService);

  protected readonly translation = inject(TranslationService);

  protected readonly localeFormat = inject(LocaleFormatService);

  protected readonly display = inject(EventDisplayService);

  protected readonly plannerDisplay = inject(DayPlannerDisplayService);

  private readonly language = inject(LanguageService);

  private readonly api = inject(DayPlannerService);

  private readonly destroyRef = inject(DestroyRef);

  // ========================================
  // INPUTS / OUTPUTS
  // ========================================

  readonly target = input<PlannerEditTarget | null>(null);

  readonly applied = output<void>();

  readonly closed = output<void>();

  // ========================================
  // BROWSING STATE
  // ========================================

  protected readonly eventId = signal<number | null>(null);

  protected readonly pageNumber = signal(1);

  protected readonly response = signal<PlannerOptionsResponse | null>(null);

  protected readonly requestErrors = signal<string[] | null>(null);

  private readonly reloadVersion = signal(0);

  // ========================================
  // EDITOR STATE
  // ========================================

  protected readonly editingOption = signal<PlannerOptionResponse | null>(null);

  protected readonly validationIssues = signal<PlannerIssue[]>([]);

  protected readonly validationErrors = signal<string[] | null>(null);

  protected readonly editRejected = signal(false);

  private editorRevision: number | null = null;

  // ========================================
  // DERIVED STATE
  // ========================================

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

  // ========================================
  // REACTIVE OPTIONS REQUEST
  // ========================================

  constructor() {
    effect((onCleanup) => {
      const revision = this.state.revision();

      this.language.languageVersion();

      this.reloadVersion();

      const busy = this.state.busy();

      const eventId = this.eventId();

      const pageNumber = this.pageNumber();

      const target = this.target();

      const blocked = this.limitReached() || this.targetLocked();

      if (busy) {
        return;
      }

      untracked(() => {
        // Never submit an editor based on
        // an outdated draft revision.

        if (this.editorRevision !== null && this.editorRevision !== revision) {
          this.closeEditor();
        }

        this.response.set(null);

        this.requestErrors.set(null);

        if (blocked) {
          return;
        }

        const context = this.state.beginOptionsRequest();

        const subscription = this.api
          .getOptions({
            settings: this.state.settings(),

            draftActivities: this.state.draft(),

            replaceEventId: target?.eventId ?? null,

            eventId,

            pageNumber,

            pageSize: DAY_PLANNER_LIMITS.defaultPageSize,
          })
          .pipe(
            takeUntilDestroyed(this.destroyRef),

            finalize(() => {
              this.state.finishOptionsRequest(context);
            }),
          )
          .subscribe({
            next: (result) => {
              if (this.state.isCurrentOptionsRequest(context)) {
                this.response.set(result);
              }
            },

            error: (error: unknown) => {
              if (
                this.state.isCurrentOptionsRequest(context) &&
                !(error instanceof SessionChangedError)
              ) {
                this.requestErrors.set(this.plannerDisplay.errorCodes(error));
              }
            },
          });

        // Cancel previous read requests
        // when the query or language changes.

        onCleanup(() => {
          subscription.unsubscribe();
        });
      });
    });
  }

  // ========================================
  // TARGET CHANGES
  // ========================================

  ngOnChanges(): void {
    const target = this.target();

    this.eventId.set(target?.mode === 'edit' ? target.eventId : null);

    this.pageNumber.set(1);

    this.closeEditor();
  }

  // ========================================
  // BROWSE EVENT SELECTIONS
  // ========================================

  protected openEvent(eventId: number): void {
    if (this.state.busy()) {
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
      !result ||
      page < 1 ||
      page > result.totalPages
    ) {
      return;
    }

    this.closeEditor();

    this.pageNumber.set(page);
  }

  protected retry(): void {
    if (!this.state.busy()) {
      this.reloadVersion.update((value) => value + 1);
    }
  }

  // ========================================
  // OPEN ACTIVITY EDITOR
  // ========================================

  protected chooseOption(option: PlannerOptionResponse): void {
    if (
      this.state.busy() ||
      this.state.optionsLoading() ||
      option.eligibility === 'Unavailable' ||
      this.targetLocked() ||
      this.limitReached() ||
      !this.response()?.items.includes(option)
    ) {
      return;
    }

    this.editorRevision = this.state.revision();

    this.validationIssues.set([]);

    this.validationErrors.set(null);

    this.editRejected.set(false);

    this.editingOption.set(option);
  }

  protected closeEditor(): void {
    this.editingOption.set(null);

    this.editorRevision = null;

    this.validationIssues.set([]);

    this.validationErrors.set(null);

    this.editRejected.set(false);
  }

  // ========================================
  // VALIDATE PROPOSED DRAFT
  // ========================================

  protected apply(selection: PlannerSelection): void {
    const option = this.editingOption();

    if (
      this.state.busy() ||
      !option ||
      this.editorRevision !== this.state.revision() ||
      this.targetLocked() ||
      this.limitReached()
    ) {
      return;
    }

    // Ensure the submitted selection
    // matches the chosen server option.

    if (
      selection.eventId !== option.event.id ||
      selection.sessionId !== (option.session?.id ?? null) ||
      selection.ticketPackageId !== (option.package?.id ?? null)
    ) {
      return;
    }

    const target = this.target();

    const proposedDraft = this.state
      .draft()
      .filter((activity) => activity.eventId !== target?.eventId);

    if (proposedDraft.some((activity) => activity.eventId === selection.eventId)) {
      this.editRejected.set(true);

      return;
    }

    proposedDraft.push(structuredClone(selection));

    if (proposedDraft.length > this.state.settings().maxActivities) {
      this.editRejected.set(true);

      return;
    }

    this.validationIssues.set([]);

    this.validationErrors.set(null);

    this.editRejected.set(false);

    const context = this.state.beginRequest('validate');

    let accepted = false;

    this.api
      .validate({
        settings: this.state.settings(),

        activities: proposedDraft,

        // Validate the draft without checking
        // a purchase selection yet.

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
          if (!this.state.isCurrentRequest(context)) {
            return;
          }

          accepted = this.state.acceptManualEdit(
            response,
            context,
            proposedDraft,
            selection.eventId,
          );

          if (accepted) {
            this.closeEditor();

            this.eventId.set(null);

            this.pageNumber.set(1);

            return;
          }

          // Keep the previous plan untouched.

          this.editRejected.set(true);

          this.validationIssues.set(
            response.issues.filter(
              (issue) => issue.eventId === null || issue.eventId === selection.eventId,
            ),
          );
        },

        error: (error: unknown) => {
          if (this.state.isActiveRequest(context) && !(error instanceof SessionChangedError)) {
            this.editRejected.set(true);

            this.validationErrors.set(this.plannerDisplay.errorCodes(error));
          }
        },
      });
  }

  // ========================================
  // DISPLAY HELPERS
  // ========================================

  protected eligibility(option: PlannerOptionResponse): string {
    return this.translation.t(`planner.manual.${option.eligibility}` as TranslationKey);
  }

  protected optionKey(option: PlannerOptionResponse): string {
    return [option.event.id, option.session?.id ?? 'none', option.package?.id ?? 'none'].join(':');
  }
}
