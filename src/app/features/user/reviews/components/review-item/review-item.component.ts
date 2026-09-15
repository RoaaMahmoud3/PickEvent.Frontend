import { DatePipe } from '@angular/common';
import { Component, input, output } from '@angular/core';

import { ReviewResponse } from '../../models/review.model';

@Component({
  selector: 'app-review-item',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './review-item.component.html',
  styleUrl: './review-item.component.css',
})
export class ReviewItemComponent {
  readonly review = input.required<ReviewResponse>();
  readonly isOwnReview = input(false);

  readonly editReview = output<ReviewResponse>();
  readonly deleteReview = output<void>();

  readonly stars = [1, 2, 3, 4, 5];

  onEdit(): void {
    this.editReview.emit(this.review());
  }

  onDelete(): void {
    this.deleteReview.emit();
  }
}
