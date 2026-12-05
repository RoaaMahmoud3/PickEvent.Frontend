import { NgClass } from '@angular/common';

import { Component, computed, inject, input, output } from '@angular/core';

import { RouterLink } from '@angular/router';

import { ChatResponse, SuggestedAction } from '../../models/chatbot.model';

import { TranslationService } from '../../../../../core/services/translation.service';

import { LocaleFormatService } from '../../../../../core/services/locale-format.service';

import { LanguageService } from '../../../../../core/services/language.service';

import { EventDisplayService } from '../../../events/services/event-display.service';

import { BookingDisplayService } from '../../../booking/services/booking-display.service';

import { getImageUrl, handleImageError } from '../../../../../shared/helpers/image-url.helper';

import { RecommendationImpressionDirective } from '../../../recommendations/directives/recommendation-impression.directive';

@Component({
  selector: 'app-chatbot-message',
  standalone: true,
  imports: [NgClass, RouterLink, RecommendationImpressionDirective],
  templateUrl: './chatbot-message.component.html',
  styleUrl: './chatbot-message.component.css',
})
export class ChatbotMessageComponent {
  // ========================================
  // DEPENDENCIES
  // ========================================

  readonly translation = inject(TranslationService);

  readonly localeFormat = inject(LocaleFormatService);

  readonly eventDisplay = inject(EventDisplayService);

  readonly bookingDisplay = inject(BookingDisplayService);

  private readonly languageService = inject(LanguageService);

  // ========================================
  // INPUTS & OUTPUTS
  // ========================================

  readonly role = input.required<'user' | 'assistant'>();

  readonly content = input.required<string>();

  readonly response = input<ChatResponse>();

  readonly responseLanguage = input<'en' | 'ar'>();

  readonly disabled = input(false);

  readonly actionSelected = output<SuggestedAction>();

  // ========================================
  // IMAGE HELPERS
  // ========================================

  readonly getImageUrl = getImageUrl;

  readonly handleImageError = handleImageError;

  // ========================================
  // MESSAGE FORMATTING
  // ========================================

  readonly formattedContent = computed(() =>
    this.content()
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/\n/g, '<br>'),
  );

  // ========================================
  // SNAPSHOT DISPLAY
  // ========================================

  localizedSnapshot(
    original: string | null | undefined,
    localized: string | null | undefined,
  ): string {
    // Display-only translations belong
    // to the language of the original request.

    if (this.responseLanguage() === this.languageService.language()) {
      return localized?.trim() || original?.trim() || '';
    }

    // Avoid displaying stale translations
    // after switching the interface language.

    return original?.trim() || '';
  }

  // ========================================
  // SESSION LOCATION
  // ========================================

  locationLabel(
    venue: string | null | undefined,
    hall: string | null | undefined,
    displayVenue: string | null | undefined,
    displayHall: string | null | undefined,
  ): string {
    return [this.localizedSnapshot(venue, displayVenue), this.localizedSnapshot(hall, displayHall)]
      .filter(Boolean)
      .join(' · ');
  }

  // ========================================
  // NUMBER DISPLAY
  // ========================================

  itemsCount(count: number): string {
    return this.translation.t('chatbot.itemsCount', {
      count: this.localeFormat.formatNumber(count),
    });
  }

  quantityLabel(count: number): string {
    return this.translation.t('chatbot.quantity', {
      count: this.localeFormat.formatNumber(count),
    });
  }

  ticketsAvailable(count: number): string {
    return this.translation.t('chatbot.ticketsAvailable', {
      count: this.localeFormat.formatNumber(count),
    });
  }

  // ========================================
  // SESSION DATE & TIME
  // ========================================

  sessionDateTime(value: string | null, requiresTimeSlot = true): string {
    const date = this.bookingDisplay.sessionDate(value);

    if (!requiresTimeSlot) {
      return date;
    }

    const time = this.bookingDisplay.sessionTime(value);

    return [date, time].filter(Boolean).join(' · ');
  }

  // ========================================
  // SUGGESTED ACTIONS
  // ========================================

  actionLabel(action: SuggestedAction): string {
    if (action.type === 'ProceedToPayment') {
      return this.translation.t('chatbot.proceedToPayment');
    }

    if (action.type === 'ViewEvent' && action.eventId !== null) {
      const event = this.response()?.events?.find((item) => item.id === action.eventId);

      if (event) {
        return this.eventDisplay.title(event);
      }
    }

    return action.label;
  }

  selectAction(action: SuggestedAction): void {
    if (this.disabled()) {
      return;
    }

    // Preserve the original action and label.
    // Translation is for presentation only.

    this.actionSelected.emit(action);
  }
}
