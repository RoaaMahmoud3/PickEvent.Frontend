import { inject, Injectable } from '@angular/core';

import { LanguageService, type Language } from '../../../../core/services/language.service';

import { EventLookup, EventResponse, EventSessionResponse } from '../models/event.model';

import { CategoryResponse } from '../../categories/models/category.model';

import { resolveLocalizedText } from '../../../../shared/helpers/localized-text.helper';

@Injectable({
  providedIn: 'root',
})
export class EventDisplayService {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly languageService = inject(LanguageService);

  // ========================================
  // LOCALIZED TEXT
  // ========================================

  private localize(
    original: string | null | undefined,
    arabic: string | null | undefined,
    english: string | null | undefined,
  ): string {
    return resolveLocalizedText(this.languageService.language(), original, arabic, english);
  }

  // ========================================
  // EVENT DISPLAY
  // ========================================

  title(event: EventResponse): string {
    return this.localize(event.title, event.titleAr, event.titleEn);
  }

  description(event: EventResponse): string {
    return this.localize(event.description, event.descriptionAr, event.descriptionEn);
  }

  address(event: EventResponse): string {
    return this.localize(event.address, event.addressAr, event.addressEn);
  }

  venue(event: EventResponse): string {
    return this.localize(event.venue, event.venueAr, event.venueEn);
  }

  hall(event: EventResponse): string {
    return this.localize(event.hall, event.hallAr, event.hallEn);
  }

  // ========================================
  // SESSION DISPLAY
  // ========================================

  sessionVenue(session: EventSessionResponse, responseLanguage?: Language): string {
    return resolveLocalizedText(
      this.languageService.language(),
      session.venue,
      session.venueAr,
      session.venueEn,
      session.displayVenue,
      responseLanguage,
    );
  }

  sessionHall(session: EventSessionResponse, responseLanguage?: Language): string {
    return resolveLocalizedText(
      this.languageService.language(),
      session.hall,
      session.hallAr,
      session.hallEn,
      session.displayHall,
      responseLanguage,
    );
  }

  sessionLocation(session: EventSessionResponse, responseLanguage?: Language): string {
    return [
      this.sessionVenue(session, responseLanguage),
      this.sessionHall(session, responseLanguage),
    ]
      .filter(Boolean)
      .join(' · ');
  }

  // ========================================
  // EVENT LOOKUPS
  // ========================================

  lookupName(lookup: EventLookup | null | undefined): string {
    if (!lookup) {
      return '';
    }

    return this.localize(lookup.name, lookup.nameAr, lookup.nameEn);
  }

  category(event: EventResponse): string {
    return this.lookupName(event.category);
  }

  city(event: EventResponse): string {
    return this.lookupName(event.city);
  }

  area(event: EventResponse): string {
    return this.lookupName(event.area);
  }

  organizer(event: EventResponse): string {
    return this.lookupName(event.organizer);
  }

  // ========================================
  // CATEGORY DISPLAY
  // ========================================

  categoryName(category: CategoryResponse): string {
    return this.localize(category.name, category.nameAr, category.nameEn);
  }

  categoryDescription(category: CategoryResponse): string {
    return this.localize(category.description, category.descriptionAr, category.descriptionEn);
  }
}
