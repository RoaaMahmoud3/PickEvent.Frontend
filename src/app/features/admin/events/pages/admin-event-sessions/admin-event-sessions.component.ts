import { HttpErrorResponse } from '@angular/common/http';

import {
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
  viewChildren,
} from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { ActivatedRoute, Router } from '@angular/router';

import { concatMap, distinctUntilChanged, EMPTY, finalize, forkJoin, map, of } from 'rxjs';

import {
  LucideArrowLeft,
  LucideCalendarClock,
  LucidePencil,
  LucidePlus,
  LucideSave,
  LucideTrash2,
  LucideX,
} from '@lucide/angular';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';
import { TranslationService } from '../../../../../core/services/translation.service';
import { LanguageService } from '../../../../../core/services/language.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import type { TranslationKey } from '../../../../../core/localization/translations';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';
import { AdminHelpComponent } from '../../../../../shared/components/admin-help/admin-help.component';

import type { AdminHelpSection } from '../../../../../shared/models/admin-help.model';

import { resolveLocalizedText } from '../../../../../shared/helpers/localized-text.helper';

import type {
  AdminEventSessionRequest,
  AdminEventSessionResponse,
} from '../../models/admin-event-session.model';

import type { AdminEventResponse } from '../../models/admin-event.model';

import { AdminEventsService } from '../../services/admin-events.service';
import { AdminEventSessionService } from '../../services/admin-event-session.service';

import { AdminTranslationsService } from '../../../localization/services/admin-translations.service';
import { AdminLocationTranslationsService } from '../../../localization/services/admin-location-translations.service';

import { AdminLocationTranslationComponent } from '../../../localization/components/admin-location-translation/admin-location-translation.component';

import type { AdminTranslationSnapshot } from '../../../localization/models/admin-localization.model';

import { normalizeAdminText } from '../../../localization/helpers/admin-localization.helper';

import {
  getAdminLocationCoverage,
  sameAdminLocationText,
} from '../../../localization/helpers/admin-location.helper';

import type { AdminLocationContext } from '../../../localization/helpers/admin-location.helper';

import {
  AdminDetailsDraft,
  adminOperationError,
  adminStatusKey,
  formatAdminDateTime,
  matchingAdminSnapshot,
  preserveOriginal,
  preserveWallDateTime,
  retryableAdminError,
  toWallDateTimeInput,
  uncertainAdminWrite,
  validAdminId,
  validInventory,
  wallDateTimeKey,
} from '../../../localization/helpers/admin-operational.helper';

@Component({
  selector: 'app-admin-event-sessions',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    SkeletonComponent,
    ErrorStateComponent,
    AdminHelpComponent,
    AdminLocationTranslationComponent,
    LucideArrowLeft,
    LucideCalendarClock,
    LucidePencil,
    LucidePlus,
    LucideSave,
    LucideTrash2,
    LucideX,
  ],
  templateUrl: './admin-event-sessions.component.html',
  styleUrl: './admin-event-sessions.component.css',
})
export class AdminEventSessionsComponent implements OnInit {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly eventsService = inject(AdminEventsService);
  private readonly sessionService = inject(AdminEventSessionService);
  private readonly translationsService = inject(AdminTranslationsService);
  private readonly locationsService = inject(AdminLocationTranslationsService);
  private readonly feedback = inject(UiFeedbackService);

  readonly translation = inject(TranslationService);
  readonly languageService = inject(LanguageService);
  readonly localeFormat = inject(LocaleFormatService);

  // ========================================
  // PAGE STATE
  // ========================================

  readonly eventId = signal<number | null>(null);

  readonly parent = signal<AdminEventResponse | null>(null);

  readonly currency = computed(() => this.parent()?.currency ?? 'EGP');

  readonly sessions = signal<AdminEventSessionResponse[]>([]);

  readonly isLoading = signal(false);
  readonly isReady = signal(false);
  readonly canRetry = signal(false);

  readonly isSaving = signal(false);
  readonly isOpening = signal(false);

  readonly isArchiving = signal<number | null>(null);

  // ========================================
  // FORM STATE
  // ========================================

  readonly isFormOpen = signal(false);

  readonly editing = signal<AdminEventSessionResponse | null>(null);

  readonly sessionToArchive = signal<AdminEventSessionResponse | null>(null);

  readonly reloadRequired = signal(false);

  private readonly snapshot = signal<AdminTranslationSnapshot | null>(null);

  // ========================================
  // ERROR STATE
  // ========================================

  private readonly pageErrorKey = signal<TranslationKey | null>(null);

  private readonly formErrorKey = signal<TranslationKey | null>(null);

  readonly errorMessage = computed(() => {
    const key = this.pageErrorKey();

    return key ? this.translation.t(key) : null;
  });

  readonly formError = computed(() => {
    const key = this.formErrorKey();

    return key ? this.translation.t(key) : null;
  });

  // ========================================
  // REQUEST CONTROL
  // ========================================

  private generation = 0;

  private loadId = 0;

  private readonly locationEditors = viewChildren(AdminLocationTranslationComponent);

  readonly isLocationSaving = computed(() =>
    this.locationEditors().some((editor) => editor.isSaving()),
  );

  readonly isBusy = computed(
    () =>
      this.isSaving() || this.isOpening() || this.isArchiving() !== null || this.isLocationSaving(),
  );

  readonly canAct = computed(
    () =>
      this.isReady() &&
      !this.isLoading() &&
      !this.isBusy() &&
      !this.reloadRequired() &&
      this.sessionToArchive() === null,
  );

  // ========================================
  // SESSION FORM
  // ========================================

  readonly form = this.fb.group({
    startDateTime: this.fb.control('', {
      nonNullable: true,
      validators: Validators.required,
    }),

    endDateTime: this.fb.control<string | null>(null),

    venue: this.fb.control<string | null>(null, Validators.maxLength(200)),

    hall: this.fb.control<string | null>(null, Validators.maxLength(200)),

    capacity: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),

    price: this.fb.control<number | null>(null, [Validators.required, Validators.min(0)]),

    isBookableSeparately: this.fb.control(true, {
      nonNullable: true,
    }),

    detailsJson: this.fb.control<string | null>(null),
  });

  private readonly formValue = signal(this.form.getRawValue());

  // ========================================
  // DETAILS TRANSLATIONS
  // ========================================

  readonly details = new AdminDetailsDraft('sessions');

  readonly languages = ['ar', 'en'] as const;

  // ========================================
  // LOCATION CONTEXTS
  // ========================================

  readonly venueContext = computed(
    () =>
      this.makeContexts(
        normalizeAdminText(this.formValue().venue),
        normalizeAdminText(this.formValue().hall),
      ).venue,
  );

  readonly hallContext = computed(
    () =>
      this.makeContexts(
        normalizeAdminText(this.formValue().venue),
        normalizeAdminText(this.formValue().hall),
      ).hall,
  );

  // ========================================
  // ADMIN GUIDE
  // ========================================

  readonly helpSections = computed<AdminHelpSection[]>(() => [
    {
      title: this.translation.t('admin.ops.sessions'),

      items: [
        {
          title: this.translation.t('admin.ops.manual'),

          description: this.translation.t('admin.ops.sessionGuide'),
        },
        {
          title: this.translation.t('admin.ops.generated'),

          description: this.translation.t('admin.ops.generatedHint'),
        },
        {
          title: this.translation.t('admin.ops.venue'),

          description: this.translation.t('admin.ops.locationHint'),
        },
        {
          title: this.translation.t('admin.ops.start'),

          description: this.translation.t('admin.ops.cairo'),
        },
        {
          title: this.translation.t('admin.ops.bookable'),

          description: this.translation.t('admin.ops.bookableHint'),
        },
        {
          title: this.translation.t('admin.ops.details'),

          description: this.translation.t('admin.ops.detailsHint'),
        },
        {
          title: this.translation.t('admin.ops.archive'),

          description: this.translation.t('admin.ops.archiveHint'),
        },
      ],
    },
  ]);

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    this.form.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.formValue.set(this.form.getRawValue());

      if (!this.reloadRequired()) {
        this.formErrorKey.set(null);
      }
    });

    this.form.controls.detailsJson.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((json) => {
        this.details.sync(json);
      });

    this.route.paramMap
      .pipe(
        map((params) => params.get('id')),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((raw) => {
        ++this.generation;
        ++this.loadId;

        this.eventId.set(null);
        this.parent.set(null);
        this.sessions.set([]);

        this.isReady.set(false);
        this.isLoading.set(false);
        this.isSaving.set(false);
        this.isOpening.set(false);

        this.isArchiving.set(null);
        this.sessionToArchive.set(null);

        this.reloadRequired.set(false);
        this.pageErrorKey.set(null);
        this.canRetry.set(false);

        this.resetDraft();

        const id = Number(raw);

        if (!validAdminId(id)) {
          this.pageErrorKey.set('admin.ops.invalidId');

          return;
        }

        this.eventId.set(id);

        this.loadSessions();
      });
  }

  // ========================================
  // REQUEST GUARD
  // ========================================

  private current(generation: number, id: number): boolean {
    return generation === this.generation && id === this.eventId();
  }

  // ========================================
  // LOAD SESSIONS
  // ========================================

  private loadSessions(): void {
    const id = this.eventId();

    if (id === null) {
      return;
    }

    const generation = this.generation;

    const request = ++this.loadId;

    this.isLoading.set(true);
    this.isReady.set(false);
    this.pageErrorKey.set(null);
    this.canRetry.set(false);

    forkJoin({
      sessions: this.sessionService.getSessions(id),

      parent: this.eventsService.getEventById(id),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ sessions, parent }) => {
          if (!this.current(generation, id) || request !== this.loadId) {
            return;
          }

          this.sessions.set(sessions);

          this.parent.set(parent);

          this.isLoading.set(false);

          this.isReady.set(true);
        },

        error: (error: unknown) => {
          if (!this.current(generation, id) || request !== this.loadId) {
            return;
          }

          console.error('Session load failed', error);

          this.isLoading.set(false);

          this.pageErrorKey.set(adminOperationError(error, 'admin.ops.loadError'));

          this.canRetry.set(retryableAdminError(error));
        },
      });
  }

  retryLoad(): void {
    if (this.canRetry() && !this.isLoading() && !this.isBusy()) {
      this.loadSessions();
    }
  }

  // ========================================
  // RESET DRAFT
  // ========================================

  private resetDraft(): void {
    this.isFormOpen.set(false);

    this.editing.set(null);

    this.snapshot.set(null);

    this.formErrorKey.set(null);

    this.form.reset(
      {
        startDateTime: '',
        endDateTime: null,

        venue: null,
        hall: null,

        capacity: null,
        price: null,

        isBookableSeparately: true,

        detailsJson: null,
      },
      {
        emitEvent: false,
      },
    );

    this.formValue.set(this.form.getRawValue());

    this.details.reset(null);
  }

  // ========================================
  // CREATE SESSION
  // ========================================

  openCreateForm(): void {
    if (!this.canAct() || this.isFormOpen()) {
      return;
    }

    this.resetDraft();

    this.isFormOpen.set(true);
  }

  // ========================================
  // EDIT SESSION
  // ========================================

  editSession(session: AdminEventSessionResponse): void {
    const id = this.eventId();

    if (
      id === null ||
      !this.canAct() ||
      this.isFormOpen() ||
      this.isGeneratedSession(session) ||
      session.status !== 'Active'
    ) {
      return;
    }

    const generation = this.generation;

    this.isOpening.set(true);

    this.formErrorKey.set(null);

    forkJoin({
      session: this.sessionService.getSessionById(session.id),

      snapshot: this.translationsService.getTranslations('sessions', session.id),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),

        finalize(() => {
          if (this.current(generation, id)) {
            this.isOpening.set(false);
          }
        }),
      )
      .subscribe({
        next: ({ session: fresh, snapshot }) => {
          if (!this.current(generation, id)) {
            return;
          }

          if (
            fresh.eventId !== id ||
            fresh.status !== 'Active' ||
            this.isGeneratedSession(fresh) ||
            !matchingAdminSnapshot(
              snapshot,
              'sessions',
              fresh.id,
              {
                venue: fresh.venue,

                hall: fresh.hall,

                detailsJson: fresh.detailsJson,
              },
              {
                detailsTranslationsJson: fresh.detailsTranslationsJson ?? null,
              },
            )
          ) {
            this.formErrorKey.set('admin.content.snapshotMismatch');

            return;
          }

          this.editing.set(fresh);

          this.snapshot.set(snapshot);

          this.form.reset(
            {
              startDateTime: toWallDateTimeInput(fresh.startDateTime),

              endDateTime: toWallDateTimeInput(fresh.endDateTime) || null,

              venue: fresh.venue,

              hall: fresh.hall,

              capacity: fresh.capacity,

              price: fresh.price,

              isBookableSeparately: fresh.isBookableSeparately,

              detailsJson: fresh.detailsJson,
            },
            {
              emitEvent: false,
            },
          );

          this.formValue.set(this.form.getRawValue());

          this.details.reset(fresh.detailsJson, snapshot.translations['detailsTranslationsJson']);

          this.isFormOpen.set(true);
        },

        error: (error: unknown) => {
          if (this.current(generation, id)) {
            this.showError(adminOperationError(error, 'admin.ops.loadError'), error);
          }
        },
      });
  }

  // ========================================
  // CLOSE / RELOAD FORM
  // ========================================

  closeForm(): void {
    if (!this.isBusy() && !this.reloadRequired()) {
      this.resetDraft();
    }
  }

  reloadLatest(): void {
    if (!this.isBusy() && !this.isLoading()) {
      this.resetDraft();

      this.sessionToArchive.set(null);

      this.reloadRequired.set(false);

      this.loadSessions();
    }
  }

  // ========================================
  // BUILD LOCATION CONTEXTS
  // ========================================

  private makeContexts(
    venue: string | null,

    hall: string | null,

    parent = this.parent(),
  ): {
    venue: AdminLocationContext;

    hall: AdminLocationContext;
  } {
    const parentVenue = parent?.venue ?? null;

    const cityId = parent?.city.id ?? null;

    const eventId = parent?.id ?? null;

    return {
      venue: {
        originalText: venue,

        cityId,

        eventId,

        parentVenue:
          venue !== null && !sameAdminLocationText(venue, parentVenue) ? parentVenue : null,
      },

      hall: {
        originalText: hall,

        cityId,

        eventId,

        parentVenue: venue ?? parentVenue,
      },
    };
  }

  // ========================================
  // DETAILS TRANSLATION ACTIONS
  // ========================================

  updateDetails(
    path: string,

    language: 'ar' | 'en',

    value: string,
  ): void {
    if (this.canAct()) {
      this.details.update(path, language, value);
    }
  }

  detailLabel(path: string): TranslationKey {
    return path === 'instructions' ? 'admin.ops.instructions' : 'admin.ops.note';
  }

  // ========================================
  // SAVE SESSION
  // ========================================

  save(): void {
    const id = this.eventId();

    const parent = this.parent();

    if (id === null || !parent || !this.canAct() || !this.isFormOpen()) {
      return;
    }

    this.form.markAllAsTouched();

    const value = this.form.getRawValue();

    const previous = this.editing();

    const snapshot = this.snapshot();

    if (previous && !snapshot) {
      this.showError('admin.content.conflict');

      return;
    }

    // ========================================
    // DATE VALIDATION
    // ========================================

    const start = wallDateTimeKey(value.startDateTime);

    const end = wallDateTimeKey(value.endDateTime);

    if (!start || (value.endDateTime && (!end || end <= start))) {
      this.showError('admin.ops.invalidRange');

      return;
    }

    // ========================================
    // CAPACITY & PRICE VALIDATION
    // ========================================

    if (
      !validInventory(value.capacity, value.price) ||
      value.capacity === null ||
      value.price === null
    ) {
      this.showError('admin.ops.invalidNumber');

      return;
    }

    if (previous && value.capacity < previous.capacity - previous.availableTickets) {
      this.showError('admin.ops.capacityTooLow');

      return;
    }

    if (this.form.invalid) {
      this.showError('admin.ops.invalidFields');

      return;
    }

    // ========================================
    // ORIGINAL CONTENT
    // ========================================

    const venue = preserveOriginal(value.venue, previous?.venue);

    const hall = preserveOriginal(value.hall, previous?.hall);

    const detailsJson = preserveOriginal(value.detailsJson, previous?.detailsJson);

    const translated = this.details.build(detailsJson, snapshot);

    if (!translated.valid) {
      this.showError(translated.error);

      return;
    }

    // ========================================
    // REQUEST PAYLOAD
    // ========================================

    const payload: AdminEventSessionRequest = {
      startDateTime: preserveWallDateTime(value.startDateTime, previous?.startDateTime ?? null)!,

      endDateTime: preserveWallDateTime(value.endDateTime, previous?.endDateTime ?? null),

      venue,

      hall,

      capacity: value.capacity,

      price: value.price,

      isBookableSeparately: value.isBookableSeparately,

      detailsJson,

      ...(Object.keys(translated.translations).length
        ? {
            translations: translated.translations,
          }
        : {}),

      ...(snapshot
        ? {
            expectedVersion: snapshot.version,
          }
        : {}),
    };

    const generation = this.generation;

    let writing = false;

    this.isSaving.set(true);

    this.formErrorKey.set(null);

    // ========================================
    // REFRESH PARENT LOCATION CONTEXT
    // ========================================

    this.eventsService
      .getEventById(id)
      .pipe(
        concatMap((freshParent) => {
          if (!this.current(generation, id)) {
            return EMPTY;
          }

          this.parent.set(freshParent);

          const contexts = this.makeContexts(venue, hall, freshParent);

          const checkVenue = venue !== null && (!previous || previous.venue !== venue);

          const checkHall =
            hall !== null && (!previous || previous.venue !== venue || previous.hall !== hall);

          return forkJoin({
            venue: checkVenue
              ? this.locationsService.findMatchingTranslations(contexts.venue)
              : of([]),

            hall: checkHall
              ? this.locationsService.findMatchingTranslations(contexts.hall)
              : of([]),
          }).pipe(
            concatMap((rows) => {
              if (!this.current(generation, id)) {
                return EMPTY;
              }

              if (checkVenue && !getAdminLocationCoverage(rows.venue, contexts.venue).complete) {
                this.showError('admin.location.venueRequired');

                return EMPTY;
              }

              if (checkHall && !getAdminLocationCoverage(rows.hall, contexts.hall).complete) {
                this.showError('admin.location.hallRequired');

                return EMPTY;
              }

              // ========================================
              // CREATE / UPDATE SESSION
              // ========================================

              writing = true;

              return previous
                ? this.sessionService.updateSession(previous.id, payload)
                : this.sessionService.createSession(id, payload);
            }),
          );
        }),

        takeUntilDestroyed(this.destroyRef),

        finalize(() => {
          if (this.current(generation, id)) {
            this.isSaving.set(false);
          }
        }),
      )
      .subscribe({
        next: () => {
          if (!this.current(generation, id)) {
            return;
          }

          this.feedback.success(
            this.translation.t(previous ? 'admin.ops.updated' : 'admin.ops.created'),
          );

          this.resetDraft();

          this.loadSessions();
        },

        error: (error: unknown) => {
          if (!this.current(generation, id)) {
            return;
          }

          if (writing) {
            this.handleWriteError(error, 'admin.ops.saveError');
          } else {
            this.showError(adminOperationError(error, 'admin.ops.locationCheckError'), error);
          }
        },
      });
  }

  // ========================================
  // ARCHIVE SESSION
  // ========================================

  archiveSession(session: AdminEventSessionResponse): void {
    if (
      this.canAct() &&
      !this.isFormOpen() &&
      !this.isGeneratedSession(session) &&
      session.status === 'Active'
    ) {
      this.sessionToArchive.set(session);
    }
  }

  cancelArchive(): void {
    if (this.isArchiving() === null) {
      this.sessionToArchive.set(null);
    }
  }

  confirmArchive(): void {
    const session = this.sessionToArchive();

    const id = this.eventId();

    if (
      !session ||
      id === null ||
      this.isBusy() ||
      this.reloadRequired() ||
      !this.isReady() ||
      this.isLoading() ||
      this.isGeneratedSession(session)
    ) {
      return;
    }

    const generation = this.generation;

    this.isArchiving.set(session.id);

    this.sessionService
      .archiveSession(session.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),

        finalize(() => {
          if (this.current(generation, id)) {
            this.isArchiving.set(null);
          }
        }),
      )
      .subscribe({
        next: () => {
          if (!this.current(generation, id)) {
            return;
          }

          this.sessionToArchive.set(null);

          this.feedback.remove(this.translation.t('admin.ops.archived'));

          this.loadSessions();
        },

        error: (error: unknown) => {
          if (this.current(generation, id)) {
            this.sessionToArchive.set(null);

            this.handleWriteError(error, 'admin.ops.archiveError');
          }
        },
      });
  }

  // ========================================
  // ERROR FEEDBACK
  // ========================================

  private showError(key: TranslationKey, error?: unknown): void {
    if (error) {
      console.error(error);
    }

    this.formErrorKey.set(key);

    this.feedback.warning(this.translation.t(key));
  }

  private handleWriteError(error: unknown, fallback: TranslationKey): void {
    if (uncertainAdminWrite(error)) {
      this.reloadRequired.set(true);

      this.showError('admin.ops.uncertain', error);

      return;
    }

    if (error instanceof HttpErrorResponse && (error.status === 404 || error.status === 409)) {
      this.reloadRequired.set(true);
    }

    this.showError(adminOperationError(error, fallback), error);
  }

  // ========================================
  // DISPLAY HELPERS
  // ========================================

  isGeneratedSession(session: AdminEventSessionResponse): boolean {
    return session.eventRecurrenceId !== null;
  }

  statusLabel(status: string): string {
    return this.translation.t(adminStatusKey(status));
  }

  dateTime(value: string | null): string {
    return (
      formatAdminDateTime(value, this.languageService.language(), 'wall') ||
      this.translation.t('common.notAvailable')
    );
  }

  venueLabel(session: AdminEventSessionResponse): string {
    return resolveLocalizedText(
      this.languageService.language(),
      session.venue,
      session.venueAr,
      session.venueEn,
    );
  }

  hallLabel(session: AdminEventSessionResponse): string {
    return resolveLocalizedText(
      this.languageService.language(),
      session.hall,
      session.hallAr,
      session.hallEn,
    );
  }

  // ========================================
  // NAVIGATION
  // ========================================

  goBack(): void {
    if (!this.isBusy()) {
      void this.router.navigate(['/admin/events']);
    }
  }
}
