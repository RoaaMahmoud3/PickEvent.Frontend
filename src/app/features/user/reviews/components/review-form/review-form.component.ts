import { Component, effect, inject, input, output, signal } from '@angular/core';

import { FormsModule } from '@angular/forms';

import { ReviewRequest, ReviewResponse } from '../../models/review.model';

import { TranslationService } from '../../../../../core/services/translation.service';

import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

@Component({
  selector: 'app-review-form',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './review-form.component.html',
  styleUrl: './review-form.component.css',
})
export class ReviewFormComponent {
  // ========================================
  // DEPENDENCIES
  // ========================================

  readonly translation = inject(TranslationService);

  readonly localeFormat = inject(LocaleFormatService);

  // ========================================
  // INPUTS & OUTPUTS
  // ========================================

  readonly review = input<ReviewResponse | null>(null);

  readonly isSubmitting = input(false);

  readonly submitReview = output<ReviewRequest>();

  readonly cancelEdit = output<void>();

  // ========================================
  // FORM STATE
  // ========================================

  readonly rating = signal(0);

  readonly comment = signal('');

  readonly stars = [1, 2, 3, 4, 5];

  readonly maximumRating = 5;

  readonly maximumCommentLength = 500;

  // ========================================
  // INITIALIZE FORM
  // ========================================

  constructor() {
    effect(() => {
      const review = this.review();

      // Reset the form only when the review
      // being edited changes.
      // Language changes do not reset the form.

      this.rating.set(review?.rating ?? 0);

      this.comment.set(review?.comment ?? '');
    });
  }

  // ========================================
  // RATING
  // ========================================

  selectRating(value: number): void {
    if (
      this.isSubmitting() ||
      !Number.isInteger(value) ||
      value < 1 ||
      value > this.maximumRating
    ) {
      return;
    }

    this.rating.set(value);
  }

  ratingLabel(value: number): string {
    return this.translation.t('reviews.ratingLabel', {
      rating: this.localeFormat.formatNumber(value),

      total: this.localeFormat.formatNumber(this.maximumRating),
    });
  }

  ratingValue(): string {
    return this.translation.t('reviews.ratingValue', {
      rating: this.localeFormat.formatNumber(this.rating()),

      total: this.localeFormat.formatNumber(this.maximumRating),
    });
  }

  // ========================================
  // SUBMIT REVIEW
  // ========================================

  submit(): void {
    const rating = this.rating();

    const comment = this.comment().trim();

    if (
      this.isSubmitting() ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > this.maximumRating ||
      !comment ||
      comment.length > this.maximumCommentLength
    ) {
      return;
    }

    // Send original user-generated content.
    // Never translate or format request values.

    this.submitReview.emit({
      rating,
      comment,
    });
  }

  // ========================================
  // CANCEL EDIT
  // ========================================

  cancel(): void {
    if (this.isSubmitting()) {
      return;
    }

    this.cancelEdit.emit();
  }
}
