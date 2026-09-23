import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { CategoryResponse } from '../../models/category.model';
import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';
@Component({
  selector: 'app-category-item',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './category-item.component.html',
  styleUrl: './category-item.component.css',
})
export class CategoryItemComponent {
  readonly category = input.required<CategoryResponse>();
  
  readonly getImageUrl = getImageUrl;
  readonly handleImageError = handleImageError;
}