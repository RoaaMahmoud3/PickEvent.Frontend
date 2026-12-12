import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  OnChanges,
  output,
  signal,
  type SimpleChanges,
} from '@angular/core';

import { TranslationService } from '../../../../../core/services/translation.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import { EventDisplayService } from '../../../events/services/event-display.service';

import { DayPlannerDisplayService } from '../../services/day-planner-display.service';

import {
  createPlannerSelection,
  DAY_PLANNER_LIMITS,
  getPlannerSelectionKey,
} from '../../constants/day-planner.constants';

import { PlannerIssuesComponent } from '../planner-issues/planner-issues.component';

import type { PlannerOptionResponse, PlannerSelection } from '../../models/day-planner.model';

@Component({
  selector: 'app-planner-activity-editor',

  standalone: true,

  imports: [PlannerIssuesComponent],

  templateUrl: './planner-activity-editor.component.html',

  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlannerActivityEditorComponent implements OnChanges {
  // ========================================
  // DEPENDENCIES
  // ========================================

  protected readonly translation = inject(TranslationService);

  protected readonly localeFormat = inject(LocaleFormatService);

  protected readonly display = inject(EventDisplayService);

  protected readonly plannerDisplay = inject(DayPlannerDisplayService);

  // ========================================
  // INPUTS
  // ========================================

  readonly option = input.required<PlannerOptionResponse>();

  // The parent provides an immutable snapshot
  // captured when the editor was opened.

  readonly previousSelection = input<PlannerSelection | null>(null);

  readonly disabled = input(false);

  // ========================================
  // OUTPUTS
  // ========================================

  readonly save = output<PlannerSelection>();

  readonly cancel = output<void>();

  readonly selectionChanged = output<void>();

  // ========================================
  // EDITOR STATE
  // ========================================

  protected readonly selection = signal<PlannerSelection>(createPlannerSelection(0, null, null));

  protected readonly showErrors = signal(false);

  protected readonly limits = DAY_PLANNER_LIMITS;

  // ========================================
  // REQUIRED PLANNING CONFIRMATIONS
  // ========================================

  protected readonly needsGroupCoverage = computed(() =>
    this.requires('DayPlanner.GroupCoverageRequired'),
  );

  protected readonly needsPeoplePerUnit = computed(
    () => this.needsGroupCoverage() && this.option().suggestedQuantity === null,
  );

  protected readonly needsVisitorCategory = computed(() =>
    this.requires('DayPlanner.VisitorCategoryRequired'),
  );

  protected readonly needsOpeningHours = computed(
    () =>
      this.requires('DayPlanner.OpeningHoursRequired') ||
      this.requires('DayPlanner.SpecialTimeRequired'),
  );

  protected readonly needsEstimatedDuration = computed(() =>
    this.requires('DayPlanner.EstimatedDurationRequired'),
  );

  // Age confirmation is intentionally excluded.
  //
  // An activity may be planned without
  // confirming eligibility for ticket purchase.

  protected readonly needsConfirmation = computed(
    () =>
      this.needsGroupCoverage() ||
      this.needsVisitorCategory() ||
      this.needsOpeningHours() ||
      this.needsEstimatedDuration(),
  );

  // ========================================
  // AGE INFORMATION
  // ========================================

  // Minimum age is informational in the editor.
  //
  // Explicit confirmation is managed by
  // the activity card and shared planner state.

  protected readonly minimumAge = computed<number | null>(() => {
    const age = this.option().event.minimumAge;

    return typeof age === 'number' && Number.isFinite(age) && age > 0 ? age : null;
  });

  // ========================================
  // TRAVEL INFORMATION
  // ========================================

  protected readonly requiresTravelValidation = computed(
    () =>
      this.option().requiresTravelValidation === true ||
      this.option().issues.some((issue) => issue.code === 'DayPlanner.TravelNotChecked'),
  );

  // ========================================
  // OPTION ISSUE PRESENTATION
  // ========================================

  // Conditions represented by dedicated editor
  // controls should not also appear as repeated
  // RequiresInput warning messages.
  //
  // Actual errors must always remain visible.

  protected readonly visibleIssues = computed(() =>
    this.option().issues.filter((issue) => {
      if (issue.scope !== 'Plan') {
        return false;
      }

      if (
        issue.code === 'DayPlanner.AgeConfirmationRequired' ||
        issue.code === 'DayPlanner.TravelNotChecked'
      ) {
        return false;
      }

      if (issue.severity !== 'RequiresInput') {
        return true;
      }

      switch (issue.code) {
        case 'DayPlanner.GroupCoverageRequired':
          return !this.needsGroupCoverage();

        case 'DayPlanner.VisitorCategoryRequired':
          return !this.needsVisitorCategory();

        case 'DayPlanner.OpeningHoursRequired':
        case 'DayPlanner.SpecialTimeRequired':
          return !this.needsOpeningHours();

        case 'DayPlanner.EstimatedDurationRequired':
          return !this.needsEstimatedDuration();

        default:
          return true;
      }
    }),
  );

  // ========================================
  // SCHEDULE STATE
  // ========================================

  protected readonly isFixedStart = computed(
    () => this.option().scheduleType === 'FixedTime' || this.option().scheduleType === 'TimeSlot',
  );

  // ========================================
  // INITIALIZATION
  // ========================================

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['option'] && !changes['previousSelection']) {
      return;
    }

    const option = this.option();

    const previous = this.previousSelection();

    const initial = createPlannerSelection(
      option.event.id,

      option.session?.id ?? null,

      option.package?.id ?? null,
    );

    const matchingPrevious =
      previous !== null && getPlannerSelectionKey(previous) === getPlannerSelectionKey(initial);

    const selection: PlannerSelection = matchingPrevious
      ? structuredClone(previous)
      : option.suggestedSelection
        ? structuredClone(option.suggestedSelection)
        : {
            ...initial,

            quantity: option.suggestedQuantity ?? 1,

            plannedStart: this.extractTime(option.sessionStart),

            plannedEnd: this.extractTime(option.sessionEnd),
          };

    // A new activity or a different booking
    // option must never inherit age consent.

    if (!matchingPrevious) {
      selection.confirmRestrictions = false;
    }

    // Use the fixed start supplied by
    // the current server option.

    if (this.isFixedStart() && option.sessionStart) {
      const fixedStart = this.extractTime(option.sessionStart);

      if (selection.plannedStart !== fixedStart) {
        selection.confirmRestrictions = false;
      }

      selection.plannedStart = fixedStart;
    }

    // A removed age requirement does not
    // need a retained confirmation.

    if (this.minimumAge() === null) {
      selection.confirmRestrictions = false;
    }

    // Locked activities cannot reach
    // the editor.

    selection.isLocked = false;

    this.selection.set(selection);

    this.showErrors.set(false);
  }

  // ========================================
  // FIELD UPDATES
  // ========================================

  protected patch(changes: Partial<PlannerSelection>): void {
    if (this.disabled()) {
      return;
    }

    const current = this.selection();

    const keys = Object.keys(changes) as (keyof PlannerSelection)[];

    const hasChanges = keys.some((key) => current[key] !== changes[key]);

    if (!hasChanges) {
      return;
    }

    this.selection.set({
      ...current,

      ...changes,

      // Editing planning inputs cannot
      // introduce purchase consent.
      //
      // When an actual booking choice
      // changes, previous age consent
      // must be reviewed again.

      confirmRestrictions: false,
    });

    // Previous validation feedback belongs
    // to the previously submitted selection.

    this.selectionChanged.emit();
  }

  protected updateQuantity(value: number): void {
    this.patch({
      quantity: Number.isFinite(value) ? value : 0,
    });
  }

  protected updatePeoplePerUnit(value: number): void {
    this.patch({
      confirmedPeoplePerUnit: Number.isFinite(value) ? value : null,
    });
  }

  protected updateTime(
    field: 'plannedStart' | 'plannedEnd' | 'confirmedOpeningStart' | 'confirmedOpeningEnd',

    value: string,
  ): void {
    // Fixed activity start times cannot
    // be changed through the editor.

    if (field === 'plannedStart' && this.isFixedStart()) {
      return;
    }

    this.patch({
      [field]: this.normalizeTime(value),
    });
  }

  // ========================================
  // PLANNING CONFIRMATIONS
  // ========================================

  protected confirmGroup(checked: boolean): void {
    this.patch({
      confirmGroupCoverage: checked,

      confirmedPeoplePerUnit: checked ? this.selection().confirmedPeoplePerUnit : null,
    });
  }

  protected confirmOpening(checked: boolean): void {
    this.patch({
      confirmOpeningHours: checked,

      confirmedOpeningStart: checked ? this.selection().confirmedOpeningStart : null,

      confirmedOpeningEnd: checked ? this.selection().confirmedOpeningEnd : null,
    });
  }

  // ========================================
  // CLIENT INPUT VALIDATION
  // ========================================

  protected readonly isInputValid = computed(() => {
    const selection = this.selection();

    if (
      this.option().eligibility === 'Unavailable' ||
      selection.sessionId === null ||
      !Number.isInteger(selection.quantity) ||
      selection.quantity < this.limits.minQuantity ||
      selection.quantity > this.limits.maxQuantity ||
      !this.isValidTime(selection.plannedStart) ||
      !this.isValidTime(selection.plannedEnd) ||
      selection.plannedEnd! <= selection.plannedStart!
    ) {
      return false;
    }

    // ========================================
    // GROUP COVERAGE
    // ========================================

    if (this.needsGroupCoverage() && !selection.confirmGroupCoverage) {
      return false;
    }

    const coverage = selection.confirmedPeoplePerUnit;

    if (
      this.needsPeoplePerUnit() &&
      (coverage === null ||
        !Number.isInteger(coverage) ||
        coverage < 1 ||
        coverage > this.limits.maxPeople)
    ) {
      return false;
    }

    // ========================================
    // VISITOR CATEGORY
    // ========================================

    if (this.needsVisitorCategory() && !selection.confirmVisitorCategory) {
      return false;
    }

    // ========================================
    // OPENING HOURS
    // ========================================

    if (this.needsOpeningHours() && !selection.confirmOpeningHours) {
      return false;
    }

    if (
      selection.confirmOpeningHours &&
      (!this.isValidTime(selection.confirmedOpeningStart) ||
        !this.isValidTime(selection.confirmedOpeningEnd) ||
        selection.confirmedOpeningEnd! <= selection.confirmedOpeningStart!)
    ) {
      return false;
    }

    // ========================================
    // ESTIMATED DURATION
    // ========================================

    if (this.needsEstimatedDuration() && !selection.confirmEstimatedDuration) {
      return false;
    }

    // Age confirmation is not required
    // for itinerary construction.
    //
    // Purchase eligibility is verified
    // separately before basket mutation.

    return true;
  });

  // ========================================
  // SUBMIT
  // ========================================

  protected submit(): void {
    if (this.disabled()) {
      return;
    }

    this.showErrors.set(true);

    if (!this.isInputValid()) {
      return;
    }

    // Travel feasibility remains authoritative
    // on the backend.
    //
    // The parent verifies editor freshness
    // and the exact selected option.

    this.save.emit(structuredClone(this.selection()));
  }

  // ========================================
  // TIME HELPERS
  // ========================================

  protected timeValue(value: string | null): string {
    return value ?? '';
  }

  private requires(code: string): boolean {
    return this.option().requiredInputs.includes(code);
  }

  private extractTime(value: string | null): string | null {
    if (!value) {
      return null;
    }

    const match = value.match(/T(\d{2}:\d{2}:\d{2})/);

    return match?.[1] ?? null;
  }

  private normalizeTime(value: string): string | null {
    if (/^\d{2}:\d{2}$/.test(value)) {
      return `${value}:00`;
    }

    return this.isValidTime(value) ? value : null;
  }

  private isValidTime(value: string | null): boolean {
    return value !== null && /^([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(value);
  }
}
