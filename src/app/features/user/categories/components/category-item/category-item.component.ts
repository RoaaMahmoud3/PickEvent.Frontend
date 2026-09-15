import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { CategoryResponse } from '../../models/category.model';
@Component({
  selector: 'app-category-item',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './category-item.component.html',
  styleUrl: './category-item.component.css',
})
export class CategoryItemComponent {
  readonly category = input.required<CategoryResponse>();
}