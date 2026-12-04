import { Component, computed, inject, input, output } from '@angular/core';

import { RouterLink } from '@angular/router';

import { LucideHeart, LucideMapPin, LucideStar } from '@lucide/angular';

import { EventResponse } from '../../models/event.model';

import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';

import { TranslationService } from '../../../../../core/services/translation.service';
import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

@Component({
  selector: 'app-event-card',
  standalone: true,
  imports: [LucideHeart, LucideMapPin, LucideStar, RouterLink],
  templateUrl: './event-card.component.html',
  styleUrl: './event-card.component.css',
})
export class EventCardComponent {
  protected readonly translation = inject(TranslationService);

  private readonly localeFormat = inject(LocaleFormatService);

  readonly event = input.required<EventResponse>();

  readonly favoriteToggle = output<EventResponse>();

  readonly getImageUrl = getImageUrl;
  readonly handleImageError = handleImageError;

  // ========================================
  // LOCALIZED CONTENT
  // ========================================

  protected readonly displayTitle = computed(() => {
    const event = this.event();

    return event.displayTitle?.trim() || event.title;
  });

  protected readonly displayCategory = computed(() => {
    const category = this.event().category;

    return category.displayName?.trim() || category.name;
  });

  protected readonly displayVenue = computed(() => {
    const event = this.event();

    return event.displayVenue?.trim() || event.venue;
  });

  // ========================================
  // FORMATTED VALUES
  // ========================================

  protected readonly displayPrice = computed(() => {
    const event = this.event();

    return this.localeFormat.formatCurrency(event.price, event.currency);
  });

  protected readonly displayRating = computed(() =>
    this.localeFormat.formatNumber(this.event().averageRating ?? 0),
  );

  // ========================================
  // ACTIONS
  // ========================================

  toggleFavorite(): void {
    this.favoriteToggle.emit(this.event());
  }
}
