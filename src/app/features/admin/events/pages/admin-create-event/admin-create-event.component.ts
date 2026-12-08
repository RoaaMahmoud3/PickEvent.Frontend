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

import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';

import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { Router } from '@angular/router';

import { EMPTY, concatMap, finalize, forkJoin, of, tap } from 'rxjs';

import { LucideArrowLeft, LucideCheck, LucideImage } from '@lucide/angular';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';
import { TranslationService } from '../../../../../core/services/translation.service';
import { LanguageService } from '../../../../../core/services/language.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import type { TranslationKey } from '../../../../../core/localization/translations';

import { CategoryResponse } from '../../../../user/categories/models/category.model';
import { CategoriesService } from '../../../../user/categories/services/categories.service';

import { AdminAreaResponse } from '../../../areas/models/admin-area.model';
import { AdminAreasService } from '../../../areas/services/admin-areas.service';

import { AdminOrganizerResponse } from '../../../organizers/models/admin-organizer.model';
import { AdminOrganizersService } from '../../../organizers/services/admin-organizers.service';

import { ADMIN_EVENT_CURRENCY, AdminCreateEventRequest } from '../../models/admin-event.model';

import { AdminEventsService } from '../../services/admin-events.service';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';
import { AdminHelpComponent } from '../../../../../shared/components/admin-help/admin-help.component';

import type { AdminHelpSection } from '../../../../../shared/models/admin-help.model';

import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';

import { AdminLocationTranslationComponent } from '../../../localization/components/admin-location-translation/admin-location-translation.component';

import { AdminLocationTranslationsService } from '../../../localization/services/admin-location-translations.service';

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

import type { DetailsTranslationField } from '../../../localization/models/admin-localization.model';

import {
  ADMIN_EVENT_MOOD_OPTIONS,
  AdminEventMood,
  hasAdminEventMood,
  isValidAdminEventMoodMask,
  toggleAdminEventMood,
} from '../../../localization/helpers/admin-event-moods.helper';

import {
  buildAdminEventContent,
  synchronizeAdminEventDetailsFields,
} from '../../helpers/admin-event-localization.helper';

import type {
  AdminEventContentField,
  AdminEventContentResult,
  AdminEventTranslationDraft,
} from '../../helpers/admin-event-localization.helper';

// ========================================
// LOCAL MODELS
// ========================================

type SubmissionStage = 'location' | 'area' | 'organizer' | 'event';

type SubmissionState = 'idle' | 'saved' | 'uncertain';

@Component({
  selector: 'app-admin-create-event',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    SkeletonComponent,
    ErrorStateComponent,
    LucideArrowLeft,
    LucideCheck,
    LucideImage,
    AdminHelpComponent,
    AdminLocationTranslationComponent,
  ],
  templateUrl: './admin-create-event.component.html',
  styleUrl: './admin-create-event.component.css',
})
export class AdminCreateEventComponent implements OnInit {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  private readonly adminEventsService = inject(AdminEventsService);
  private readonly adminAreasService = inject(AdminAreasService);
  private readonly adminOrganizersService = inject(AdminOrganizersService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly locationsService = inject(AdminLocationTranslationsService);
  private readonly feedback = inject(UiFeedbackService);
  private readonly languageService = inject(LanguageService);

  readonly translation = inject(TranslationService);
  readonly localeFormat = inject(LocaleFormatService);

  // ========================================
  // PAGE STATE
  // ========================================

  readonly isLoading = signal(false);
  readonly isReady = signal(false);
  readonly isSaving = signal(false);

  private readonly errorKey = signal<TranslationKey | null>(null);

  readonly errorMessage = computed(() => {
    const key = this.errorKey();

    return key ? this.translation.t(key) : null;
  });

  readonly canRetry = signal(false);

  // ========================================
  // AREA LOADING
  // ========================================

  readonly isLoadingAreas = signal(false);

  private readonly areaErrorKey = signal<TranslationKey | null>(null);

  readonly areaErrorMessage = computed(() => {
    const key = this.areaErrorKey();

    return key ? this.translation.t(key) : null;
  });

  private areaRequestId = 0;

  // ========================================
  // SUBMISSION STATE
  // ========================================

  readonly submissionState = signal<SubmissionState>('idle');

  private submissionStage: SubmissionStage = 'location';

  readonly submissionBlocked = computed(() => this.submissionState() !== 'idle');

  private readonly locationEditors = viewChildren(AdminLocationTranslationComponent);

  readonly isLocationSaving = computed(() =>
    this.locationEditors().some((editor) => editor.isSaving()),
  );

  readonly isSubmitDisabled = computed(
    () =>
      !this.isReady() ||
      this.isLoading() ||
      this.isLoadingAreas() ||
      this.isSaving() ||
      this.isLocationSaving() ||
      this.submissionBlocked(),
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

  // ========================================
  // AREA / ORGANIZER STATE
  // ========================================

  private previousAreaId: number | null = null;
  private previousOrganizerId: number | null = null;

  readonly addingNewArea = signal(false);
  readonly addingNewOrganizer = signal(false);

  // ========================================
  // EVENT FORM
  // ========================================

  readonly form = this.formBuilder.group({
    // Original content
    title: ['', [Validators.required, Validators.maxLength(200)]],
    description: ['', Validators.maxLength(2000)],
    address: ['', Validators.maxLength(500)],

    // Arabic and English content
    titleAr: ['', Validators.maxLength(200)],
    titleEn: ['', Validators.maxLength(200)],

    descriptionAr: ['', Validators.maxLength(2000)],
    descriptionEn: ['', Validators.maxLength(2000)],

    addressAr: ['', Validators.maxLength(500)],
    addressEn: ['', Validators.maxLength(500)],

    // Category
    categoryId: [null as number | null, Validators.required],

    // Organizer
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

  private readonly formValue = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  // ========================================
  // CURRENCY
  // ========================================

  readonly currency = ADMIN_EVENT_CURRENCY;

  readonly currencyLabel = computed(() => (this.languageService.isArabic() ? 'ج.م' : 'EGP'));

  // ========================================
  // CONTENT LABELS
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

      cityId: value.cityId ?? null,

      parentVenue: null,

      eventId: null,
    };
  });

  readonly hallContext = computed<AdminLocationContext>(() => {
    const value = this.formValue();

    return {
      originalText: normalizeAdminText(value.hall),

      cityId: value.cityId ?? null,

      parentVenue: normalizeAdminText(value.venue),

      eventId: null,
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
    if (this.isSaving() || this.submissionBlocked()) {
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
    if (this.isSaving() || this.submissionBlocked()) {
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
            description: t('admin.eventForm.guide.afterSave'),
          },
        ],
      },
    ];
  });

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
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
      .subscribe((json) => this.synchronizeDetails(json));

    this.loadInitialData();
  }

  // ========================================
  // INITIAL DATA
  // ========================================

  private loadInitialData(): void {
    if (this.isLoading() || this.isSaving()) {
      return;
    }

    this.isLoading.set(true);
    this.isReady.set(false);
    this.errorKey.set(null);
    this.canRetry.set(false);

    forkJoin({
      categories: this.categoriesService.getCategories(),

      organizers: this.adminOrganizersService.getOrganizers(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ categories, organizers }) => {
          this.categoryData.set(categories);
          this.organizerData.set(organizers);

          this.isLoading.set(false);
          this.isReady.set(true);
        },

        error: (error: HttpErrorResponse) => {
          console.error('Failed to load create event data:', error);

          this.isLoading.set(false);
          this.isReady.set(false);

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

  retryLoad(): void {
    if (!this.canRetry() || this.isLoading() || this.isSaving()) {
      return;
    }

    this.loadInitialData();
  }

  // ========================================
  // LOAD AREAS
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

    if (!cityId || this.isLoadingAreas() || this.isSaving() || this.submissionBlocked()) {
      return;
    }

    this.loadAreas(cityId);
  }

  // ========================================
  // AREA FORM ACTIONS
  // ========================================

  startAddingArea(): void {
    if (
      !this.form.controls.cityId.value ||
      this.isLoadingAreas() ||
      this.areaErrorKey() ||
      this.isSaving() ||
      this.submissionBlocked()
    ) {
      return;
    }

    this.previousAreaId = this.form.controls.areaId.value;

    this.form.controls.areaId.setValue(null);

    this.clearAreaDraft();

    this.addingNewArea.set(true);
  }

  cancelAddingArea(): void {
    if (this.isSaving()) {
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
    if (this.isSaving() || this.submissionBlocked()) {
      return;
    }

    this.previousOrganizerId = this.form.controls.organizerId.value;

    this.form.controls.organizerId.setValue(null);

    this.clearOrganizerDraft();

    this.addingNewOrganizer.set(true);
  }

  cancelAddingOrganizer(): void {
    if (this.isSaving()) {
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
    if (this.isLocationSaving()) {
      this.feedback.warning(this.translation.t('admin.eventForm.locationBusy'));

      return;
    }

    if (this.isSubmitDisabled()) {
      return;
    }

    this.form.markAllAsTouched();

    if (this.form.invalid) {
      this.feedback.warning(this.translation.t('admin.eventForm.invalidFields'));

      return;
    }

    const value = this.form.getRawValue();

    // ========================================
    // LOOKUP VALIDATION
    // ========================================

    const categoryId = value.categoryId;

    const cityId = value.cityId;

    if (
      !categoryId ||
      !this.categoryData().some((item) => item.id === categoryId) ||
      !cityId ||
      !this.cities.some((item) => item.id === cityId)
    ) {
      this.feedback.warning(this.translation.t('admin.eventForm.invalidLookup'));

      return;
    }

    if (value.areaId !== null && !this.areaData().some((item) => item.id === value.areaId)) {
      this.feedback.warning(this.translation.t('admin.eventForm.invalidLookup'));

      return;
    }

    if (
      value.organizerId !== null &&
      !this.organizerData().some((item) => item.id === value.organizerId)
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

    // ========================================
    // MOOD VALIDATION
    // ========================================

    const moods = this.selectedMoods();

    if (!isValidAdminEventMoodMask(moods)) {
      this.feedback.warning(this.translation.t('admin.events.moodsRequired'));

      return;
    }

    // ========================================
    // BILINGUAL CONTENT VALIDATION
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

    const content = buildAdminEventContent(value, draft, this.detailsFields());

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
    // CAPTURE THE SUBMISSION PAYLOAD
    // ========================================

    const payload: AdminCreateEventRequest = {
      ...content.original,

      categoryId,

      cityId,

      organizerId: value.organizerId,

      areaId: value.areaId,

      price,

      currency: ADMIN_EVENT_CURRENCY,

      capacity,

      isBigEvent: value.isBigEvent ?? false,

      minimumAge,

      imageUrl: normalizeAdminText(value.imageUrl),

      moods,

      translations: content.translations,
    };

    const venueContext: AdminLocationContext = {
      originalText: content.original.venue,
      cityId,
      parentVenue: null,
      eventId: null,
    };

    const hallContext: AdminLocationContext = {
      originalText: content.original.hall,
      cityId,
      parentVenue: content.original.venue,
      eventId: null,
    };

    this.isSaving.set(true);

    this.submissionStage = 'location';

    // ========================================
    // VERIFY LOCATIONS BEFORE ANY LOOKUP WRITE
    // ========================================

    forkJoin({
      venue: this.locationsService.findMatchingTranslations(venueContext),

      hall: this.locationsService.findMatchingTranslations(hallContext),
    })
      .pipe(
        concatMap(({ venue, hall }) => {
          const venueCoverage = getAdminLocationCoverage(venue, venueContext);

          const hallCoverage = getAdminLocationCoverage(hall, hallContext);

          if (!venueCoverage.complete) {
            this.feedback.warning(this.translation.t('admin.location.venueRequired'));

            return EMPTY;
          }

          if (!hallCoverage.complete) {
            this.feedback.warning(this.translation.t('admin.location.hallRequired'));

            return EMPTY;
          }

          // ========================================
          // CREATE AREA IF NEEDED
          // ========================================

          if (!areaRequest) {
            return of(null);
          }

          this.submissionStage = 'area';

          return this.adminAreasService.createArea(areaRequest).pipe(
            tap((area) => {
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
          if (!organizerRequest) {
            return of(null);
          }

          this.submissionStage = 'organizer';

          return this.adminOrganizersService.createOrganizer(organizerRequest).pipe(
            tap((organizer) => {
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
        // CREATE EVENT WITH ALL TRANSLATIONS
        // ========================================

        concatMap(() => {
          this.submissionStage = 'event';

          return this.adminEventsService.createEvent(payload);
        }),

        takeUntilDestroyed(this.destroyRef),

        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: () => {
          // Block further submissions even when navigation fails.
          this.submissionState.set('saved');

          this.feedback.success(this.translation.t('admin.eventForm.created'));

          void this.navigateAfterSave();
        },

        error: (error: unknown) => {
          this.handleSubmissionError(error);
        },
      });
  }

  // ========================================
  // POST-SAVE NAVIGATION
  // ========================================

  private async navigateAfterSave(): Promise<void> {
    try {
      const navigated = await this.router.navigate(['/admin/events']);

      if (!navigated) {
        this.feedback.warning(this.translation.t('admin.eventForm.savedNavigationError'));
      }
    } catch (error) {
      console.error('Failed to navigate after creating event:', error);

      this.feedback.warning(this.translation.t('admin.eventForm.savedNavigationError'));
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
        this.feedback.warning(
          this.translation.t('validation.required', {
            field,
          }),
        );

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
  // SUBMISSION ERROR HANDLING
  // ========================================

  private handleSubmissionError(error: unknown): void {
    console.error(`Create event failed during ${this.submissionStage}:`, error);

    // Network or server failure after a create request
    // may mean that the event was already committed.

    if (
      this.submissionStage === 'event' &&
      (!(error instanceof HttpErrorResponse) ||
        error.status === 0 ||
        error.status === 408 ||
        error.status >= 500 ||
        (error.status >= 200 && error.status < 300))
    ) {
      this.submissionState.set('uncertain');

      this.feedback.warning(this.translation.t('admin.eventForm.createUncertain'));

      return;
    }

    const fallbacks: Record<SubmissionStage, TranslationKey> = {
      location: 'admin.eventForm.locationCheckError',

      area: 'admin.lookup.areaError',

      organizer: 'admin.lookup.organizerError',

      event: 'admin.eventForm.createError',
    };

    const key = this.resolveErrorKey(error, fallbacks[this.submissionStage]);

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

      case 'Localization.ConcurrentUpdate':
      case 'Localization.StaleVersion':
        return 'admin.content.conflict';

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
