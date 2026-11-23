import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';

import { CategoriesService } from '../../../categories/services/categories.service';
import { CategoryResponse } from '../../../categories/models/category.model';
import { InterestsService } from '../../services/interests.service';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';
import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';

@Component({
  selector: 'app-interests-page',
  standalone: true,
  imports: [SkeletonComponent, ErrorStateComponent],
  templateUrl: './interests-page.component.html',
  styleUrl: './interests-page.component.css',
})
export class InterestsPageComponent implements OnInit {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly categoriesService = inject(CategoriesService);
  private readonly interestsService = inject(InterestsService);
  private readonly router = inject(Router);
  private readonly feedback = inject(UiFeedbackService);
  private readonly destroyRef = inject(DestroyRef);

  // ========================================
  // PAGE STATE
  // ========================================

  readonly categories = signal<CategoryResponse[]>([]);
  readonly selectedCategoryIds = signal<number[]>([]);

  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly isSaving = signal(false);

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
  // LOAD CATEGORIES
  // ========================================

  loadCategories(): void {
    if (this.isLoading()) {
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.categoriesService
      .getCategories()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.categories.set(response);
          this.isLoading.set(false);
        },

        error: (error) => {
          console.error('Failed to load interest categories', error);

          this.isLoading.set(false);
          this.errorMessage.set('Could not load interests. Please try again.');
        },
      });
  }

  // ========================================
  // CATEGORY SELECTION
  // ========================================

  toggleCategory(categoryId: number): void {
    if (
      this.isLoading() ||
      this.errorMessage() ||
      this.isSaving() ||
      !this.categories().some((category) => category.id === categoryId)
    ) {
      return;
    }

    const selected = this.selectedCategoryIds();

    if (selected.includes(categoryId)) {
      this.selectedCategoryIds.set(selected.filter((id) => id !== categoryId));
      return;
    }

    if (selected.length >= 10) {
      return;
    }

    this.selectedCategoryIds.set([...selected, categoryId]);
  }

  isSelected(categoryId: number): boolean {
    return this.selectedCategoryIds().includes(categoryId);
  }

  // ========================================
  // SAVE INTERESTS
  // ========================================

  saveInterests(): void {
    const selected = this.selectedCategoryIds();

    if (
      this.isLoading() ||
      this.errorMessage() ||
      selected.length < 3 ||
      selected.length > 10 ||
      this.isSaving()
    ) {
      return;
    }

    this.isSaving.set(true);

    this.interestsService
      .updateInterests(selected)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          void this.router.navigate(['/for-you']);
        },

        error: (error) => {
          console.error('Failed to save interests', error);

          this.isSaving.set(false);

          this.feedback.error('Could not save your interests. Please try again.', 'Interests');
        },
      });
  }
}
