import { HttpErrorResponse } from '@angular/common/http';

import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { ActivatedRoute, Router } from '@angular/router';

import { distinctUntilChanged, finalize, forkJoin, map } from 'rxjs';

import {
  LucideArchive,
  LucideArrowLeft,
  LucideImage,
  LucidePencil,
  LucidePlus,
  LucideSave,
  LucideTicket,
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

import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';

import type { AdminEventSessionResponse } from '../../models/admin-event-session.model';

import type {
  AdminEventTicketPackageResponse,
  AdminEventTicketPackageRequest,
} from '../../models/admin-event-ticket-package.model';

import { AdminEventSessionService } from '../../services/admin-event-session.service';
import { AdminEventsService } from '../../services/admin-events.service';
import { AdminEventTicketPackageService } from '../../services/admin-event-ticket-package.service';

import { AdminTranslationsService } from '../../../localization/services/admin-translations.service';

import type { AdminTranslationSnapshot } from '../../../localization/models/admin-localization.model';

import {
  createBilingualText,
  getSnapshotBilingualText,
  hasAdminSourceChanged,
  hasBilingualTextChanged,
  isValidRequiredBilingualText,
  isValidOptionalBilingualText,
} from '../../../localization/helpers/admin-localization.helper';

import {
  AdminDetailsDraft,
  adminOperationError,
  adminStatusKey,
  formatAdminDateTime,
  matchingAdminSnapshot,
  preserveOriginal,
  retryableAdminError,
  uncertainAdminWrite,
  validAdminId,
  validInventory,
} from '../../../localization/helpers/admin-operational.helper';

@Component({
  selector: 'app-admin-event-ticket-packages',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    SkeletonComponent,
    ErrorStateComponent,
    AdminHelpComponent,
    LucideArchive,
    LucideArrowLeft,
    LucideImage,
    LucidePencil,
    LucidePlus,
    LucideSave,
    LucideTicket,
    LucideX,
  ],
  templateUrl: './admin-event-ticket-packages.component.html',
  styleUrl: './admin-event-ticket-packages.component.css',
})
export class AdminEventTicketPackagesComponent implements OnInit {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly ticketPackageService = inject(AdminEventTicketPackageService);

  private readonly sessionService = inject(AdminEventSessionService);

  private readonly eventsService = inject(AdminEventsService);

  private readonly translationsService = inject(AdminTranslationsService);

  private readonly feedback = inject(UiFeedbackService);

  readonly translation = inject(TranslationService);
  readonly languageService = inject(LanguageService);
  readonly localeFormat = inject(LocaleFormatService);

  readonly getImageUrl = getImageUrl;
  readonly handleImageError = handleImageError;

  // ========================================
  // PAGE STATE
  // ========================================

  readonly eventId = signal<number | null>(null);

  readonly currency = signal('EGP');

  readonly packages = signal<AdminEventTicketPackageResponse[]>([]);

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

  readonly editing = signal<AdminEventTicketPackageResponse | null>(null);

  readonly packageToArchive = signal<AdminEventTicketPackageResponse | null>(null);

  readonly reloadRequired = signal(false);

  private readonly snapshot = signal<AdminTranslationSnapshot | null>(null);

  // ========================================
  // ERROR STATE
  // ========================================

  private readonly errorKey = signal<TranslationKey | null>(null);

  private readonly formErrorKey = signal<TranslationKey | null>(null);

  readonly errorMessage = computed(() => {
    const key = this.errorKey();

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

  private sessionRequestId = 0;

  // ========================================
  // SESSION MANAGER
  // ========================================

  readonly managingPackage = signal<AdminEventTicketPackageResponse | null>(null);

  readonly sessions = signal<AdminEventSessionResponse[]>([]);

  readonly linkedSessionIds = signal<number[]>([]);

  readonly isLoadingSessions = signal(false);

  readonly isChangingSessionLink = signal<number | null>(null);

  readonly sessionCanRetry = signal(false);

  private readonly sessionErrorKey = signal<TranslationKey | null>(null);

  readonly sessionErrorMessage = computed(() => {
    const key = this.sessionErrorKey();

    return key ? this.translation.t(key) : null;
  });

  // ========================================
  // ACTION GUARDS
  // ========================================

  readonly isBusy = computed(
    () =>
      this.isSaving() ||
      this.isOpening() ||
      this.isArchiving() !== null ||
      this.isChangingSessionLink() !== null ||
      this.isLoadingSessions(),
  );

  readonly canAct = computed(
    () =>
      this.isReady() &&
      !this.isLoading() &&
      !this.isBusy() &&
      !this.reloadRequired() &&
      this.packageToArchive() === null &&
      this.managingPackage() === null,
  );

  // ========================================
  // PACKAGE FORM
  // ========================================

  readonly form = this.fb.group({
    name: this.fb.control('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100)],
    }),

    nameAr: this.fb.control('', {
      nonNullable: true,
      validators: Validators.maxLength(100),
    }),

    nameEn: this.fb.control('', {
      nonNullable: true,
      validators: Validators.maxLength(100),
    }),

    description: this.fb.control<string | null>(null, Validators.maxLength(500)),

    descriptionAr: this.fb.control('', {
      nonNullable: true,
      validators: Validators.maxLength(500),
    }),

    descriptionEn: this.fb.control('', {
      nonNullable: true,
      validators: Validators.maxLength(500),
    }),

    price: this.fb.control<number | null>(null, [Validators.required, Validators.min(0)]),

    capacity: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),

    detailsJson: this.fb.control<string | null>(null),

    imageUrl: this.fb.control<string | null>(null, Validators.maxLength(500)),
  });

  // ========================================
  // DETAILS TRANSLATIONS
  // ========================================

  readonly details = new AdminDetailsDraft('packages');

  readonly languages = ['ar', 'en'] as const;

  // ========================================
  // ADMIN GUIDE
  // ========================================

  readonly helpSections = computed<AdminHelpSection[]>(() => [
    {
      title: this.translation.t('admin.ops.packages'),

      items: [
        {
          title: this.translation.t('admin.ops.name'),

          description: this.translation.t('admin.content.bilingualHint'),
        },
        {
          title: this.translation.t('admin.ops.capacity'),

          description: this.translation.t('admin.ops.capacityTooLow'),
        },
        {
          title: this.translation.t('admin.ops.manageSessions'),

          description: this.translation.t('admin.ops.packageGuide'),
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
        ++this.sessionRequestId;

        this.eventId.set(null);
        this.currency.set('EGP');

        this.packages.set([]);

        this.isReady.set(false);
        this.isLoading.set(false);
        this.isSaving.set(false);
        this.isOpening.set(false);

        this.isArchiving.set(null);
        this.packageToArchive.set(null);

        this.reloadRequired.set(false);
        this.errorKey.set(null);
        this.canRetry.set(false);

        this.resetDraft();

        this.resetSessionManager();

        const id = Number(raw);

        if (!validAdminId(id)) {
          this.errorKey.set('admin.ops.invalidId');

          return;
        }

        this.eventId.set(id);

        this.loadPackages();
      });
  }

  // ========================================
  // REQUEST GUARD
  // ========================================

  private current(generation: number, id: number): boolean {
    return generation === this.generation && id === this.eventId();
  }

  // ========================================
  // LOAD PACKAGES
  // ========================================

  private loadPackages(): void {
    const id = this.eventId();

    if (id === null) {
      return;
    }

    const generation = this.generation;

    const request = ++this.loadId;

    this.isLoading.set(true);
    this.isReady.set(false);
    this.errorKey.set(null);
    this.canRetry.set(false);

    forkJoin({
      packages: this.ticketPackageService.getPackages(id),

      parent: this.eventsService.getEventById(id),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ packages, parent }) => {
          if (!this.current(generation, id) || request !== this.loadId) {
            return;
          }

          this.currency.set(parent.currency);

          this.packages.set(packages);

          this.isLoading.set(false);

          this.isReady.set(true);
        },

        error: (error: unknown) => {
          if (!this.current(generation, id) || request !== this.loadId) {
            return;
          }

          console.error('Package load failed', error);

          this.isLoading.set(false);

          this.errorKey.set(adminOperationError(error, 'admin.ops.loadError'));

          this.canRetry.set(retryableAdminError(error));
        },
      });
  }

  retryLoad(): void {
    if (this.canRetry() && !this.isLoading() && !this.isBusy()) {
      this.loadPackages();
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
        name: '',
        nameAr: '',
        nameEn: '',

        description: null,
        descriptionAr: '',
        descriptionEn: '',

        price: null,
        capacity: null,

        detailsJson: null,

        imageUrl: null,
      },
      {
        emitEvent: false,
      },
    );

    this.details.reset(null);
  }

  // ========================================
  // CREATE PACKAGE
  // ========================================

  openCreateForm(): void {
    if (!this.canAct() || this.isFormOpen()) {
      return;
    }

    this.resetDraft();

    this.isFormOpen.set(true);
  }

  // ========================================
  // EDIT PACKAGE
  // ========================================

  editPackage(ticketPackage: AdminEventTicketPackageResponse): void {
    const id = this.eventId();

    if (id === null || !this.canAct() || this.isFormOpen() || ticketPackage.status !== 'Active') {
      return;
    }

    const generation = this.generation;

    this.isOpening.set(true);

    this.formErrorKey.set(null);

    forkJoin({
      package: this.ticketPackageService.getPackageById(ticketPackage.id),

      snapshot: this.translationsService.getTranslations('packages', ticketPackage.id),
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
        next: ({ package: fresh, snapshot }) => {
          if (!this.current(generation, id)) {
            return;
          }

          if (
            fresh.eventId !== id ||
            fresh.status !== 'Active' ||
            !matchingAdminSnapshot(
              snapshot,
              'packages',
              fresh.id,
              {
                name: fresh.name,

                description: fresh.description,

                detailsJson: fresh.detailsJson,
              },
              {
                nameAr: fresh.nameAr ?? null,

                nameEn: fresh.nameEn ?? null,

                descriptionAr: fresh.descriptionAr ?? null,

                descriptionEn: fresh.descriptionEn ?? null,

                detailsTranslationsJson: fresh.detailsTranslationsJson ?? null,
              },
            )
          ) {
            this.formErrorKey.set('admin.content.snapshotMismatch');

            return;
          }

          this.editing.set(fresh);

          this.snapshot.set(snapshot);

          const name = getSnapshotBilingualText(snapshot, 'name');

          const description = getSnapshotBilingualText(snapshot, 'description');

          this.form.reset(
            {
              name: fresh.name,

              nameAr: name.ar ?? '',
              nameEn: name.en ?? '',

              description: fresh.description,

              descriptionAr: description.ar ?? '',

              descriptionEn: description.en ?? '',

              price: fresh.price,

              capacity: fresh.capacity,

              detailsJson: fresh.detailsJson,

              imageUrl: fresh.imageUrl,
            },
            {
              emitEvent: false,
            },
          );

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

      this.packageToArchive.set(null);

      this.reloadRequired.set(false);

      this.loadPackages();
    }
  }

  // ========================================
  // DETAILS TRANSLATION ACTIONS
  // ========================================

  updateDetails(path: string, language: 'ar' | 'en', value: string): void {
    if (this.canAct()) {
      this.details.update(path, language, value);
    }
  }

  detailLabel(_path: string): TranslationKey {
    return 'admin.ops.experience_level';
  }

  // ========================================
  // SAVE PACKAGE
  // ========================================

  save(): void {
    const id = this.eventId();

    if (id === null || !this.canAct() || !this.isFormOpen()) {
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
    // ORIGINAL CONTENT
    // ========================================

    const name = value.name.trim();

    const description = preserveOriginal(value.description, previous?.description);

    if (!name || this.form.invalid) {
      this.showError('admin.ops.invalidFields');

      return;
    }

    // ========================================
    // INVENTORY VALIDATION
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

    // ========================================
    // DETAILS TRANSLATIONS
    // ========================================

    const detailsJson = preserveOriginal(value.detailsJson, previous?.detailsJson);

    const result = this.details.build(detailsJson, snapshot);

    if (!result.valid) {
      this.showError(result.error);

      return;
    }

    const translations = result.translations;

    // ========================================
    // BILINGUAL NAME & DESCRIPTION
    // ========================================

    const namePair = createBilingualText(value.nameAr, value.nameEn);

    const descriptionPair = createBilingualText(value.descriptionAr, value.descriptionEn);

    // Require complete translations only for
    // new or modified content.

    if (
      !snapshot ||
      hasAdminSourceChanged(previous?.name, name) ||
      hasBilingualTextChanged(getSnapshotBilingualText(snapshot, 'name'), namePair)
    ) {
      if (!isValidRequiredBilingualText(namePair, 100)) {
        this.showError('admin.content.bothLanguagesRequired');

        return;
      }

      translations.name = namePair;
    }

    if (
      !snapshot ||
      hasAdminSourceChanged(previous?.description, description) ||
      hasBilingualTextChanged(getSnapshotBilingualText(snapshot, 'description'), descriptionPair)
    ) {
      if (!isValidOptionalBilingualText(description, descriptionPair, 500)) {
        this.showError('admin.content.bothLanguagesRequired');

        return;
      }

      translations.description = descriptionPair;
    }

    // ========================================
    // REQUEST PAYLOAD
    // ========================================

    const payload: AdminEventTicketPackageRequest = {
      name,

      description,

      price: value.price,

      capacity: value.capacity,

      detailsJson,

      imageUrl: preserveOriginal(value.imageUrl, previous?.imageUrl),

      ...(Object.keys(translations).length
        ? {
            translations,
          }
        : {}),

      ...(snapshot
        ? {
            expectedVersion: snapshot.version,
          }
        : {}),
    };

    const generation = this.generation;

    this.isSaving.set(true);

    this.formErrorKey.set(null);

    const request$ = previous
      ? this.ticketPackageService.updatePackage(previous.id, payload)
      : this.ticketPackageService.createPackage(id, payload);

    request$
      .pipe(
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

          this.loadPackages();
        },

        error: (error: unknown) => {
          if (this.current(generation, id)) {
            this.handleWriteError(error, 'admin.ops.saveError');
          }
        },
      });
  }

  // ========================================
  // ARCHIVE PACKAGE
  // ========================================

  openArchiveModal(ticketPackage: AdminEventTicketPackageResponse): void {
    if (this.canAct() && !this.isFormOpen() && ticketPackage.status === 'Active') {
      this.packageToArchive.set(ticketPackage);
    }
  }

  closeArchiveModal(): void {
    if (this.isArchiving() === null) {
      this.packageToArchive.set(null);
    }
  }

  confirmArchive(): void {
    const ticketPackage = this.packageToArchive();

    const id = this.eventId();

    if (
      !ticketPackage ||
      id === null ||
      this.isBusy() ||
      this.reloadRequired() ||
      !this.isReady() ||
      this.isLoading()
    ) {
      return;
    }

    const generation = this.generation;

    this.isArchiving.set(ticketPackage.id);

    this.ticketPackageService
      .archivePackage(ticketPackage.id)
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

          this.packageToArchive.set(null);

          this.feedback.remove(this.translation.t('admin.ops.archived'));

          this.loadPackages();
        },

        error: (error: unknown) => {
          if (this.current(generation, id)) {
            this.packageToArchive.set(null);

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
  // OPEN SESSION MANAGER
  // ========================================

  openSessionManager(ticketPackage: AdminEventTicketPackageResponse): void {
    if (this.canAct() && !this.isFormOpen() && ticketPackage.status === 'Active') {
      this.managingPackage.set(ticketPackage);

      this.loadPackageSessions();
    }
  }

  // ========================================
  // LOAD SESSIONS & EXISTING LINKS
  // ========================================

  private loadPackageSessions(): void {
    const ticketPackage = this.managingPackage();

    const id = this.eventId();

    if (
      !ticketPackage ||
      id === null ||
      this.isLoadingSessions() ||
      this.isChangingSessionLink() !== null
    ) {
      return;
    }

    const generation = this.generation;

    const request = ++this.sessionRequestId;

    this.isLoadingSessions.set(true);

    this.sessionErrorKey.set(null);

    this.sessionCanRetry.set(false);

    forkJoin({
      sessions: this.sessionService.getSessions(id),

      links: this.ticketPackageService.getLinkedSessions(ticketPackage.id),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ sessions, links }) => {
          if (
            !this.current(generation, id) ||
            request !== this.sessionRequestId ||
            this.managingPackage()?.id !== ticketPackage.id
          ) {
            return;
          }

          this.sessions.set(sessions);

          this.linkedSessionIds.set(links);

          this.isLoadingSessions.set(false);
        },

        error: (error: unknown) => {
          if (
            !this.current(generation, id) ||
            request !== this.sessionRequestId ||
            this.managingPackage()?.id !== ticketPackage.id
          ) {
            return;
          }

          console.error('Link load failed', error);

          this.isLoadingSessions.set(false);

          this.sessionErrorKey.set(adminOperationError(error, 'admin.ops.loadError'));

          this.sessionCanRetry.set(retryableAdminError(error));
        },
      });
  }

  retrySessionLoad(): void {
    if (this.sessionCanRetry()) {
      this.loadPackageSessions();
    }
  }

  // ========================================
  // CLOSE SESSION MANAGER
  // ========================================

  private resetSessionManager(): void {
    ++this.sessionRequestId;

    this.managingPackage.set(null);

    this.sessions.set([]);

    this.linkedSessionIds.set([]);

    this.isLoadingSessions.set(false);

    this.isChangingSessionLink.set(null);

    this.sessionErrorKey.set(null);

    this.sessionCanRetry.set(false);
  }

  closeSessionManager(): void {
    if (this.isChangingSessionLink() === null) {
      this.resetSessionManager();
    }
  }

  isSessionLinked(id: number): boolean {
    return this.linkedSessionIds().includes(id);
  }

  // ========================================
  // LINK / UNLINK SESSION
  // ========================================

  toggleSessionLink(sessionId: number): void {
    const ticketPackage = this.managingPackage();

    const id = this.eventId();

    if (
      !ticketPackage ||
      id === null ||
      this.isBusy() ||
      this.sessionErrorMessage() ||
      !this.sessions().some(
        (session) =>
          session.id === sessionId && session.eventId === id && session.status === 'Active',
      )
    ) {
      return;
    }

    const generation = this.generation;

    const request = this.sessionRequestId;

    const linked = this.isSessionLinked(sessionId);

    this.isChangingSessionLink.set(sessionId);

    const request$ = linked
      ? this.ticketPackageService.unlinkSession(ticketPackage.id, sessionId)
      : this.ticketPackageService.linkSession(ticketPackage.id, sessionId);

    const current = () =>
      this.current(generation, id) &&
      request === this.sessionRequestId &&
      this.managingPackage()?.id === ticketPackage.id;

    request$
      .pipe(
        takeUntilDestroyed(this.destroyRef),

        finalize(() => {
          if (current()) {
            this.isChangingSessionLink.set(null);
          }
        }),
      )
      .subscribe({
        next: () => {
          if (!current()) {
            return;
          }

          this.linkedSessionIds.update((ids) =>
            linked ? ids.filter((item) => item !== sessionId) : [...new Set([...ids, sessionId])],
          );

          this.feedback.success(
            this.translation.t(linked ? 'admin.ops.unlinkSuccess' : 'admin.ops.linkSuccess'),
          );
        },

        error: (error: unknown) => {
          if (!current()) {
            return;
          }

          console.error('Link update failed', error);

          this.sessionErrorKey.set(
            uncertainAdminWrite(error)
              ? 'admin.ops.uncertain'
              : adminOperationError(error, 'admin.ops.linkError'),
          );

          this.sessionCanRetry.set(true);

          this.feedback.error(
            this.sessionErrorMessage() ?? this.translation.t('admin.ops.linkError'),
          );
        },
      });
  }

  // ========================================
  // LOCALIZED DISPLAY HELPERS
  // ========================================

  packageName(ticketPackage: AdminEventTicketPackageResponse): string {
    return resolveLocalizedText(
      this.languageService.language(),
      ticketPackage.name,
      ticketPackage.nameAr,
      ticketPackage.nameEn,
    );
  }

  packageDescription(ticketPackage: AdminEventTicketPackageResponse): string {
    return resolveLocalizedText(
      this.languageService.language(),
      ticketPackage.description,
      ticketPackage.descriptionAr,
      ticketPackage.descriptionEn,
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

  statusLabel(status: string): string {
    return this.translation.t(adminStatusKey(status));
  }

  dateTime(value: string | null): string {
    return (
      formatAdminDateTime(value, this.languageService.language(), 'wall') ||
      this.translation.t('common.notAvailable')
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
