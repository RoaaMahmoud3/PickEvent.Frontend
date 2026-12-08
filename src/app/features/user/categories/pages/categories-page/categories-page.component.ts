import { Component, DestroyRef, effect, inject, signal, untracked } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  AuthService,
  SessionChangedError,
  type AuthSessionContext,
} from '../../../../auth/services/auth.service';

import { CategoryResponse } from '../../models/category.model';

import { CategoriesService } from '../../services/categories.service';

import { CategoryItemComponent } from '../../components/category-item/category-item.component';

import { LanguageService, type Language } from '../../../../../core/services/language.service';

import { TranslationService } from '../../../../../core/services/translation.service';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';

import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

// ========================================
// CACHE MODELS
// ========================================

interface CategoriesCacheEntry {
  categories: CategoryResponse[];

  savedAt: number;
}

interface CategoriesCacheState {
  session: AuthSessionContext;

  entries: Map<Language, CategoriesCacheEntry>;
}

// ========================================
// SESSION-AWARE CACHE
// ========================================

let cachedCategoriesState: CategoriesCacheState | null = null;

const CATEGORIES_CACHE_DURATION = 15 * 60 * 1000;

@Component({
  selector: 'app-categories-page',
  standalone: true,

  imports: [CategoryItemComponent, SkeletonComponent, ErrorStateComponent],

  templateUrl: './categories-page.component.html',

  styleUrl: './categories-page.component.css',
})
export class CategoriesPageComponent {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly categoriesService = inject(CategoriesService);

  private readonly languageService = inject(LanguageService);

  private readonly authService = inject(AuthService);

  private readonly destroyRef = inject(DestroyRef);

  protected readonly translation = inject(TranslationService);

  // ========================================
  // SESSION STATE
  // ========================================

  private readonly pageSession = this.authService.getSessionContext();

  // ========================================
  // PAGE STATE
  // ========================================

  readonly categories = signal<CategoryResponse[]>([]);

  readonly isLoading = signal(true);

  readonly hasError = signal(false);

  private readonly reloadVersion = signal(0);

  // ========================================
  // INITIALIZATION
  // ========================================

  constructor() {
    // Restore valid content immediately
    // before the first page render.

    this.restoreCachedCategories(this.languageService.language());

    // ========================================
    // SESSION CHANGE
    // ========================================

    this.authService.sessionChanges$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      if (this.isSameSession()) {
        return;
      }

      cachedCategoriesState = null;

      this.categories.set([]);

      this.isLoading.set(false);

      this.hasError.set(false);
    });

    // ========================================
    // LANGUAGE AND RELOAD EFFECT
    // ========================================

    effect((onCleanup) => {
      const language = this.languageService.language();

      const languageVersion = this.languageService.languageVersion();

      const requestVersion = this.reloadVersion();

      const subscription = untracked(() => {
        if (!this.isSameSession()) {
          this.categories.set([]);

          this.isLoading.set(false);

          this.hasError.set(false);

          return;
        }

        // Reuse valid same-language content
        // without showing a loading skeleton.

        if (this.restoreCachedCategories(language)) {
          return;
        }

        // Do not display cached content
        // belonging to another language.

        this.categories.set([]);

        this.isLoading.set(true);

        this.hasError.set(false);

        // ========================================
        // LOAD CATEGORIES
        // ========================================

        return this.categoriesService.getCategories().subscribe({
          next: (response) => {
            if (!this.isCurrentRequest(language, languageVersion, requestVersion)) {
              return;
            }

            this.categories.set(response);

            this.saveCategoriesToCache(language, response);

            this.isLoading.set(false);

            this.hasError.set(false);
          },

          error: (error: unknown) => {
            if (
              error instanceof SessionChangedError ||
              !this.isCurrentRequest(language, languageVersion, requestVersion)
            ) {
              return;
            }

            console.error('Failed to load categories:', error);

            this.categories.set([]);

            this.hasError.set(true);

            this.isLoading.set(false);
          },
        });
      });

      // Cancel old language requests when
      // the effect runs again or is destroyed.

      onCleanup(() => {
        subscription?.unsubscribe();
      });
    });
  }

  // ========================================
  // SESSION VALIDATION
  // ========================================

  private isSameSession(): boolean {
    return (
      this.pageSession.userId !== null &&
      this.pageSession.sessionId !== null &&
      this.authService.isCurrentSession(this.pageSession)
    );
  }

  // ========================================
  // GET CURRENT SESSION CACHE
  // ========================================

  private getSessionCache(): CategoriesCacheState | null {
    if (!this.isSameSession()) {
      return null;
    }

    const cached = cachedCategoriesState;

    if (cached && !this.authService.isCurrentSession(cached.session)) {
      cachedCategoriesState = null;
    }

    return cachedCategoriesState;
  }

  // ========================================
  // RESTORE CACHED CATEGORIES
  // ========================================

  private restoreCachedCategories(language: Language): boolean {
    const cache = this.getSessionCache();

    const entry = cache?.entries.get(language);

    if (!entry) {
      return false;
    }

    const expired = Date.now() - entry.savedAt > CATEGORIES_CACHE_DURATION;

    if (expired) {
      cache?.entries.delete(language);

      return false;
    }

    // Preserve valid empty responses as well.

    this.categories.set([...entry.categories]);

    this.isLoading.set(false);

    this.hasError.set(false);

    return true;
  }

  // ========================================
  // SAVE CATEGORIES TO CACHE
  // ========================================

  private saveCategoriesToCache(language: Language, categories: CategoryResponse[]): void {
    if (!this.isSameSession()) {
      return;
    }

    let cache = this.getSessionCache();

    if (!cache) {
      cache = {
        session: this.pageSession,

        entries: new Map<Language, CategoriesCacheEntry>(),
      };

      cachedCategoriesState = cache;
    }

    cache.entries.set(language, {
      categories: [...categories],

      savedAt: Date.now(),
    });
  }

  // ========================================
  // RETRY
  // ========================================

  loadCategories(): void {
    if (this.isLoading() || !this.isSameSession()) {
      return;
    }

    const language = this.languageService.language();

    // Force a fresh request when retrying.

    this.getSessionCache()?.entries.delete(language);

    this.reloadVersion.update((version) => version + 1);
  }

  // ========================================
  // REQUEST VALIDATION
  // ========================================

  private isCurrentRequest(
    language: Language,
    languageVersion: number,
    requestVersion: number,
  ): boolean {
    return (
      this.isSameSession() &&
      this.languageService.language() === language &&
      this.languageService.languageVersion() === languageVersion &&
      this.reloadVersion() === requestVersion
    );
  }
}
