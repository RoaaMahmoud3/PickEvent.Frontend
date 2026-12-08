import { HttpErrorResponse } from '@angular/common/http';

import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { FormsModule } from '@angular/forms';

import { forkJoin } from 'rxjs';

import {
  LucideImage,
  LucidePencil,
  LucidePlus,
  LucideTags,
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

import {
  Category,
  CreateCategoryRequest,
  UpdateCategoryRequest,
} from '../../models/category.model';

import { AdminCategoriesService } from '../../services/admin-categories.service';

import { AdminTranslationsService } from '../../../localization/services/admin-translations.service';

import type {
  AdminTranslationSnapshot,
  ContentTranslations,
} from '../../../localization/models/admin-localization.model';

import {
  normalizeAdminText,
  createBilingualText,
  isValidRequiredBilingualText,
  isValidOptionalBilingualText,
  hasAdminSourceChanged,
  hasBilingualTextChanged,
  getSnapshotBilingualText,
  getSnapshotOriginalText,
} from '../../../localization/helpers/admin-localization.helper';

import { resolveLocalizedText } from '../../../../../shared/helpers/localized-text.helper';

import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';

// ========================================
// FORM MODELS
// ========================================

interface CategoryContentDraft {
  name: string;
  description: string;
}

interface CategoryDraft {
  original: CategoryContentDraft;
  ar: CategoryContentDraft;
  en: CategoryContentDraft;
  imageUrl: string;
}

function createEmptyDraft(): CategoryDraft {
  return {
    original: {
      name: '',
      description: '',
    },

    ar: {
      name: '',
      description: '',
    },

    en: {
      name: '',
      description: '',
    },

    imageUrl: '',
  };
}

@Component({
  selector: 'app-admin-categories',
  standalone: true,
  imports: [
    FormsModule,
    SkeletonComponent,
    ErrorStateComponent,
    LucideImage,
    LucidePencil,
    LucidePlus,
    LucideTags,
    LucideTrash2,
    LucideX,
  ],
  templateUrl: './admin-categories.component.html',
  styleUrl: './admin-categories.component.css',
})
export class AdminCategoriesComponent implements OnInit {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly categoriesService = inject(AdminCategoriesService);

  private readonly translationsService = inject(AdminTranslationsService);

  private readonly feedback = inject(UiFeedbackService);

  private readonly destroyRef = inject(DestroyRef);

  private readonly languageService = inject(LanguageService);

  readonly translation = inject(TranslationService);

  readonly localeFormat = inject(LocaleFormatService);

  // ========================================
  // PAGE STATE
  // ========================================

  readonly categories = signal<Category[]>([]);

  readonly isLoading = signal(false);

  private readonly errorKey = signal<TranslationKey | null>(null);

  readonly errorMessage = computed(() => {
    const key = this.errorKey();

    return key ? this.translation.t(key) : null;
  });

  // ========================================
  // FORM STATE
  // ========================================

  readonly isFormOpen = signal(false);

  readonly editingCategory = signal<Category | null>(null);

  readonly isSaving = signal(false);

  draft = createEmptyDraft();

  readonly contentSections = [
    {
      key: 'original',
      title: 'admin.content.original',
      direction: 'auto',
      namePlaceholder: 'admin.categories.namePlaceholder',
    },
    {
      key: 'ar',
      title: 'admin.content.arabic',
      direction: 'rtl',
      namePlaceholder: 'admin.categories.nameArPlaceholder',
    },
    {
      key: 'en',
      title: 'admin.content.english',
      direction: 'ltr',
      namePlaceholder: 'admin.categories.nameEnPlaceholder',
    },
  ] as const;

  // ========================================
  // TRANSLATION SNAPSHOT
  // ========================================

  private readonly snapshot = signal<AdminTranslationSnapshot | null>(null);

  readonly isSnapshotLoading = signal(false);

  private readonly snapshotErrorKey = signal<TranslationKey | null>(null);

  readonly snapshotErrorMessage = computed(() => {
    const key = this.snapshotErrorKey();

    return key ? this.translation.t(key) : null;
  });

  readonly reloadRequired = signal(false);

  private editRequestId = 0;

  readonly isSaveBlocked = computed(
    () =>
      this.isSaving() ||
      this.isSnapshotLoading() ||
      this.reloadRequired() ||
      this.snapshotErrorKey() !== null ||
      (this.editingCategory() !== null && this.snapshot() === null),
  );

  // ========================================
  // DELETE STATE
  // ========================================

  readonly categoryToDelete = signal<Category | null>(null);

  readonly isDeleting = signal(false);

  // ========================================
  // IMAGE HELPERS
  // ========================================

  readonly getImageUrl = getImageUrl;

  readonly handleImageError = handleImageError;

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    this.loadCategories();
  }

  // ========================================
  // LOCALIZED DISPLAY
  // ========================================

  displayName(category: Category): string {
    return resolveLocalizedText(
      this.languageService.language(),
      category.name,
      category.nameAr,
      category.nameEn,
    );
  }

  displayDescription(category: Category): string {
    return resolveLocalizedText(
      this.languageService.language(),
      category.description,
      category.descriptionAr,
      category.descriptionEn,
    );
  }

  // ========================================
  // LOAD CATEGORIES
  // ========================================

  loadCategories(): void {
    if (this.isLoading() || this.isSaving() || this.isDeleting() || this.isFormOpen()) {
      return;
    }

    this.isLoading.set(true);

    this.errorKey.set(null);

    this.categoriesService
      .getCategories()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (categories) => {
          this.categories.set(categories);

          this.isLoading.set(false);

          this.errorKey.set(null);
        },

        error: (error: HttpErrorResponse) => {
          console.error('Failed to load admin categories:', error);

          this.isLoading.set(false);

          this.errorKey.set(this.resolveErrorKey(error, 'categories.errorMessage'));
        },
      });
  }

  retryLoad(): void {
    this.loadCategories();
  }

  // ========================================
  // CREATE CATEGORY FORM
  // ========================================

  openCreateForm(): void {
    if (!this.canOpenForm()) {
      return;
    }

    this.resetForm();

    this.editingCategory.set(null);

    this.isFormOpen.set(true);
  }

  // ========================================
  // EDIT CATEGORY FORM
  // ========================================

  openEditForm(category: Category): void {
    if (!this.canOpenForm()) {
      return;
    }

    this.resetForm();

    this.editingCategory.set(category);

    this.isFormOpen.set(true);

    this.loadEditData(category.id);
  }

  private canOpenForm(): boolean {
    return (
      !this.isLoading() &&
      !this.errorKey() &&
      !this.isSaving() &&
      !this.isDeleting() &&
      !this.isFormOpen() &&
      !this.categoryToDelete()
    );
  }

  // ========================================
  // LOAD EDIT DATA
  // ========================================

  private loadEditData(categoryId: number): void {
    const requestId = ++this.editRequestId;

    this.snapshot.set(null);

    this.snapshotErrorKey.set(null);

    this.reloadRequired.set(false);

    this.isSnapshotLoading.set(true);

    forkJoin({
      category: this.categoriesService.getCategoryById(categoryId),

      snapshot: this.translationsService.getTranslations('categories', categoryId),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ category, snapshot }) => {
          if (!this.isCurrentEditRequest(requestId, categoryId)) {
            return;
          }

          this.isSnapshotLoading.set(false);

          // Ensure the original and translated content belong
          // to the same version before allowing an edit.
          if (!this.isMatchingSnapshot(category, snapshot)) {
            this.snapshotErrorKey.set('admin.content.snapshotMismatch');

            return;
          }

          this.editingCategory.set(category);

          this.snapshot.set(snapshot);

          this.populateDraft(category, snapshot);

          this.categories.update((categories) =>
            categories.map((item) => (item.id === category.id ? category : item)),
          );
        },

        error: (error: HttpErrorResponse) => {
          if (!this.isCurrentEditRequest(requestId, categoryId)) {
            return;
          }

          console.error('Failed to load category translations:', error);

          this.isSnapshotLoading.set(false);

          this.snapshotErrorKey.set(this.resolveErrorKey(error, 'admin.content.snapshotError'));
        },
      });
  }

  private isCurrentEditRequest(requestId: number, categoryId: number): boolean {
    return (
      requestId === this.editRequestId &&
      this.isFormOpen() &&
      this.editingCategory()?.id === categoryId
    );
  }

  private isMatchingSnapshot(category: Category, snapshot: AdminTranslationSnapshot): boolean {
    return (
      snapshot.resource === 'categories' &&
      snapshot.id === category.id &&
      typeof snapshot.version === 'string' &&
      snapshot.version.trim().length > 0 &&
      getSnapshotOriginalText(snapshot, 'name') === category.name &&
      getSnapshotOriginalText(snapshot, 'description') === category.description &&
      (snapshot.translations['nameAr'] ?? null) === (category.nameAr ?? null) &&
      (snapshot.translations['nameEn'] ?? null) === (category.nameEn ?? null) &&
      (snapshot.translations['descriptionAr'] ?? null) === (category.descriptionAr ?? null) &&
      (snapshot.translations['descriptionEn'] ?? null) === (category.descriptionEn ?? null)
    );
  }

  private populateDraft(category: Category, snapshot: AdminTranslationSnapshot): void {
    const nameTranslations = getSnapshotBilingualText(snapshot, 'name');

    const descriptionTranslations = getSnapshotBilingualText(snapshot, 'description');

    this.draft = {
      original: {
        name: getSnapshotOriginalText(snapshot, 'name') ?? '',

        description: getSnapshotOriginalText(snapshot, 'description') ?? '',
      },

      ar: {
        name: nameTranslations.ar ?? '',

        description: descriptionTranslations.ar ?? '',
      },

      en: {
        name: nameTranslations.en ?? '',

        description: descriptionTranslations.en ?? '',
      },

      imageUrl: category.imageUrl ?? '',
    };
  }

  // ========================================
  // EXPLICIT EDIT RELOAD
  // ========================================

  reloadEdit(): void {
    const category = this.editingCategory();

    if (!category || !this.isFormOpen() || this.isSaving() || this.isSnapshotLoading()) {
      return;
    }

    if (!this.reloadRequired() && !this.snapshotErrorKey()) {
      return;
    }

    // Reload only after an explicit user action.
    // Never replace the expected version and retry a failed write.
    this.loadEditData(category.id);
  }

  // ========================================
  // CLOSE CATEGORY FORM
  // ========================================

  closeForm(): void {
    if (this.isSaving()) {
      return;
    }

    // Invalidate any pending edit response.
    this.editRequestId++;

    this.isFormOpen.set(false);

    this.editingCategory.set(null);

    this.resetForm();
  }

  // ========================================
  // SAVE CATEGORY
  // ========================================

  saveCategory(): void {
    if (!this.isFormOpen() || this.isSaveBlocked() || this.isDeleting()) {
      return;
    }

    const editingCategory = this.editingCategory();

    const snapshot = this.snapshot();

    const name = normalizeAdminText(this.draft.original.name);

    const previousDescription = snapshot ? getSnapshotOriginalText(snapshot, 'description') : null;

    // Preserve the original stored value when untouched.
    const description =
      snapshot && this.draft.original.description === (previousDescription ?? '')
        ? previousDescription
        : normalizeAdminText(this.draft.original.description);

    const imageUrl =
      editingCategory && this.draft.imageUrl === (editingCategory.imageUrl ?? '')
        ? editingCategory.imageUrl
        : normalizeAdminText(this.draft.imageUrl);

    // ========================================
    // ORIGINAL FIELD VALIDATION
    // ========================================

    if (!name) {
      this.feedback.warning(
        this.translation.t('validation.required', {
          field: this.translation.t('admin.categories.name'),
        }),
      );

      return;
    }

    if (
      !this.validateLength(name, 100, 'admin.categories.name') ||
      !this.validateLength(description, 500, 'admin.categories.description') ||
      !this.validateLength(imageUrl, 500, 'admin.categories.imageUrl')
    ) {
      return;
    }

    // ========================================
    // BILINGUAL VALIDATION
    // ========================================

    const translations = this.buildTranslations(name, description, snapshot);

    if (translations === null) {
      return;
    }

    // ========================================
    // UPDATE
    // ========================================

    if (editingCategory) {
      if (!snapshot || snapshot.id !== editingCategory.id) {
        return;
      }

      const request: UpdateCategoryRequest = {
        name,

        description,

        imageUrl,

        expectedVersion: snapshot.version,

        ...(Object.keys(translations).length > 0 ? { translations } : {}),
      };

      this.updateCategory(editingCategory.id, request);

      return;
    }

    // ========================================
    // CREATE
    // ========================================

    const request: CreateCategoryRequest = {
      name,

      description,

      imageUrl,

      translations,
    };

    this.createCategory(request);
  }

  // ========================================
  // BUILD TRANSLATION PAYLOAD
  // ========================================

  private buildTranslations(
    name: string,
    description: string | null,
    snapshot: AdminTranslationSnapshot | null,
  ): ContentTranslations | null {
    const translations: ContentTranslations = {};

    const namePair = createBilingualText(this.draft.ar.name, this.draft.en.name);

    const descriptionPair = createBilingualText(
      this.draft.ar.description,
      this.draft.en.description,
    );

    const nameChanged =
      !snapshot ||
      hasAdminSourceChanged(getSnapshotOriginalText(snapshot, 'name'), name) ||
      hasBilingualTextChanged(getSnapshotBilingualText(snapshot, 'name'), namePair);

    const descriptionChanged =
      !snapshot ||
      hasAdminSourceChanged(getSnapshotOriginalText(snapshot, 'description'), description) ||
      hasBilingualTextChanged(getSnapshotBilingualText(snapshot, 'description'), descriptionPair);

    // Required name translations.
    if (nameChanged) {
      if (!isValidRequiredBilingualText(namePair, 100)) {
        this.feedback.warning(
          this.translation.t('admin.content.nameRequired', {
            length: this.localeFormat.formatNumber(100),
          }),
        );

        return null;
      }

      translations.name = namePair;
    }

    // Optional description translations.
    if (descriptionChanged) {
      if (!isValidOptionalBilingualText(description, descriptionPair, 500)) {
        if (normalizeAdminText(description) === null) {
          this.feedback.warning(this.translation.t('admin.content.clearDescription'));
        } else {
          this.feedback.warning(
            this.translation.t('admin.content.descriptionRequired', {
              length: this.localeFormat.formatNumber(500),
            }),
          );
        }

        return null;
      }

      translations.description = descriptionPair;
    }

    // Unchanged legacy translations are deliberately omitted.
    return translations;
  }

  // ========================================
  // LENGTH VALIDATION
  // ========================================

  private validateLength(
    value: string | null,
    maximumLength: number,
    field: TranslationKey,
  ): boolean {
    if ((value?.length ?? 0) <= maximumLength) {
      return true;
    }

    this.feedback.warning(
      this.translation.t('validation.maxLength', {
        field: this.translation.t(field),

        length: this.localeFormat.formatNumber(maximumLength),
      }),
    );

    return false;
  }

  // ========================================
  // CREATE CATEGORY
  // ========================================

  private createCategory(request: CreateCategoryRequest): void {
    this.isSaving.set(true);

    this.categoriesService
      .createCategory(request)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (createdCategory) => {
          this.categories.update((categories) => [...categories, createdCategory]);

          this.feedback.success(this.translation.t('admin.categories.created'));

          this.isSaving.set(false);

          this.closeForm();
        },

        error: (error: HttpErrorResponse) => {
          console.error('Failed to create category:', error);

          this.isSaving.set(false);

          this.feedback.error(
            this.translation.t(this.resolveErrorKey(error, 'admin.categories.createError')),
          );
        },
      });
  }

  // ========================================
  // UPDATE CATEGORY
  // ========================================

  private updateCategory(categoryId: number, request: UpdateCategoryRequest): void {
    this.isSaving.set(true);

    this.categoriesService
      .updateCategory(categoryId, request)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updatedCategory) => {
          this.categories.update((categories) =>
            categories.map((category) =>
              category.id === updatedCategory.id ? updatedCategory : category,
            ),
          );

          this.feedback.success(this.translation.t('admin.categories.updated'));

          this.isSaving.set(false);

          this.closeForm();
        },

        error: (error: HttpErrorResponse) => {
          console.error('Failed to update category:', error);

          this.isSaving.set(false);

          const errorKey = this.resolveErrorKey(error, 'admin.categories.updateError');

          if (errorKey === 'admin.content.conflict' || errorKey === 'admin.categories.notFound') {
            // Retain the unsaved draft.
            // Block further writes until an explicit reload.
            this.reloadRequired.set(true);
          }

          this.feedback.error(this.translation.t(errorKey));
        },
      });
  }

  // ========================================
  // DELETE CONFIRMATION
  // ========================================

  askToDelete(category: Category): void {
    if (
      this.isDeleting() ||
      this.isSaving() ||
      this.isLoading() ||
      this.isFormOpen() ||
      this.categoryToDelete()
    ) {
      return;
    }

    this.categoryToDelete.set(category);
  }

  cancelDelete(): void {
    if (this.isDeleting()) {
      return;
    }

    this.categoryToDelete.set(null);
  }

  // ========================================
  // DELETE CATEGORY
  // ========================================

  confirmDelete(): void {
    const category = this.categoryToDelete();

    if (!category || this.isDeleting() || this.isSaving() || this.isFormOpen()) {
      return;
    }

    this.isDeleting.set(true);

    this.categoriesService
      .deleteCategory(category.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.categories.update((categories) =>
            categories.filter((item) => item.id !== category.id),
          );

          this.feedback.remove(this.translation.t('admin.categories.deleted'));

          this.categoryToDelete.set(null);

          this.isDeleting.set(false);
        },

        error: (error: HttpErrorResponse) => {
          console.error('Failed to delete category:', error);

          this.isDeleting.set(false);

          this.feedback.error(
            this.translation.t(this.resolveErrorKey(error, 'admin.categories.deleteError')),
          );
        },
      });
  }

  // ========================================
  // RESET FORM
  // ========================================

  private resetForm(): void {
    this.draft = createEmptyDraft();

    this.snapshot.set(null);

    this.snapshotErrorKey.set(null);

    this.reloadRequired.set(false);

    this.isSnapshotLoading.set(false);
  }

  // ========================================
  // ERROR LOCALIZATION
  // ========================================

  private resolveErrorKey(error: HttpErrorResponse, fallback: TranslationKey): TranslationKey {
    if (error.status === 401) {
      return 'admin.common.sessionExpired';
    }

    if (error.status === 403) {
      return 'admin.common.forbidden';
    }

    const code = error.error?.title;

    switch (code) {
      case 'Category.NameAlreadyExists':
      case 'Localization.Duplicate':
        return 'admin.categories.duplicate';

      case 'Category.NotFound':
      case 'Localization.NotFound':
        return 'admin.categories.notFound';

      case 'Localization.StaleVersion':
      case 'Localization.ConcurrentUpdate':
        return 'admin.content.conflict';

      case 'Localization.BothLanguagesRequired':
        return 'admin.content.bothLanguagesRequired';

      case 'Localization.InvalidValue':
      case 'Localization.UnknownField':
      case 'Localization.InvalidResource':
      case 'Localization.InvalidPatch':
        return 'admin.content.invalidTranslation';

      default:
        return error.status === 404 ? 'admin.categories.notFound' : fallback;
    }
  }
}
