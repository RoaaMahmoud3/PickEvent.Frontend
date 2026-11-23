import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { CategoryResponse } from '../../models/category.model';
import { CategoriesService } from '../../services/categories.service';
import { CategoryItemComponent } from '../../components/category-item/category-item.component';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

@Component({
  selector: 'app-categories-page',
  standalone: true,
  imports: [CategoryItemComponent, SkeletonComponent, ErrorStateComponent],
  templateUrl: './categories-page.component.html',
  styleUrl: './categories-page.component.css',
})
export class CategoriesPageComponent implements OnInit {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly categoriesService = inject(CategoriesService);
  private readonly destroyRef = inject(DestroyRef);

  // ========================================
  // PAGE STATE
  // ========================================

  readonly categories = signal<CategoryResponse[]>([]);
  readonly isLoading = signal(true);
  readonly errorMessage = signal<string | null>(null);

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
    if (this.isLoading() && this.errorMessage() === null && this.categories().length > 0) {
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
          console.error('Failed to load categories', error);

          this.isLoading.set(false);
          this.errorMessage.set('Could not load categories. Please try again.');
        },
      });
  }
}
