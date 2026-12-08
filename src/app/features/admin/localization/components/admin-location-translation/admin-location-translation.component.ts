import { HttpErrorResponse } from '@angular/common/http';

import { Component, computed, DestroyRef, inject, input, signal } from '@angular/core';

import { FormsModule } from '@angular/forms';

import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';

import {
  EMPTY,
  Subject,
  catchError,
  distinctUntilChanged,
  finalize,
  map,
  of,
  startWith,
  switchMap,
  timer,
} from 'rxjs';

import type { Observable } from 'rxjs';

import { TranslationService } from '../../../../../core/services/translation.service';

import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

import type { TranslationKey } from '../../../../../core/localization/translations';

import { AdminLocationTranslationsService } from '../../services/admin-location-translations.service';

import type {
  LocationTranslationResponse,
  LocationTranslationScope,
} from '../../models/admin-localization.model';

import {
  buildAdminLocationScope,
  findAdminLocationInScope,
  getAdminLocationContextKey,
  getAdminLocationCoverage,
  getAvailableAdminLocationScopes,
  getDefaultAdminLocationScope,
  isValidAdminLocationContext,
  normalizeAdminLocationContext,
  sameAdminLocationText,
} from '../../helpers/admin-location.helper';

import type { AdminLocationContext } from '../../helpers/admin-location.helper';

import {
  createBilingualText,
  hasBilingualTextChanged,
  isValidRequiredBilingualText,
} from '../../helpers/admin-localization.helper';

// ========================================
// COMPONENT MODELS
// ========================================

type LocationEditorStatus = 'checking' | 'ready' | 'error';

interface LocationEditorState {
  key: string;

  status: LocationEditorStatus;

  rows: LocationTranslationResponse[] | null;

  error: TranslationKey | null;

  blocked: boolean;
}

interface LocationNameDraft {
  ar: string;

  en: string;
}

@Component({
  selector: 'app-admin-location-translation',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './admin-location-translation.component.html',
})
export class AdminLocationTranslationComponent {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly locationsService = inject(AdminLocationTranslationsService);

  private readonly feedback = inject(UiFeedbackService);

  private readonly destroyRef = inject(DestroyRef);

  readonly translation = inject(TranslationService);

  readonly localeFormat = inject(LocaleFormatService);

  // ========================================
  // INPUTS
  // ========================================

  readonly context = input.required<AdminLocationContext>();

  readonly disabled = input(false);

  // ========================================
  // LOCATION CONTEXT
  // ========================================

  readonly normalizedContext = computed(() => normalizeAdminLocationContext(this.context()));

  private readonly contextKey = computed(() =>
    getAdminLocationContextKey(this.normalizedContext()),
  );

  readonly validContext = computed(() => isValidAdminLocationContext(this.normalizedContext()));

  // ========================================
  // EDITOR STATE
  // ========================================

  private readonly state = signal<LocationEditorState | null>(null);

  readonly editorOpen = signal(false);

  readonly isSaving = signal(false);

  private readonly reloadRequests = new Subject<void>();

  private readonly searchDelay = 400;

  readonly view = computed(() => {
    const state = this.state();

    return state?.key === this.contextKey() ? state : null;
  });

  readonly isLoading = computed(() => {
    if (!this.validContext()) {
      return false;
    }

    const view = this.view();

    return view === null || view.status === 'checking';
  });

  readonly isBusy = computed(() => this.isLoading() || this.isSaving());

  // ========================================
  // TRANSLATION SCOPES
  // ========================================

  readonly selectedScope = signal<LocationTranslationScope>('city');

  readonly scopeLabels: Record<LocationTranslationScope, TranslationKey> = {
    global: 'admin.location.scope.global',

    city: 'admin.location.scope.city',

    parentVenue: 'admin.location.scope.parentVenue',

    event: 'admin.location.scope.event',
  };

  readonly availableScopes = computed(() =>
    getAvailableAdminLocationScopes(this.normalizedContext()),
  );

  // ========================================
  // EXISTING ENTRY
  // ========================================

  readonly selectedEntry = computed(() => {
    const rows = this.view()?.rows;

    if (!rows) {
      return null;
    }

    return findAdminLocationInScope(rows, this.normalizedContext(), this.selectedScope());
  });

  // ========================================
  // TRANSLATION DRAFTS
  // ========================================

  private readonly drafts = signal<Partial<Record<LocationTranslationScope, LocationNameDraft>>>(
    {},
  );

  readonly draft = computed<LocationNameDraft>(() => {
    const currentDraft = this.drafts()[this.selectedScope()];

    if (currentDraft) {
      return currentDraft;
    }

    const entry = this.selectedEntry();

    return {
      ar: entry?.nameAr ?? '',

      en: entry?.nameEn ?? '',
    };
  });

  // ========================================
  // TRANSLATION COVERAGE
  // ========================================

  readonly coverage = computed(() => {
    const rows = this.view()?.rows;

    if (!rows) {
      return null;
    }

    return getAdminLocationCoverage(rows, this.normalizedContext());
  });

  readonly canSave = computed(() => {
    const view = this.view();

    return (
      this.validContext() &&
      this.editorOpen() &&
      !this.disabled() &&
      !this.isBusy() &&
      view !== null &&
      view.status === 'ready' &&
      view.rows !== null &&
      !view.blocked &&
      this.availableScopes().includes(this.selectedScope())
    );
  });

  // ========================================
  // INITIALIZATION
  // ========================================

  constructor() {
    toObservable(this.normalizedContext)
      .pipe(
        distinctUntilChanged(
          (previous, current) =>
            getAdminLocationContextKey(previous) === getAdminLocationContextKey(current),
        ),

        switchMap((context) => {
          // Reset the editor only when the location context changes.
          // Language changes do not affect this stream.
          this.editorOpen.set(false);

          this.drafts.set({});

          this.selectedScope.set(getDefaultAdminLocationScope(context));

          if (!isValidAdminLocationContext(context)) {
            this.state.set(null);

            return EMPTY;
          }

          return this.reloadRequests.pipe(
            map(() => true),

            startWith(false),

            switchMap((immediate) => this.checkTranslations(context, immediate)),
          );
        }),

        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((state) => {
        if (state.key === this.contextKey()) {
          this.state.set(state);
        }
      });
  }

  // ========================================
  // AUTOMATIC TRANSLATION CHECK
  // ========================================

  private checkTranslations(
    context: AdminLocationContext,
    immediate: boolean,
  ): Observable<LocationEditorState> {
    const key = getAdminLocationContextKey(context);

    this.state.set({
      key,

      status: 'checking',

      rows: null,

      error: null,

      blocked: false,
    });

    const delay$ = immediate ? of(0) : timer(this.searchDelay);

    return delay$.pipe(
      switchMap(() => this.locationsService.findMatchingTranslations(context)),

      map((rows): LocationEditorState => ({
        key,

        status: 'ready',

        rows,

        error: null,

        blocked: false,
      })),

      catchError((error: unknown) => {
        console.error('Failed to load location translations:', error);

        return of<LocationEditorState>({
          key,

          status: 'error',

          rows: null,

          error: this.resolveErrorKey(error, 'admin.location.loadError'),

          blocked: false,
        });
      }),
    );
  }

  // ========================================
  // EXPLICIT RELOAD
  // ========================================

  reloadTranslations(): void {
    if (!this.validContext() || this.disabled() || this.isBusy() || !this.view()) {
      return;
    }

    // Reload is an explicit action.
    // Discard old drafts before fetching the latest version.
    this.drafts.set({});

    this.reloadRequests.next();
  }

  // ========================================
  // EDITOR VISIBILITY
  // ========================================

  toggleEditor(): void {
    if (this.disabled() || this.isBusy() || this.view()?.status !== 'ready') {
      return;
    }

    // Closing the editor does not discard its drafts.
    this.editorOpen.update((open) => !open);
  }

  // ========================================
  // SELECT TRANSLATION SCOPE
  // ========================================

  selectScope(scope: LocationTranslationScope): void {
    if (!this.canSave() || !this.availableScopes().includes(scope)) {
      return;
    }

    this.selectedScope.set(scope);
  }

  // ========================================
  // UPDATE DRAFT
  // ========================================

  updateDraft(language: 'ar' | 'en', value: string): void {
    if (!this.canSave()) {
      return;
    }

    const scope = this.selectedScope();

    const draft = this.draft();

    this.drafts.update((drafts) => ({
      ...drafts,

      [scope]: {
        ...draft,

        [language]: value,
      },
    }));
  }

  // ========================================
  // SAVE TRANSLATION
  // ========================================

  saveTranslation(): void {
    if (!this.canSave()) {
      return;
    }

    const initialView = this.view();

    if (!initialView || initialView.rows === null) {
      return;
    }

    const context = this.normalizedContext();

    const scope = this.selectedScope();

    const scopeValues = buildAdminLocationScope(context, scope);

    if (scopeValues === null || context.originalText === null) {
      this.feedback.warning(this.translation.t('admin.location.invalidContext'));

      return;
    }

    const draft = this.draft();

    const pair = createBilingualText(draft.ar, draft.en);

    if (!isValidRequiredBilingualText(pair, 200)) {
      this.feedback.warning(
        this.translation.t('admin.location.invalidNames', {
          length: this.localeFormat.formatNumber(200),
        }),
      );

      return;
    }

    const existing = this.selectedEntry();

    const nameAr = pair.ar!;

    const nameEn = pair.en!;

    if (existing) {
      const previous = createBilingualText(existing.nameAr, existing.nameEn);

      if (!hasBilingualTextChanged(previous, pair)) {
        this.feedback.info(this.translation.t('admin.location.noChanges'));

        this.editorOpen.set(false);

        return;
      }

      if (!existing.version?.trim()) {
        this.markConflict(initialView, 'admin.content.conflict');

        return;
      }
    }

    this.isSaving.set(true);

    const request$ = existing
      ? this.locationsService.patchLocationTranslation(existing.id, {
          expectedVersion: existing.version,

          fields: {
            nameAr,

            nameEn,
          },
        })
      : this.locationsService.createLocationTranslation({
          originalText: context.originalText,

          ...scopeValues,

          nameAr,

          nameEn,
        });

    request$
      .pipe(
        takeUntilDestroyed(this.destroyRef),

        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: (entry) => {
          // Never apply a response to a different editor context
          // or a more recent search result.
          if (this.view() === initialView) {
            this.applySavedEntry(initialView, scope, entry);

            this.editorOpen.set(false);
          } else if (
            this.validContext() &&
            this.view() &&
            sameAdminLocationText(context.originalText, this.normalizedContext().originalText)
          ) {
            // The same location may be affected by a shared scope.
            // Refresh without repeating the write.
            this.reloadRequests.next();
          }

          this.feedback.success(
            this.translation.t(existing ? 'admin.location.updated' : 'admin.location.created'),
          );
        },

        error: (error: unknown) => {
          console.error('Failed to save location translation:', error);

          const errorKey = this.resolveErrorKey(error, 'admin.location.saveError');

          if (this.view() === initialView) {
            if (
              error instanceof HttpErrorResponse &&
              (error.status === 409 || error.status === 404)
            ) {
              // Preserve the draft and block unsafe retries.
              this.markConflict(initialView, errorKey);
            } else {
              this.state.set({
                ...initialView,

                error: errorKey,
              });
            }
          }

          this.feedback.error(this.translation.t(errorKey));
        },
      });
  }

  // ========================================
  // APPLY SAVED TRANSLATION
  // ========================================

  private applySavedEntry(
    initialView: LocationEditorState,
    scope: LocationTranslationScope,
    entry: LocationTranslationResponse,
  ): void {
    if (this.view() !== initialView || initialView.rows === null) {
      return;
    }

    const exists = initialView.rows.some((item) => item.id === entry.id);

    const rows = exists
      ? initialView.rows.map((item) => (item.id === entry.id ? entry : item))
      : [...initialView.rows, entry];

    this.state.set({
      ...initialView,

      rows,

      error: null,

      blocked: false,
    });

    // Remove the saved draft only.
    // Preserve unsaved drafts belonging to other scopes.
    this.drafts.update((drafts) => {
      const updated = { ...drafts };

      delete updated[scope];

      return updated;
    });
  }

  // ========================================
  // CONCURRENCY CONTROL
  // ========================================

  private markConflict(initialView: LocationEditorState, errorKey: TranslationKey): void {
    if (this.view() !== initialView) {
      return;
    }

    this.state.set({
      ...initialView,

      error: errorKey,

      blocked: true,
    });
  }

  // ========================================
  // ERROR LOCALIZATION
  // ========================================

  private resolveErrorKey(error: unknown, fallback: TranslationKey): TranslationKey {
    if (!(error instanceof HttpErrorResponse)) {
      return fallback;
    }

    if (error.status === 401) {
      return 'admin.common.sessionExpired';
    }

    if (error.status === 403) {
      return 'admin.common.forbidden';
    }

    switch (error.error?.title) {
      case 'Localization.DuplicateLocation':
        return 'admin.location.duplicate';

      case 'Localization.LocationNotFound':
        return 'admin.location.notFound';

      case 'City.NotFound':
      case 'Event.NotFound':
        return 'admin.location.relatedNotFound';

      case 'Localization.StaleVersion':
      case 'Localization.ConcurrentUpdate':
        return 'admin.content.conflict';

      case 'Localization.BothLanguagesRequired':
        return 'admin.content.bothLanguagesRequired';

      case 'Localization.InvalidValue':
      case 'Localization.InvalidPatch':
      case 'Localization.UnknownField':
        return 'admin.content.invalidTranslation';

      case 'Localization.InvalidQuery':
        return 'admin.location.invalidContext';

      default:
        if (error.status === 409) {
          return 'admin.content.conflict';
        }

        if (error.status === 404) {
          return 'admin.location.notFound';
        }

        return fallback;
    }
  }
}
