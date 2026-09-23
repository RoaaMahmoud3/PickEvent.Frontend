import { Component, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';

import { CategoriesService } from '../../../categories/services/categories.service';
import { CategoryResponse } from '../../../categories/models/category.model';
import { InterestsService } from '../../services/interests.service';

import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';

@Component({
  selector: 'app-interests-page',
  standalone: true,
  imports: [],
  templateUrl: './interests-page.component.html',
  styleUrl: './interests-page.component.css',
})
export class InterestsPageComponent implements OnInit {
  private readonly categoriesService = inject(CategoriesService);
  private readonly interestsService = inject(InterestsService);
  private readonly router = inject(Router);

  categories = signal<CategoryResponse[]>([]);
  selectedCategoryIds = signal<number[]>([]);
  isSaving = signal(false);

  readonly getImageUrl = getImageUrl;
  readonly handleImageError = handleImageError;

  ngOnInit(): void {
    this.categoriesService.getCategories().subscribe({
      next: (response) => {
        this.categories.set(response);
      },
      error: (error) => {
        console.error('Failed to load categories', error);
      },
    });
  }

  toggleCategory(categoryId: number): void {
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

  saveInterests(): void {
    const selected = this.selectedCategoryIds();

    if (selected.length < 3 || selected.length > 10 || this.isSaving()) {
      return;
    }

    this.isSaving.set(true);

    this.interestsService.updateInterests(selected).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.router.navigate(['/for-you']);
      },
      error: (error) => {
        console.error('Failed to save interests', error);
        this.isSaving.set(false);
      },
    });
  }
}
