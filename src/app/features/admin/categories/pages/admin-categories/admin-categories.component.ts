import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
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
  imports: [FormsModule, LucideImage, LucidePencil, LucidePlus, LucideTags, LucideTrash2, LucideX],
  templateUrl: './admin-categories.component.html',
  styleUrl: './admin-categories.component.css',
})
export class AdminCategoriesComponent implements OnInit {
  private readonly categoriesService = inject(AdminCategoriesService);
  private readonly feedback = inject(UiFeedbackService);

  readonly categories = signal<Category[]>([]);
  readonly isLoading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  readonly isFormOpen = signal(false);
  readonly editingCategory = signal<Category | null>(null);
  readonly isSaving = signal(false);

  readonly categoryToDelete = signal<Category | null>(null);
  readonly isDeleting = signal(false);

  readonly getImageUrl = getImageUrl;
  readonly handleImageError = handleImageError;

  name = '';
  description = '';
  imageUrl = '';

  ngOnInit(): void {
    this.loadCategories();
  }

  openCreateForm(): void {
    this.editingCategory.set(null);
    this.resetForm();
    this.isFormOpen.set(true);
  }

  openEditForm(category: Category): void {
    this.editingCategory.set(category);

    this.name = category.name;
    this.description = category.description ?? '';
    this.imageUrl = category.imageUrl ?? '';

    this.isFormOpen.set(true);
  }

  closeForm(): void {
    if (this.isSaving()) return;

    this.isFormOpen.set(false);
    this.editingCategory.set(null);
    this.resetForm();
  }

  saveCategory(): void {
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

      this.categoriesService.updateCategory(editingCategory.id, request).subscribe({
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
          const message = this.getErrorMessage(error, 'Failed to update category.');

          this.feedback.error(message);
          this.isSaving.set(false);
        },
      });

      return;
    }

    const request: CreateCategoryRequest = {
      name,
      description: description || null,
      imageUrl: imageUrl || null,
    };

    this.categoriesService.createCategory(request).subscribe({
      next: (createdCategory) => {
        this.categories.update((categories) => [...categories, createdCategory]);

        this.feedback.success('Category created successfully.');
        this.isSaving.set(false);
        this.closeForm();
      },
      error: (error: HttpErrorResponse) => {
        const message = this.getErrorMessage(error, 'Failed to create category.');

        this.feedback.error(message);
        this.isSaving.set(false);
      },
    });
  }

  askToDelete(category: Category): void {
    this.categoryToDelete.set(category);
  }

  cancelDelete(): void {
    if (this.isDeleting()) return;

    this.categoryToDelete.set(null);
  }

  confirmDelete(): void {
    const category = this.categoryToDelete();

    if (!category) return;

    this.isDeleting.set(true);

    this.categoriesService.deleteCategory(category.id).subscribe({
      next: () => {
        this.categories.update((categories) =>
          categories.filter((item) => item.id !== category.id),
        );

        this.feedback.remove('Category deleted successfully.');
        this.categoryToDelete.set(null);
        this.isDeleting.set(false);
      },
      error: (error: HttpErrorResponse) => {
        const message = this.getErrorMessage(error, 'Failed to delete category.');

        this.feedback.error(message);
        this.isDeleting.set(false);
      },
    });
  }

  private loadCategories(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.categoriesService.getCategories().subscribe({
      next: (categories) => {
        this.categories.set(categories);
        this.isLoading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(this.getErrorMessage(error, 'Failed to load categories.'));

        this.isLoading.set(false);
      },
    });
  }

  private resetForm(): void {
    this.name = '';
    this.description = '';
    this.imageUrl = '';
  }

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
