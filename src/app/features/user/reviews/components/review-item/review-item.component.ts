import { Component, computed, inject, input, output } from '@angular/core';

import { ReviewResponse } from '../../models/review.model';

import { TranslationService } from '../../../../../core/services/translation.service';

import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

@Component({
  selector: 'app-review-item',
  standalone: true,
  imports: [],
  templateUrl: './review-item.component.html',
  styleUrl: './review-item.component.css',
})
export class ReviewItemComponent {
  // ========================================
  // DEPENDENCIES
  // ========================================

  readonly translation = inject(TranslationService);

  readonly localeFormat = inject(LocaleFormatService);

  // ========================================
  // INPUTS & OUTPUTS
  // ========================================

  readonly review = input.required<ReviewResponse>();

  readonly isOwnReview = input(false);

  readonly disabled = input(false);

  readonly editReview = output<ReviewResponse>();

  readonly deleteReview = output<void>();

  readonly stars = [1, 2, 3, 4, 5];

  // ========================================
  // LOCALIZED DISPLAY
  // ========================================

  readonly displayDate = computed(() => {
    const review = this.review();

    const value = review.updatedAt ?? review.createdAt;

    if (!value) {
      return this.translation.t('format.dateUnavailable');
    }

    const normalized = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value) ? value : `${value}Z`;

    const timestamp = Date.parse(normalized);

    return this.localeFormat.formatDate(timestamp, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  });

  readonly displayRating = computed(() => {
    const rating = this.localeFormat.formatNumber(this.review().rating);

    const total = this.localeFormat.formatNumber(5);

    return `${rating}/${total}`;
  });

  // ========================================
  // EDIT REVIEW
  // ========================================

  onEdit(): void {
    if (this.disabled() || !this.isOwnReview()) {
      return;
    }

    this.editReview.emit(this.review());
  }

  // ========================================
  // DELETE REVIEW
  // ========================================

  onDelete(): void {
    if (this.disabled() || !this.isOwnReview()) {
      return;
    }

    this.deleteReview.emit();
  }
}
