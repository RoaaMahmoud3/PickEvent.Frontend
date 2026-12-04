import { inject, Injectable } from '@angular/core';

import { LanguageService } from './language.service';

import { translations, type TranslationKey } from '../localization/translations';

export type TranslationParams = Readonly<Record<string, string | number>>;

@Injectable({
  providedIn: 'root',
})
export class TranslationService {
  private readonly languageService = inject(LanguageService);

  t(key: TranslationKey, params?: TranslationParams): string {
    const language = this.languageService.language();

    const text = translations[language][key] ?? translations.en[key] ?? key;

    if (!params) {
      return text;
    }

    return text.replace(/\{(\w+)\}/g, (placeholder: string, name: string) => {
      if (!Object.prototype.hasOwnProperty.call(params, name)) {
        return placeholder;
      }

      return String(params[name]);
    });
  }
}
