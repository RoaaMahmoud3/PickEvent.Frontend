import { Component, computed, inject, input } from '@angular/core';

import { RouterLink } from '@angular/router';

import { CategoryResponse } from '../../models/category.model';

import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';

import { TranslationService } from '../../../../../core/services/translation.service';

@Component({
  selector: 'app-category-item',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './category-item.component.html',
  styleUrl: './category-item.component.css',
})
export class CategoryItemComponent {
  protected readonly translation = inject(TranslationService);

  readonly category = input.required<CategoryResponse>();

  readonly getImageUrl = getImageUrl;
  readonly handleImageError = handleImageError;

  protected readonly displayName = computed(() => {
    const category = this.category();

    return category.displayName?.trim() || category.name;
  });

  protected readonly displayDescription = computed(() => {
    const category = this.category();

    return category.displayDescription?.trim() || category.description;
  });
}
