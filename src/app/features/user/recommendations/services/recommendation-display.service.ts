import { inject, Injectable } from '@angular/core';

import { LanguageService } from '../../../../core/services/language.service';

import { RecommendationExplanationResponse } from '../models/recommendation.model';

@Injectable({
  providedIn: 'root',
})
export class RecommendationDisplayService {
  private readonly languageService = inject(LanguageService);

  reasons(explanation: RecommendationExplanationResponse): string[] {
    const originalReasons = explanation.reasons ?? [];

    if (this.languageService.language() !== 'ar') {
      return [...originalReasons];
    }

    const arabicReasons = explanation.reasonsAr;

    // Preserve the original reasons when bilingual data is unavailable.
    if (!arabicReasons || arabicReasons.length !== originalReasons.length) {
      return [...originalReasons];
    }

    return originalReasons.map((reason, index) => {
      const translated = arabicReasons[index];

      return translated?.trim() || reason;
    });
  }
}
