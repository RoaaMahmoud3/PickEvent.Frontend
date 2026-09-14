import { Component, inject, OnInit, signal } from '@angular/core';

import { CategoryResponse } from '../../models/category.model';
import { CategoriesService } from '../../services/categories.service';
import { CategoryItemComponent } from '../../components/category-item/category-item.component';

@Component({
  selector: 'app-categories-page',
  standalone: true,
  imports: [CategoryItemComponent],
  templateUrl: './categories-page.component.html',
  styleUrl: './categories-page.component.css',
})
export class CategoriesPageComponent implements OnInit {
  private readonly categoriesService = inject(CategoriesService);

  categories = signal<CategoryResponse[]>([]);

  ngOnInit(): void {
    this.loadCategories();
  }

  private loadCategories(): void {
    this.categoriesService.getCategories().subscribe({
      next: (response) => {
        this.categories.set(response);
      },

      error: (error) => {
        console.error('Failed to load categories', error);
      },
    });
  }
}
