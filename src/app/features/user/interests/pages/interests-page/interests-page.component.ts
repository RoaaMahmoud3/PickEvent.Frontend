import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  OnDestroy,
  OnInit,
  signal,
  untracked,
} from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { Router } from '@angular/router';

import { Subscription } from 'rxjs';

import { CategoriesService } from '../../../categories/services/categories.service';

import { CategoryResponse } from '../../../categories/models/category.model';

import { InterestsService } from '../../services/interests.service';

import { AuthService } from '../../../../auth/services/auth.service';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

import { LanguageService } from '../../../../../core/services/language.service';

import { TranslationService } from '../../../../../core/services/translation.service';

import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import { ThemeService } from '../../../../../core/services/theme.service';

import type { TranslationKey } from '../../../../../core/localization/translations';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';

import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import { AuthNavbarComponent } from '../../../../../layouts/auth-layout/auth-navbar/auth-navbar.component';

import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';

@Component({
  selector: 'app-interests-page',
  standalone: true,
  imports: [SkeletonComponent, ErrorStateComponent, AuthNavbarComponent],
  templateUrl: './interests-page.component.html',
  styleUrl: './interests-page.component.css',
})
export class InterestsPageComponent implements OnInit, OnDestroy {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly categoriesService = inject(CategoriesService);

  private readonly interestsService = inject(InterestsService);

  private readonly router = inject(Router);

  private readonly feedback = inject(UiFeedbackService);

  private readonly destroyRef = inject(DestroyRef);

  private readonly authService = inject(AuthService);

  readonly languageService = inject(LanguageService);

  readonly translation = inject(TranslationService);

  readonly localeFormat = inject(LocaleFormatService);

  readonly themeService = inject(ThemeService);

  // ========================================
  // SESSION STATE
  // ========================================

  private readonly pageUserId = this.authService.getUserId();

  private readonly pageSessionVersion = this.authService.getSessionVersion();

  private initialized = false;

  private destroyed = false;

  // ========================================
  // SELECTION RULES
  // ========================================

  readonly minimumInterests = 3;

  readonly maximumInterests = 10;

  // ========================================
  // PAGE STATE
  // ========================================

  readonly categories = signal<CategoryResponse[]>([]);

  readonly selectedCategoryIds = signal<number[]>([]);

  readonly isLoading = signal(true);

  readonly isSaving = signal(false);

  readonly errorMessage = signal<TranslationKey | null>(null);

  readonly selectionWarning = signal<TranslationKey | null>(null);

  // ========================================
  // LANGUAGE STATE
  // ========================================

  private readonly loadedLanguageVersion = signal<number | null>(null);

  private requestedLanguageVersion: number | null = null;

  private refreshPending = false;

  readonly isLanguageCurrent = computed(
    () => this.loadedLanguageVersion() === this.languageService.languageVersion(),
  );

  // ========================================
  // REQUEST STATE
  // ========================================

  private requestId = 0;

  private categoriesRequest?: Subscription;

  // ========================================
  // IMAGE HELPERS
  // ========================================

  readonly getImageUrl = getImageUrl;

  readonly handleImageError = handleImageError;

  // ========================================
  // SELECTION STATE
  // ========================================

  readonly selectedCount = computed(() => this.selectedCategoryIds().length);

  readonly controlsDisabled = computed(
    () =>
      this.isLoading() ||
      this.isSaving() ||
      !this.isLanguageCurrent() ||
      this.errorMessage() !== null,
  );

  readonly canSave = computed(() => {
    const selected = this.selectedCategoryIds();

    if (
      this.controlsDisabled() ||
      selected.length < this.minimumInterests ||
      selected.length > this.maximumInterests
    ) {
      return false;
    }

    const availableIds = new Set(this.categories().map((category) => category.id));

    return selected.every((id) => availableIds.has(id));
  });

  // ========================================
  // LANGUAGE EFFECT
  // ========================================

  constructor() {
    effect(() => {
      const version = this.languageService.languageVersion();

      untracked(() => {
        if (
          !this.initialized ||
          !this.isSameSession() ||
          version === this.requestedLanguageVersion
        ) {
          return;
        }

        this.loadCategories();
      });
    });
  }

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    this.initialized = true;

    this.loadCategories();
  }

  ngOnDestroy(): void {
    this.destroyed = true;

    this.cancelCategoriesRequest();
  }

  // ========================================
  // SESSION VALIDATION
  // ========================================

  private isSameSession(): boolean {
    return (
      !this.destroyed &&
      this.pageUserId !== null &&
      this.authService.getUserId() === this.pageUserId &&
      this.authService.getSessionVersion() === this.pageSessionVersion
    );
  }

  // ========================================
  // REQUEST MANAGEMENT
  // ========================================

  private cancelCategoriesRequest(): void {
    this.requestId++;

    this.categoriesRequest?.unsubscribe();

    this.categoriesRequest = undefined;
  }

  // ========================================
  // LOAD CATEGORIES
  // ========================================

  loadCategories(): void {
    if (!this.isSameSession()) {
      return;
    }

    const languageVersion = this.languageService.languageVersion();

    this.requestedLanguageVersion = languageVersion;

    this.cancelCategoriesRequest();

    this.errorMessage.set(null);

    // Do not interrupt an active save operation.

    if (this.isSaving()) {
      this.refreshPending = true;

      return;
    }

    this.refreshPending = false;

    this.isLoading.set(true);

    const requestId = this.requestId;

    const isCurrent = (): boolean =>
      this.isSameSession() &&
      requestId === this.requestId &&
      languageVersion === this.languageService.languageVersion();

    this.categoriesRequest = this.categoriesService
      .getCategories()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (!isCurrent()) {
            return;
          }

          this.categories.set(response);

          // Preserve selected IDs that are
          // still available in the new response.

          this.validateSelection(response);

          this.loadedLanguageVersion.set(languageVersion);

          this.isLoading.set(false);

          this.errorMessage.set(null);
        },

        error: (error) => {
          if (!isCurrent()) {
            return;
          }

          console.error('Failed to load interest categories:', error);

          this.isLoading.set(false);

          this.errorMessage.set('interests.loadError');
        },
      });
  }

  // ========================================
  // VALIDATE SELECTION
  // ========================================

  private validateSelection(categories: CategoryResponse[]): void {
    const availableIds = new Set(categories.map((category) => category.id));

    const previousSelection = this.selectedCategoryIds();

    const validSelection = previousSelection.filter((id) => availableIds.has(id));

    if (validSelection.length === previousSelection.length) {
      return;
    }

    this.selectedCategoryIds.set(validSelection);

    this.selectionWarning.set('interests.selectionChanged');
  }

  // ========================================
  // CATEGORY DISPLAY
  // ========================================

  getCategoryName(category: CategoryResponse): string {
    const localizedName =
      this.languageService.language() === 'ar' ? category.nameAr : category.nameEn;

    return category.displayName?.trim() || localizedName?.trim() || category.name;
  }

  // ========================================
  // CATEGORY SELECTION
  // ========================================

  toggleCategory(categoryId: number): void {
    if (
      !this.isSameSession() ||
      this.controlsDisabled() ||
      !this.categories().some((category) => category.id === categoryId)
    ) {
      return;
    }

    const selected = this.selectedCategoryIds();

    if (selected.includes(categoryId)) {
      this.selectedCategoryIds.set(selected.filter((id) => id !== categoryId));

      this.selectionWarning.set(null);

      return;
    }

    if (selected.length >= this.maximumInterests) {
      return;
    }

    this.selectedCategoryIds.set([...selected, categoryId]);

    this.selectionWarning.set(null);
  }

  isSelected(categoryId: number): boolean {
    return this.selectedCategoryIds().includes(categoryId);
  }

  isCategoryDisabled(categoryId: number): boolean {
    return (
      this.controlsDisabled() ||
      (!this.isSelected(categoryId) && this.selectedCount() >= this.maximumInterests)
    );
  }

  // ========================================
  // SAVE INTERESTS
  // ========================================

  saveInterests(): void {
    if (!this.isSameSession() || !this.canSave()) {
      return;
    }

    // Capture original numeric IDs.
    // Never send translated category names.

    const selected = [...this.selectedCategoryIds()];

    this.isSaving.set(true);

    this.interestsService.updateInterests(selected).subscribe({
      next: () => {
        if (!this.isSameSession()) {
          return;
        }

        // Keep saving state active until
        // navigation completes.

        void this.navigateToRecommendations();
      },

      error: (error) => {
        if (!this.isSameSession()) {
          return;
        }

        console.error('Failed to save interests:', error);

        this.isSaving.set(false);

        this.feedback.error(
          this.translation.t('interests.saveError'),

          this.translation.t('interests.feedbackTitle'),
        );

        this.refreshAfterSaving();
      },
    });
  }

  // ========================================
  // NAVIGATE AFTER SUCCESSFUL SAVE
  // ========================================

  private async navigateToRecommendations(): Promise<void> {
    try {
      const navigated = await this.router.navigate(['/for-you']);

      if (!navigated && this.isSameSession()) {
        this.isSaving.set(false);

        this.refreshAfterSaving();
      }
    } catch (error) {
      if (!this.isSameSession()) {
        return;
      }

      console.error('Failed to navigate to recommendations:', error);

      this.isSaving.set(false);

      this.refreshAfterSaving();
    }
  }

  // ========================================
  // REFRESH AFTER SAVING
  // ========================================

  private refreshAfterSaving(): void {
    if (!this.isSameSession() || this.isSaving()) {
      return;
    }

    if (this.refreshPending || !this.isLanguageCurrent()) {
      this.loadCategories();
    }
  }
}
