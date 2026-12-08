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

import { EMPTY, concatMap, finalize, forkJoin, map, of, tap } from 'rxjs';

import { LucideArrowLeft, LucideCheck, LucideImage } from '@lucide/angular';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';
import { TranslationService } from '../../../../../core/services/translation.service';
import { LanguageService } from '../../../../../core/services/language.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import type { TranslationKey } from '../../../../../core/localization/translations';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';
import { AdminHelpComponent } from '../../../../../shared/components/admin-help/admin-help.component';

import type { AdminHelpSection } from '../../../../../shared/models/admin-help.model';

import { CategoryResponse } from '../../../../user/categories/models/category.model';
import { CategoriesService } from '../../../../user/categories/services/categories.service';

import { AdminAreaResponse } from '../../../areas/models/admin-area.model';
import { AdminAreasService } from '../../../areas/services/admin-areas.service';

import { AdminOrganizerResponse } from '../../../organizers/models/admin-organizer.model';
import { AdminOrganizersService } from '../../../organizers/services/admin-organizers.service';

import {
  ADMIN_EVENT_CURRENCY,
  AdminEventResponse,
  AdminUpdateEventRequest,
} from '../../models/admin-event.model';

import { AdminEventsService } from '../../services/admin-events.service';

import { AdminTranslationsService } from '../../../localization/services/admin-translations.service';

import { AdminLocationTranslationsService } from '../../../localization/services/admin-location-translations.service';

import { AdminLocationTranslationComponent } from '../../../localization/components/admin-location-translation/admin-location-translation.component';

import type {
  AdminTranslationSnapshot,
  DetailsTranslationField,
} from '../../../localization/models/admin-localization.model';

import {
  ADMIN_CITIES,
  buildCreateAreaRequest,
  buildCreateOrganizerRequest,
  hasMatchingLookupTranslations,
  resolveAdminLookupName,
  sortAdminLookups,
} from '../../../localization/helpers/admin-lookup.helper';

import type { AdminLocalizedLookup } from '../../../localization/helpers/admin-lookup.helper';

import { getAdminLocationCoverage } from '../../../localization/helpers/admin-location.helper';

import type { AdminLocationContext } from '../../../localization/helpers/admin-location.helper';

import { normalizeAdminText } from '../../../localization/helpers/admin-localization.helper';

import {
  ADMIN_EVENT_MOOD_OPTIONS,
  AdminEventMood,
  hasAdminEventMood,
  isValidAdminEventMoodMask,
  toggleAdminEventMood,
} from '../../../localization/helpers/admin-event-moods.helper';

import {
  buildAdminEventContent,
  createAdminEventTranslationDraft,
  getAdminEventLocationRequirements,
  isMatchingAdminEventSnapshot,
  preserveAdminEventOriginal,
  readAdminEventDetailsTranslations,
  synchronizeAdminEventDetailsFields,
} from '../../helpers/admin-event-localization.helper';

import type {
  AdminEventContentField,
  AdminEventContentResult,
  AdminEventTranslationDraft,
} from '../../helpers/admin-event-localization.helper';

import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';

import { resolveLocalizedText } from '../../../../../shared/helpers/localized-text.helper';

// ========================================
// LOCAL MODELS
// ========================================

type SubmissionStage = 'location' | 'area' | 'organizer' | 'event';

@Component({
  selector: 'app-admin-edit-event',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    SkeletonComponent,
    ErrorStateComponent,
    AdminHelpComponent,
    AdminLocationTranslationComponent,
    LucideArrowLeft,
    LucideCheck,
    LucideImage,
  ],
  templateUrl: './admin-edit-event.component.html',
  styleUrl: './admin-edit-event.component.css',
})
export class AdminEditEventComponent implements OnInit {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  private readonly adminEventsService = inject(AdminEventsService);
  private readonly adminAreasService = inject(AdminAreasService);
  private readonly adminOrganizersService = inject(AdminOrganizersService);
  private readonly categoriesService = inject(CategoriesService);

  private readonly translationsService = inject(AdminTranslationsService);
  private readonly locationsService = inject(AdminLocationTranslationsService);

  private readonly feedback = inject(UiFeedbackService);
  private readonly languageService = inject(LanguageService);

  readonly translation = inject(TranslationService);
  readonly localeFormat = inject(LocaleFormatService);

  // ========================================
  // PAGE STATE
  // ========================================

  readonly event = signal<AdminEventResponse | null>(null);

  private readonly snapshot = signal<AdminTranslationSnapshot | null>(null);

  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly canRetry = signal(false);

  private readonly errorKey = signal<TranslationKey | null>(null);

  readonly errorMessage = computed(() => {
    const key = this.errorKey();

    return key ? this.translation.t(key) : null;
  });

  private eventId: number | null = null;
  private requestId = 0;
  private areaRequestId = 0;

  // ========================================
  // AREA LOADING
  // ========================================

  readonly isLoadingAreas = signal(false);

  private readonly areaErrorKey = signal<TranslationKey | null>(null);

  readonly areaErrorMessage = computed(() => {
    const key = this.areaErrorKey();

    return key ? this.translation.t(key) : null;
  });

  // ========================================
  // SUBMISSION STATE
  // ========================================

  readonly reloadRequired = signal(false);
  readonly isSaved = signal(false);

  private readonly saveErrorKey = signal<TranslationKey | null>(null);

  readonly saveErrorMessage = computed(() => {
    const key = this.saveErrorKey();

    return key ? this.translation.t(key) : null;
  });

  private readonly locationEditors = viewChildren(AdminLocationTranslationComponent);

  readonly isLocationSaving = computed(() =>
    this.locationEditors().some((editor) => editor.isSaving()),
  );

  readonly legacyCurrency = computed(() => {
    const event = this.event();

    return event !== null && event.currency.trim().toUpperCase() !== ADMIN_EVENT_CURRENCY;
  });

  readonly isSubmitDisabled = computed(
    () =>
      this.event() === null ||
      this.snapshot() === null ||
      this.isLoading() ||
      this.isSaving() ||
      this.isLoadingAreas() ||
      this.areaErrorKey() !== null ||
      this.isLocationSaving() ||
      this.reloadRequired() ||
      this.legacyCurrency() ||
      this.isSaved(),
  );

  // ========================================
  // LOOKUP DATA
  // ========================================

  private readonly categoryData = signal<CategoryResponse[]>([]);

  private readonly areaData = signal<AdminAreaResponse[]>([]);

  private readonly organizerData = signal<AdminOrganizerResponse[]>([]);

  readonly categories = computed(() =>
    sortAdminLookups(this.categoryData(), this.languageService.language()),
  );

  readonly areas = computed(() =>
    sortAdminLookups(this.areaData(), this.languageService.language()),
  );

  readonly organizers = computed(() =>
    sortAdminLookups(this.organizerData(), this.languageService.language()),
  );

  readonly cities = ADMIN_CITIES;

  displayLookupName(lookup: AdminLocalizedLookup): string {
    return resolveAdminLookupName(lookup, this.languageService.language());
  }

  displayEventTitle(event: AdminEventResponse): string {
    return resolveLocalizedText(
      this.languageService.language(),
      event.title,
      event.titleAr,
      event.titleEn,
    );
  }

  // ========================================
  // INLINE LOOKUP STATE
  // ========================================

  readonly addingNewArea = signal(false);
  readonly addingNewOrganizer = signal(false);

  private previousAreaId: number | null = null;
  private previousOrganizerId: number | null = null;

  // ========================================
  // EVENT FORM
  // ========================================

  readonly form = this.formBuilder.group({
    // Original content
    title: ['', [Validators.required, Validators.maxLength(200)]],
    description: ['', Validators.maxLength(2000)],
    address: ['', Validators.maxLength(500)],

    // Stored content translations
    titleAr: ['', Validators.maxLength(200)],
    titleEn: ['', Validators.maxLength(200)],

    descriptionAr: ['', Validators.maxLength(2000)],
    descriptionEn: ['', Validators.maxLength(2000)],

    addressAr: ['', Validators.maxLength(500)],
    addressEn: ['', Validators.maxLength(500)],

    // Category and organizer
    categoryId: [null as number | null, Validators.required],

    organizerId: [null as number | null],

    newOrganizerName: [''],
    newOrganizerNameAr: [''],
    newOrganizerNameEn: [''],

    // Location
    cityId: [null as number | null, Validators.required],

    areaId: [null as number | null],

    newAreaName: [''],
    newAreaNameAr: [''],
    newAreaNameEn: [''],

    venue: ['', Validators.maxLength(200)],
    hall: ['', Validators.maxLength(200)],

    // Pricing and capacity
    price: [0, [Validators.required, Validators.min(0)]],

    capacity: [1, [Validators.required, Validators.min(1)]],

    isBigEvent: [false],

    minimumAge: [null as number | null, Validators.min(0)],

    // Media and details
    imageUrl: ['', Validators.maxLength(500)],
    detailsJson: [''],
  });

  private readonly formValue = signal(this.form.getRawValue());

  // ========================================
  // CURRENCY & EXISTING CAPACITY
  // ========================================

  readonly currencyLabel = computed(() => {
    const currency = this.event()?.currency ?? ADMIN_EVENT_CURRENCY;

    if (currency.trim().toUpperCase() !== ADMIN_EVENT_CURRENCY) {
      return currency;
    }

    return this.languageService.isArabic() ? 'ج.م' : 'EGP';
  });

  readonly bookedTickets = computed(() => {
    const event = this.event();

    return event ? Math.max(0, event.capacity - event.availableTickets) : 0;
  });

  // ========================================
  // TRANSLATION LABELS
  // ========================================

  readonly contentLabels: Record<AdminEventContentField, TranslationKey> = {
    title: 'admin.eventForm.title',
    description: 'admin.eventForm.description',
    address: 'admin.eventForm.address',
  };

  readonly translationLanguages = [
    {
      code: 'ar',
      suffix: 'Ar',
      direction: 'rtl',
      label: 'admin.content.arabic',
    },
    {
      code: 'en',
      suffix: 'En',
      direction: 'ltr',
      label: 'admin.content.english',
    },
  ] as const;

  // ========================================
  // LOCATION CONTEXTS
  // ========================================

  readonly venueContext = computed<AdminLocationContext>(() => {
    const value = this.formValue();

    return {
      originalText: normalizeAdminText(value.venue),
      cityId: value.cityId,
      parentVenue: null,
      eventId: this.event()?.id ?? null,
    };
  });

  readonly hallContext = computed<AdminLocationContext>(() => {
    const value = this.formValue();

    return {
      originalText: normalizeAdminText(value.hall),
      cityId: value.cityId,
      parentVenue: normalizeAdminText(value.venue),
      eventId: this.event()?.id ?? null,
    };
  });

  // ========================================
  // EVENT MOODS
  // ========================================

  readonly moodOptions = ADMIN_EVENT_MOOD_OPTIONS;

  readonly selectedMoods = signal<number>(AdminEventMood.None);

  isMoodSelected(mood: AdminEventMood): boolean {
    return hasAdminEventMood(this.selectedMoods(), mood);
  }

  toggleMood(mood: AdminEventMood): void {
    if (this.isEditingLocked()) {
      return;
    }

    this.selectedMoods.update((mask) => toggleAdminEventMood(mask, mood));
  }

  // ========================================
  // DETAILS TRANSLATIONS
  // ========================================

  readonly detailsFields = signal<DetailsTranslationField[] | null>([]);

  private lastValidDetailsFields: DetailsTranslationField[] = [];

  readonly detailsLabels: Readonly<Record<string, TranslationKey>> = {
    difficulty: 'admin.eventForm.details.difficulty',

    experience_type: 'admin.eventForm.details.experienceType',

    'details.activity_type': 'admin.eventForm.details.activityType',

    'details.experience_level': 'admin.eventForm.details.experienceLevel',

    'details.equipment_included': 'admin.eventForm.details.equipmentIncluded',

    'details.instruction_included': 'admin.eventForm.details.instructionIncluded',
  };

  private synchronizeDetails(json: string | null): void {
    const fields = synchronizeAdminEventDetailsFields(json, this.lastValidDetailsFields);

    this.detailsFields.set(fields);

    if (fields !== null) {
      this.lastValidDetailsFields = fields;
    }
  }

  updateDetailsTranslation(path: string, language: 'ar' | 'en', value: string): void {
    if (this.isEditingLocked()) {
      return;
    }

    const fields = this.detailsFields();

    if (fields === null) {
      return;
    }

    const updated = fields.map((field) =>
      field.path === path
        ? {
            ...field,
            [language]: value,
          }
        : field,
    );

    this.detailsFields.set(updated);

    this.lastValidDetailsFields = updated;
  }

  // ========================================
  // IMAGE HELPERS
  // ========================================

  readonly getImageUrl = getImageUrl;
  readonly handleImageError = handleImageError;

  // ========================================
  // ADMIN GUIDE
  // ========================================

  readonly helpSections = computed<AdminHelpSection[]>(() => {
    const t = (key: TranslationKey) => this.translation.t(key);

    return [
      {
        title: t('admin.eventForm.basic'),

        items: [
          {
            title: t('admin.eventForm.title'),
            description: t('admin.eventForm.guide.content'),
          },
          {
            title: t('admin.lookup.organizer'),
            description: t('admin.eventForm.guide.organizer'),
          },
          {
            title: t('admin.events.moods'),
            description: t('admin.eventForm.guide.moods'),
          },
        ],
      },
      {
        title: t('admin.eventForm.location'),

        items: [
          {
            title: t('admin.lookup.city'),
            description: t('admin.eventForm.guide.location'),
          },
        ],
      },
      {
        title: t('admin.eventForm.pricing'),

        items: [
          {
            title: t('admin.events.price'),
            description: t('admin.eventForm.guide.price'),
          },
          {
            title: t('admin.eventForm.capacity'),
            description: t('admin.eventForm.guide.capacity'),
          },
          {
            title: t('admin.eventForm.minimumAge'),
            description: t('admin.eventForm.guide.age'),
          },
          {
            title: t('admin.eventForm.bigEvent'),
            description: t('admin.eventForm.guide.bigEvent'),
          },
        ],
      },
      {
        title: t('admin.eventForm.media'),

        items: [
          {
            title: t('admin.eventForm.imageUrl'),
            description: t('admin.eventForm.guide.image'),
          },
          {
            title: t('admin.eventForm.details'),
            description: t('admin.eventForm.guide.details'),
          },
        ],
      },
      {
        title: t('admin.events.guide.bookingTitle'),

        items: [
          {
            title: t('admin.events.bookingConfiguration'),
            description: t('admin.events.guide.booking'),
          },
          {
            title: t('admin.events.recurrence'),
            description: t('admin.events.guide.recurrence'),
          },
          {
            title: t('admin.events.sessions'),
            description: t('admin.events.guide.sessions'),
          },
          {
            title: t('admin.events.ticketPackages'),
            description: t('admin.events.guide.packages'),
          },
        ],
      },
    ];
  });

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    this.form.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.formValue.set(this.form.getRawValue());
    });

    this.form.controls.cityId.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((cityId) => {
        ++this.areaRequestId;

        this.previousAreaId = null;

        this.form.controls.areaId.setValue(null);

        this.clearAreaDraft();

        this.addingNewArea.set(false);

        this.areaData.set([]);

        this.areaErrorKey.set(null);

        if (cityId) {
          this.loadAreas(cityId);
        } else {
          this.isLoadingAreas.set(false);
        }
      });

    this.form.controls.detailsJson.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((json) => {
        this.synchronizeDetails(json);
      });

    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const rawId = params.get('id');

      const id = rawId ? Number(rawId) : NaN;

      // Invalidate responses belonging to the previous event.
      ++this.requestId;
      ++this.areaRequestId;

      this.event.set(null);
      this.snapshot.set(null);

      this.isLoading.set(false);
      this.isSaving.set(false);
      this.isLoadingAreas.set(false);

      this.reloadRequired.set(false);
      this.isSaved.set(false);

      this.errorKey.set(null);
      this.areaErrorKey.set(null);
      this.saveErrorKey.set(null);

      this.canRetry.set(false);

      if (!Number.isSafeInteger(id) || id <= 0) {
        this.eventId = null;

        this.errorKey.set('admin.eventForm.invalidId');

        return;
      }

      this.eventId = id;

      this.loadEvent();
    });
  }

  // ========================================
  // LOAD EVENT & TRANSLATION SNAPSHOT
  // ========================================

  private loadEvent(): void {
    const id = this.eventId;

    if (id === null || this.isLoading() || this.isSaving()) {
      return;
    }

    const requestId = ++this.requestId;

    ++this.areaRequestId;

    this.isLoading.set(true);
    this.isLoadingAreas.set(false);

    this.event.set(null);
    this.snapshot.set(null);

    this.errorKey.set(null);
    this.areaErrorKey.set(null);
    this.saveErrorKey.set(null);

    this.reloadRequired.set(false);
    this.isSaved.set(false);

    this.canRetry.set(false);

    this.categoryData.set([]);
    this.areaData.set([]);
    this.organizerData.set([]);

    forkJoin({
      event: this.adminEventsService.getEventById(id),

      snapshot: this.translationsService.getTranslations('events', id),

      categories: this.categoriesService.getCategories(),

      organizers: this.adminOrganizersService.getOrganizers(),
    })
      .pipe(
        concatMap((result) => {
          if (!this.isCurrentRequest(requestId, id)) {
            return EMPTY;
          }

          // Both endpoints must describe the same content version.
          if (!isMatchingAdminEventSnapshot(result.event, result.snapshot)) {
            this.isLoading.set(false);

            this.errorKey.set('admin.content.snapshotMismatch');

            this.canRetry.set(true);

            return EMPTY;
          }

          return this.adminAreasService.getAreas(result.event.city.id).pipe(
            map((areas) => ({
              ...result,
              areas,
            })),
          );
        }),

        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (result) => {
          if (!this.isCurrentRequest(requestId, id)) {
            return;
          }

          this.categoryData.set(result.categories);

          this.organizerData.set(result.organizers);

          this.areaData.set(result.areas);

          this.event.set(result.event);

          this.snapshot.set(result.snapshot);

          this.populateForm(result.event, result.snapshot);

          this.isLoading.set(false);
        },

        error: (error: HttpErrorResponse) => {
          if (!this.isCurrentRequest(requestId, id)) {
            return;
          }

          console.error('Failed to load edit event:', error);

          this.event.set(null);
          this.snapshot.set(null);

          this.isLoading.set(false);

          this.errorKey.set(this.resolveErrorKey(error, 'admin.eventForm.loadError'));

          this.canRetry.set(
            error.status === 0 ||
              error.status === 408 ||
              error.status === 429 ||
              error.status >= 500,
          );
        },
      });
  }

  private isCurrentRequest(requestId: number, eventId: number): boolean {
    return requestId === this.requestId && eventId === this.eventId;
  }

  // ========================================
  // POPULATE FORM
  // ========================================

  private populateForm(event: AdminEventResponse, snapshot: AdminTranslationSnapshot): void {
    const draft = createAdminEventTranslationDraft(snapshot);

    this.previousAreaId = event.area?.id ?? null;

    this.previousOrganizerId = event.organizer?.id ?? null;

    this.addingNewArea.set(false);
    this.addingNewOrganizer.set(false);

    this.form.reset(
      {
        title: event.title,

        description: event.description ?? '',

        address: event.address ?? '',

        titleAr: draft.title.ar,
        titleEn: draft.title.en,

        descriptionAr: draft.description.ar,
        descriptionEn: draft.description.en,

        addressAr: draft.address.ar,
        addressEn: draft.address.en,

        organizerId: event.organizer?.id ?? null,

        newOrganizerName: '',
        newOrganizerNameAr: '',
        newOrganizerNameEn: '',

        categoryId: event.category.id,

        cityId: event.city.id,

        areaId: event.area?.id ?? null,

        newAreaName: '',
        newAreaNameAr: '',
        newAreaNameEn: '',

        venue: event.venue ?? '',
        hall: event.hall ?? '',

        price: event.price,

        capacity: event.capacity,

        isBigEvent: event.isBigEvent,

        minimumAge: event.minimumAge,

        imageUrl: event.imageUrl ?? '',

        detailsJson: event.detailsJson ?? '',
      },
      {
        emitEvent: false,
      },
    );

    // Explicitly synchronize signals after a silent form reset.
    this.formValue.set(this.form.getRawValue());

    this.selectedMoods.set(event.moods);

    const fields = readAdminEventDetailsTranslations(event.detailsJson, snapshot);

    this.detailsFields.set(fields);

    this.lastValidDetailsFields = fields ?? [];
  }

  // ========================================
  // RETRY / EXPLICIT RELOAD
  // ========================================

  retryLoad(): void {
    if (!this.canRetry() || this.isLoading() || this.isSaving()) {
      return;
    }

    this.loadEvent();
  }

  reloadLatestEvent(): void {
    if (!this.reloadRequired() || this.isLoading() || this.isSaving() || this.isLocationSaving()) {
      return;
    }

    // Explicitly discard the current draft.
    // Never retry a conflicting update automatically.
    this.loadEvent();
  }

  // ========================================
  // LOAD AREAS ON CITY CHANGE
  // ========================================

  private loadAreas(cityId: number): void {
    const requestId = ++this.areaRequestId;

    this.isLoadingAreas.set(true);
    this.areaErrorKey.set(null);

    this.adminAreasService
      .getAreas(cityId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (areas) => {
          if (requestId !== this.areaRequestId || this.form.controls.cityId.value !== cityId) {
            return;
          }

          this.areaData.set(areas);

          this.isLoadingAreas.set(false);
        },

        error: (error: HttpErrorResponse) => {
          if (requestId !== this.areaRequestId || this.form.controls.cityId.value !== cityId) {
            return;
          }

          console.error('Failed to load areas:', error);

          this.areaData.set([]);

          this.isLoadingAreas.set(false);

          this.areaErrorKey.set(this.resolveErrorKey(error, 'admin.lookup.areasLoadError'));
        },
      });
  }

  retryAreas(): void {
    const cityId = this.form.controls.cityId.value;

    if (!cityId || this.isLoadingAreas() || this.isEditingLocked()) {
      return;
    }

    this.loadAreas(cityId);
  }

  // ========================================
  // EDITING GUARDS
  // ========================================

  private isEditingLocked(): boolean {
    return (
      this.isSaving() ||
      this.isLocationSaving() ||
      this.reloadRequired() ||
      this.legacyCurrency() ||
      this.isSaved()
    );
  }

  // ========================================
  // AREA FORM ACTIONS
  // ========================================

  startAddingArea(): void {
    if (
      this.isEditingLocked() ||
      !this.form.controls.cityId.value ||
      this.isLoadingAreas() ||
      this.areaErrorKey()
    ) {
      return;
    }

    this.previousAreaId = this.form.controls.areaId.value;

    this.form.controls.areaId.setValue(null);

    this.clearAreaDraft();

    this.addingNewArea.set(true);
  }

  cancelAddingArea(): void {
    if (this.isEditingLocked()) {
      return;
    }

    this.form.controls.areaId.setValue(this.previousAreaId);

    this.clearAreaDraft();

    this.addingNewArea.set(false);
  }

  private clearAreaDraft(): void {
    this.form.patchValue({
      newAreaName: '',
      newAreaNameAr: '',
      newAreaNameEn: '',
    });
  }

  // ========================================
  // ORGANIZER FORM ACTIONS
  // ========================================

  startAddingOrganizer(): void {
    if (this.isEditingLocked()) {
      return;
    }

    this.previousOrganizerId = this.form.controls.organizerId.value;

    this.form.controls.organizerId.setValue(null);

    this.clearOrganizerDraft();

    this.addingNewOrganizer.set(true);
  }

  cancelAddingOrganizer(): void {
    if (this.isEditingLocked()) {
      return;
    }

    this.form.controls.organizerId.setValue(this.previousOrganizerId);

    this.clearOrganizerDraft();

    this.addingNewOrganizer.set(false);
  }

  private clearOrganizerDraft(): void {
    this.form.patchValue({
      newOrganizerName: '',
      newOrganizerNameAr: '',
      newOrganizerNameEn: '',
    });
  }

  // ========================================
  // NAVIGATION
  // ========================================

  goBack(): void {
    if (this.isSaving() || this.isLocationSaving()) {
      return;
    }

    void this.router.navigate(['/admin/events']);
  }

  // ========================================
  // SUBMIT EVENT
  // ========================================

  onSubmit(): void {
    const event = this.event();

    const snapshot = this.snapshot();

    if (!event || !snapshot || this.isSubmitDisabled()) {
      return;
    }

    this.form.markAllAsTouched();

    if (this.form.invalid) {
      this.feedback.warning(this.translation.t('admin.eventForm.invalidFields'));

      return;
    }

    const value = this.form.getRawValue();

    const categoryId = value.categoryId;
    const cityId = value.cityId;

    // ========================================
    // LOOKUP VALIDATION
    // ========================================

    if (
      !categoryId ||
      !this.categoryData().some((item) => item.id === categoryId) ||
      !cityId ||
      !this.cities.some((item) => item.id === cityId) ||
      (value.areaId !== null && !this.areaData().some((item) => item.id === value.areaId)) ||
      (value.organizerId !== null &&
        !this.organizerData().some((item) => item.id === value.organizerId))
    ) {
      this.feedback.warning(this.translation.t('admin.eventForm.invalidLookup'));

      return;
    }

    // ========================================
    // NUMERIC VALIDATION
    // ========================================

    const price = value.price;
    const capacity = value.capacity;
    const minimumAge = value.minimumAge;

    if (
      price === null ||
      !Number.isFinite(price) ||
      price < 0 ||
      capacity === null ||
      !Number.isSafeInteger(capacity) ||
      capacity <= 0 ||
      capacity > 2147483647 ||
      (minimumAge !== null &&
        (!Number.isSafeInteger(minimumAge) || minimumAge < 0 || minimumAge > 2147483647))
    ) {
      this.feedback.warning(this.translation.t('admin.eventForm.invalidNumber'));

      return;
    }

    if (capacity < this.bookedTickets()) {
      this.feedback.warning(this.translation.t('admin.eventForm.capacityTooLow'));

      return;
    }

    // ========================================
    // MOOD VALIDATION
    // ========================================

    const moods = this.selectedMoods();

    const moodsChanged = moods !== event.moods;

    // Unchanged legacy moods must not be overwritten.
    if (moodsChanged && !isValidAdminEventMoodMask(moods)) {
      this.feedback.warning(this.translation.t('admin.events.moodsRequired'));

      return;
    }

    // ========================================
    // CONTENT TRANSLATION VALIDATION
    // ========================================

    const draft: AdminEventTranslationDraft = {
      title: {
        ar: value.titleAr ?? '',
        en: value.titleEn ?? '',
      },

      description: {
        ar: value.descriptionAr ?? '',
        en: value.descriptionEn ?? '',
      },

      address: {
        ar: value.addressAr ?? '',
        en: value.addressEn ?? '',
      },
    };

    const content = buildAdminEventContent(value, draft, this.detailsFields(), snapshot);

    if (!content.valid) {
      this.showContentValidationError(content);

      return;
    }

    // ========================================
    // INLINE LOOKUP VALIDATION
    // ========================================

    const areaRequest = this.addingNewArea()
      ? buildCreateAreaRequest(cityId, {
          name: value.newAreaName ?? '',
          nameAr: value.newAreaNameAr ?? '',
          nameEn: value.newAreaNameEn ?? '',
        })
      : null;

    if (this.addingNewArea() && !areaRequest) {
      this.feedback.warning(
        this.translation.t('admin.lookup.nameRequired', {
          length: this.localeFormat.formatNumber(100),
        }),
      );

      return;
    }

    const organizerRequest = this.addingNewOrganizer()
      ? buildCreateOrganizerRequest({
          name: value.newOrganizerName ?? '',
          nameAr: value.newOrganizerNameAr ?? '',
          nameEn: value.newOrganizerNameEn ?? '',
        })
      : null;

    if (this.addingNewOrganizer() && !organizerRequest) {
      this.feedback.warning(
        this.translation.t('admin.lookup.nameRequired', {
          length: this.localeFormat.formatNumber(200),
        }),
      );

      return;
    }

    // ========================================
    // CAPTURE UPDATE PAYLOAD
    // ========================================

    const payload: AdminUpdateEventRequest = {
      ...content.original,

      categoryId,

      cityId,

      areaId: value.areaId,

      organizerId: value.organizerId,

      price,

      currency: ADMIN_EVENT_CURRENCY,

      capacity,

      minimumAge,

      isBigEvent: value.isBigEvent ?? false,

      imageUrl: preserveAdminEventOriginal(value.imageUrl, event.imageUrl, true),

      expectedVersion: snapshot.version,

      ...(moodsChanged ? { moods } : {}),

      ...(Object.keys(content.translations).length > 0
        ? { translations: content.translations }
        : {}),
    };

    // ========================================
    // LOCATION VALIDATION REQUIREMENTS
    // ========================================

    const requirements = getAdminEventLocationRequirements(
      cityId,
      content.original.venue,
      content.original.hall,
      event,
    );

    const venueContext: AdminLocationContext = {
      originalText: content.original.venue,
      cityId,
      parentVenue: null,
      eventId: event.id,
    };

    const hallContext: AdminLocationContext = {
      originalText: content.original.hall,
      cityId,
      parentVenue: content.original.venue,
      eventId: event.id,
    };

    const requestId = this.requestId;

    const eventId = event.id;

    const isCurrent = () => this.isCurrentRequest(requestId, eventId);

    let stage: SubmissionStage = 'location';

    this.isSaving.set(true);

    this.saveErrorKey.set(null);

    // ========================================
    // VERIFY ONLY CHANGED LOCATION CONTEXTS
    // ========================================

    forkJoin({
      venue: requirements.venue
        ? this.locationsService.findMatchingTranslations(venueContext)
        : of([]),

      hall: requirements.hall
        ? this.locationsService.findMatchingTranslations(hallContext)
        : of([]),
    })
      .pipe(
        concatMap(({ venue, hall }) => {
          if (!isCurrent()) {
            return EMPTY;
          }

          if (requirements.venue && !getAdminLocationCoverage(venue, venueContext).complete) {
            this.feedback.warning(this.translation.t('admin.location.venueRequired'));

            return EMPTY;
          }

          if (requirements.hall && !getAdminLocationCoverage(hall, hallContext).complete) {
            this.feedback.warning(this.translation.t('admin.location.hallRequired'));

            return EMPTY;
          }

          // ========================================
          // CREATE AREA IF NEEDED
          // ========================================

          if (!areaRequest) {
            return of(null);
          }

          stage = 'area';

          return this.adminAreasService.createArea(areaRequest).pipe(
            tap((area) => {
              if (!isCurrent()) {
                return;
              }

              const requested = areaRequest.translations?.name;

              if (requested && !hasMatchingLookupTranslations(area, requested)) {
                this.feedback.info(this.translation.t('admin.lookup.existingTranslations'));
              }

              this.areaData.update((items) => [
                ...items.filter((item) => item.id !== area.id),
                area,
              ]);

              payload.areaId = area.id;

              this.form.controls.areaId.setValue(area.id);

              this.previousAreaId = area.id;

              this.clearAreaDraft();

              this.addingNewArea.set(false);
            }),
          );
        }),

        // ========================================
        // CREATE ORGANIZER IF NEEDED
        // ========================================

        concatMap(() => {
          if (!isCurrent()) {
            return EMPTY;
          }

          if (!organizerRequest) {
            return of(null);
          }

          stage = 'organizer';

          return this.adminOrganizersService.createOrganizer(organizerRequest).pipe(
            tap((organizer) => {
              if (!isCurrent()) {
                return;
              }

              const requested = organizerRequest.translations?.name;

              if (requested && !hasMatchingLookupTranslations(organizer, requested)) {
                this.feedback.info(this.translation.t('admin.lookup.existingTranslations'));
              }

              this.organizerData.update((items) => [
                ...items.filter((item) => item.id !== organizer.id),
                organizer,
              ]);

              payload.organizerId = organizer.id;

              this.form.controls.organizerId.setValue(organizer.id);

              this.previousOrganizerId = organizer.id;

              this.clearOrganizerDraft();

              this.addingNewOrganizer.set(false);
            }),
          );
        }),

        // ========================================
        // UPDATE EVENT
        // ========================================

        concatMap(() => {
          if (!isCurrent()) {
            return EMPTY;
          }

          stage = 'event';

          return this.adminEventsService.updateEvent(eventId, payload);
        }),

        takeUntilDestroyed(this.destroyRef),

        finalize(() => {
          if (isCurrent()) {
            this.isSaving.set(false);
          }
        }),
      )
      .subscribe({
        next: () => {
          if (!isCurrent()) {
            return;
          }

          // Prevent another write using the old snapshot.
          this.isSaved.set(true);

          this.feedback.success(this.translation.t('admin.eventForm.updated'));

          void this.navigateAfterSave(requestId, eventId);
        },

        error: (error: unknown) => {
          if (!isCurrent()) {
            return;
          }

          this.handleSubmissionError(error, stage);
        },
      });
  }

  // ========================================
  // POST-SAVE NAVIGATION
  // ========================================

  private async navigateAfterSave(requestId: number, eventId: number): Promise<void> {
    try {
      const navigated = await this.router.navigate(['/admin/events']);

      if (!navigated && this.isCurrentRequest(requestId, eventId)) {
        this.feedback.warning(this.translation.t('admin.eventForm.savedNavigationError'));
      }
    } catch (error) {
      console.error('Failed to navigate after updating event:', error);

      if (this.isCurrentRequest(requestId, eventId)) {
        this.feedback.warning(this.translation.t('admin.eventForm.savedNavigationError'));
      }
    }
  }

  // ========================================
  // CONTENT VALIDATION FEEDBACK
  // ========================================

  private showContentValidationError(
    result: Extract<AdminEventContentResult, { valid: false }>,
  ): void {
    const field = result.field
      ? this.translation.t(this.contentLabels[result.field])
      : this.translation.t('admin.eventForm.details');

    switch (result.reason) {
      case 'titleRequired':
        this.feedback.warning(this.translation.t('validation.required', { field }));
        break;

      case 'maximumLengthExceeded':
        this.feedback.warning(
          this.translation.t('validation.maxLength', {
            field,
            length: this.localeFormat.formatNumber(result.maximumLength ?? 0),
          }),
        );
        break;

      case 'requiredTranslations':
        this.feedback.warning(this.translation.t('admin.eventForm.translationRequired', { field }));
        break;

      case 'clearOptionalTranslations':
        this.feedback.warning(
          this.translation.t('admin.eventForm.clearOptionalTranslations', { field }),
        );
        break;

      case 'invalidDetailsJson':
        this.feedback.warning(this.translation.t('admin.eventForm.invalidDetailsJson'));
        break;

      case 'incompleteDetailsTranslation':
        this.feedback.warning(this.translation.t('admin.eventForm.incompleteDetails'));
        break;

      default:
        this.feedback.warning(this.translation.t('admin.eventForm.invalidDetailsTranslation'));
    }
  }

  // ========================================
  // SUBMISSION ERRORS
  // ========================================

  private handleSubmissionError(error: unknown, stage: SubmissionStage): void {
    console.error(`Update event failed during ${stage}:`, error);

    const fallbacks: Record<SubmissionStage, TranslationKey> = {
      location: 'admin.eventForm.locationCheckError',

      area: 'admin.lookup.areaError',

      organizer: 'admin.lookup.organizerError',

      event: 'admin.eventForm.updateError',
    };

    let key = this.resolveErrorKey(error, fallbacks[stage]);

    if (stage === 'event') {
      const uncertain =
        !(error instanceof HttpErrorResponse) ||
        error.status === 0 ||
        error.status === 408 ||
        error.status >= 500 ||
        (error.status >= 200 && error.status < 300);

      if (uncertain) {
        // The server may have committed the update.
        // Require explicit reload before another write.
        this.reloadRequired.set(true);
      } else if (error.status === 409 || error.status === 404) {
        if (error.status === 409 && error.error?.title !== 'Localization.NotEditable') {
          key = 'admin.content.conflict';
        }

        this.reloadRequired.set(true);
      }
    }

    this.saveErrorKey.set(key);

    this.feedback.error(this.translation.t(key));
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
      case 'Event.NotFound':
      case 'Localization.NotFound':
      case 'Localization.NotEditable':
        return 'admin.events.notFound';

      case 'Localization.StaleVersion':
      case 'Localization.ConcurrentUpdate':
        return 'admin.content.conflict';

      case 'Localization.VenueTranslationRequired':
        return 'admin.location.venueRequired';

      case 'Localization.HallTranslationRequired':
        return 'admin.location.hallRequired';

      case 'Localization.BothLanguagesRequired':
        return 'admin.content.bothLanguagesRequired';

      case 'Localization.InvalidDetailsJson':
        return 'admin.eventForm.invalidDetailsJson';

      case 'Localization.IncompleteDetailsTranslation':
        return 'admin.eventForm.incompleteDetails';

      case 'Localization.UnknownField':
      case 'Localization.InvalidValue':
        return 'admin.content.invalidTranslation';

      case 'Event.CapacityTooLow':
        return 'admin.eventForm.capacityTooLow';

      case 'City.NotFound':
      case 'Event.CityNotFound':
      case 'Event.CategoryNotFound':
      case 'Event.AreaNotFound':
      case 'Event.OrganizerNotFound':
        return 'admin.eventForm.lookupMissing';

      default:
        return fallback;
    }
  }
}
