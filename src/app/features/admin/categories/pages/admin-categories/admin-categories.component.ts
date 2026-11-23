import { HttpErrorResponse } from '@angular/common/http';

import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';

import {
  LucideImage,
  LucidePencil,
  LucidePlus,
  LucideTags,
  LucideTrash2,
  LucideX,
} from '@lucide/angular';

import { UiFeedbackService } from '../../../../../core/services/ui-feedback.service';

import { SkeletonComponent } from '../../../../../shared/components/skeleton/skeleton.component';
import { ErrorStateComponent } from '../../../../../shared/components/error-state/error-state.component';

import {
  Category,
  CreateCategoryRequest,
  UpdateCategoryRequest,
} from '../../models/category.model';

import { AdminCategoriesService } from '../../services/admin-categories.service';

import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';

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
  private readonly feedback = inject(UiFeedbackService);
  private readonly destroyRef = inject(DestroyRef);

  // ========================================
  // PAGE STATE
  // ========================================

  readonly categories = signal<Category[]>([]);
  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  // ========================================
  // FORM STATE
  // ========================================

  readonly isFormOpen = signal(false);
  readonly editingCategory = signal<Category | null>(null);
  readonly isSaving = signal(false);

  name = '';
  description = '';
  imageUrl = '';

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
        next: (categories) => {
          this.categories.set(categories);
          this.isLoading.set(false);
          this.errorMessage.set(null);
        },

        error: (error: HttpErrorResponse) => {
          console.error('Failed to load admin categories:', error);

          this.isLoading.set(false);

          this.errorMessage.set(
            this.getErrorMessage(error, 'Could not load categories. Please try again.'),
          );
        },
      });
  }

  // ========================================
  // RETRY CATEGORIES
  // ========================================

  retryLoad(): void {
    if (this.isLoading()) {
      return;
    }

    this.loadCategories();
  }

  // ========================================
  // CREATE CATEGORY FORM
  // ========================================

  openCreateForm(): void {
    if (this.isLoading() || this.errorMessage() || this.isSaving() || this.isDeleting()) {
      return;
    }

    this.editingCategory.set(null);
    this.resetForm();
    this.isFormOpen.set(true);
  }

  // ========================================
  // EDIT CATEGORY FORM
  // ========================================

  openEditForm(category: Category): void {
    if (this.isSaving() || this.isDeleting()) {
      return;
    }

    this.editingCategory.set(category);

    this.name = category.name;
    this.description = category.description ?? '';
    this.imageUrl = category.imageUrl ?? '';

    this.isFormOpen.set(true);
  }

  // ========================================
  // CLOSE CATEGORY FORM
  // ========================================

  closeForm(): void {
    if (this.isSaving()) {
      return;
    }

    this.isFormOpen.set(false);
    this.editingCategory.set(null);
    this.resetForm();
  }

  // ========================================
  // SAVE CATEGORY
  // ========================================

  saveCategory(): void {
    if (!this.isFormOpen() || this.isSaving() || this.isDeleting()) {
      return;
    }

    const name = this.name.trim();
    const description = this.description.trim();
    const imageUrl = this.imageUrl.trim();

    if (!name) {
      this.feedback.warning('Category name is required.');
      return;
    }

    if (name.length > 100) {
      this.feedback.warning('Category name cannot exceed 100 characters.');
      return;
    }

    if (description.length > 500) {
      this.feedback.warning('Description cannot exceed 500 characters.');
      return;
    }

    if (imageUrl.length > 500) {
      this.feedback.warning('Image URL cannot exceed 500 characters.');
      return;
    }

    const editingCategory = this.editingCategory();

    this.isSaving.set(true);

    if (editingCategory) {
      const request: UpdateCategoryRequest = {
        name,
        description: description || null,
        imageUrl: imageUrl || null,
      };

      this.categoriesService
        .updateCategory(editingCategory.id, request)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (updatedCategory) => {
            this.categories.update((categories) =>
              categories.map((category) =>
                category.id === updatedCategory.id ? updatedCategory : category,
              ),
            );

            this.feedback.success('Category updated successfully.');

            this.isSaving.set(false);
            this.closeForm();
          },

          error: (error: HttpErrorResponse) => {
            console.error('Failed to update category:', error);

            this.feedback.error(this.getErrorMessage(error, 'Failed to update category.'));

            this.isSaving.set(false);
          },
        });

      return;
    }

    // ========================================
    // CREATE CATEGORY
    // ========================================

    const request: CreateCategoryRequest = {
      name,
      description: description || null,
      imageUrl: imageUrl || null,
    };

    this.categoriesService
      .createCategory(request)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (createdCategory) => {
          this.categories.update((categories) => [...categories, createdCategory]);

          this.feedback.success('Category created successfully.');

          this.isSaving.set(false);
          this.closeForm();
        },

        error: (error: HttpErrorResponse) => {
          console.error('Failed to create category:', error);

          this.feedback.error(this.getErrorMessage(error, 'Failed to create category.'));

          this.isSaving.set(false);
        },
      });
  }

  // ========================================
  // DELETE CONFIRMATION
  // ========================================

  askToDelete(category: Category): void {
    if (this.isDeleting() || this.isSaving() || this.categoryToDelete()) {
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

    if (!category || this.isDeleting() || this.isSaving()) {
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

          this.feedback.remove('Category deleted successfully.');

          this.categoryToDelete.set(null);
          this.isDeleting.set(false);
        },

        error: (error: HttpErrorResponse) => {
          console.error('Failed to delete category:', error);

          this.feedback.error(this.getErrorMessage(error, 'Failed to delete category.'));

          this.isDeleting.set(false);
        },
      });
  }

  // ========================================
  // RESET FORM
  // ========================================

  private resetForm(): void {
    this.name = '';
    this.description = '';
    this.imageUrl = '';
  }

  // ========================================
  // ERROR HELPERS
  // ========================================

  private getErrorMessage(error: HttpErrorResponse, fallback: string): string {
    if (typeof error.error?.detail === 'string') {
      return error.error.detail;
    }

    const validationErrors = error.error?.errors;

    if (validationErrors && typeof validationErrors === 'object') {
      const firstError = Object.values(validationErrors).flat()[0];

      if (typeof firstError === 'string') {
        return firstError;
      }
    }

    if (typeof error.error?.title === 'string') {
      return error.error.title;
    }

    return fallback;
  }
}
