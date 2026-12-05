import { Component, computed, inject, input, output } from '@angular/core';

import { RouterLink } from '@angular/router';

import { LucideHeart, LucideMapPin, LucideStar } from '@lucide/angular';

import { EventResponse } from '../../models/event.model';

import { EventDisplayService } from '../../services/event-display.service';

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
  // ========================================
  // DEPENDENCIES
  // ========================================

  protected readonly translation = inject(TranslationService);

  private readonly localeFormat = inject(LocaleFormatService);

  private readonly eventDisplay = inject(EventDisplayService);

  // ========================================
  // INPUTS & OUTPUTS
  // ========================================

  readonly event = input.required<EventResponse>();

  readonly favoriteToggle = output<EventResponse>();
  readonly useStoredVenue = input(false);

  // ========================================
  // IMAGE HELPERS
  // ========================================

  readonly getImageUrl = getImageUrl;

  readonly handleImageError = handleImageError;

  // ========================================
  // LOCALIZED CONTENT
  // ========================================

  protected readonly displayTitle = computed(() => this.eventDisplay.title(this.event()));

  protected readonly displayCategory = computed(() => this.eventDisplay.category(this.event()));

  protected readonly displayVenue = computed(() => {
    const event = this.event();

    if (this.useStoredVenue()) {
      return event.venue;
    }

    return event.displayVenue?.trim() || event.venue;
  });

  // ========================================
  // FORMATTED VALUES
  // ========================================

  protected readonly displayPrice = computed(() =>
    this.localeFormat.formatCurrency(this.event().price, this.event().currency),
  );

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
