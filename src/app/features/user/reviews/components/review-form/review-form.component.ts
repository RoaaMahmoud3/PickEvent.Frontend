import { Component, effect, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ReviewRequest, ReviewResponse } from '../../models/review.model';

@Component({
  selector: 'app-review-form',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './review-form.component.html',
  styleUrl: './review-form.component.css',
})
export class ReviewFormComponent {
  readonly review = input<ReviewResponse | null>(null);
  readonly isSubmitting = input(false);

  readonly submitReview = output<ReviewRequest>();
  readonly cancelEdit = output<void>();

  readonly rating = signal(0);
  readonly comment = signal('');

  readonly stars = [1, 2, 3, 4, 5];

  constructor() {
    effect(() => {
      const review = this.review();

      this.rating.set(review?.rating ?? 0);
      this.comment.set(review?.comment ?? '');
    });
  }

  selectRating(value: number): void {
    this.rating.set(value);
  }

  submit(): void {
    const rating = this.rating();
    const comment = this.comment().trim();

    if (rating < 1 || rating > 5 || !comment) {
      return;
    }

    this.submitReview.emit({
      rating,
      comment,
    });
  }

  cancel(): void {
    this.cancelEdit.emit();
  }
}
