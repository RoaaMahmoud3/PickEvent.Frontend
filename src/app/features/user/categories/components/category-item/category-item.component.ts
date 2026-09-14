import { Component, Input } from '@angular/core';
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
  @Input({ required: true }) category!: CategoryResponse;
}