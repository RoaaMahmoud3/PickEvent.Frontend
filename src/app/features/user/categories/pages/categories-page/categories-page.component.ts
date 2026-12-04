import { Component, effect, inject, signal, untracked } from '@angular/core';

import { CategoryResponse } from '../../models/category.model';
import { CategoriesService } from '../../services/categories.service';
import { CategoryItemComponent } from '../../components/category-item/category-item.component';

import { LanguageService } from '../../../../../core/services/language.service';
import { TranslationService } from '../../../../../core/services/translation.service';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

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

  protected readonly translation = inject(TranslationService);

  // ========================================
  // PAGE STATE
  // ========================================

  readonly categories = signal<CategoryResponse[]>([]);
  readonly isLoading = signal(true);
  readonly hasError = signal(false);

  private readonly reloadVersion = signal(0);

  // ========================================
  // LIFECYCLE
  // ========================================

  constructor() {
    effect((onCleanup) => {
      const languageVersion = this.languageService.languageVersion();

      const requestVersion = this.reloadVersion();

      const subscription = untracked(() => {
        this.isLoading.set(true);
        this.hasError.set(false);

        return this.categoriesService.getCategories().subscribe({
          next: (response) => {
            if (!this.isCurrentRequest(languageVersion, requestVersion)) {
              return;
            }

            this.categories.set(response);
            this.isLoading.set(false);
          },

          error: (error) => {
            if (!this.isCurrentRequest(languageVersion, requestVersion)) {
              return;
            }

            console.error('Failed to load categories', error);

            this.hasError.set(true);
            this.isLoading.set(false);
          },
        });
      });

      onCleanup(() => subscription.unsubscribe());
    });
  }

  // ========================================
  // RETRY
  // ========================================

  loadCategories(): void {
    if (this.isLoading()) {
      return;
    }

    this.reloadVersion.update((version) => version + 1);
  }

  // ========================================
  // REQUEST VALIDATION
  // ========================================

  private isCurrentRequest(languageVersion: number, requestVersion: number): boolean {
    return (
      this.languageService.languageVersion() === languageVersion &&
      this.reloadVersion() === requestVersion
    );
  }
}
