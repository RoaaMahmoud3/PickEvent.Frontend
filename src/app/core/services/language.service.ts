import { DOCUMENT } from '@angular/common';
import { computed, inject, Injectable, signal } from '@angular/core';

export type Language = 'en' | 'ar';

@Injectable({
  providedIn: 'root',
})
export class LanguageService {
  private readonly document = inject(DOCUMENT);
  private readonly storageKey = 'pickevent-language';

  private readonly currentLanguage = signal<Language>(this.getInitialLanguage());
  private readonly currentVersion = signal(0);

  readonly language = this.currentLanguage.asReadonly();
  readonly languageVersion = this.currentVersion.asReadonly();

  readonly isArabic = computed(() => this.language() === 'ar');

  readonly direction = computed<'rtl' | 'ltr'>(() => (this.isArabic() ? 'rtl' : 'ltr'));

  readonly locale = computed(() => (this.isArabic() ? 'ar-EG' : 'en-EG'));

  constructor() {
    this.updateDocument(this.language());
  }

  setLanguage(language: Language): void {
    if (language !== 'en' && language !== 'ar') {
      return;
    }

    if (this.language() === language) {
      return;
    }

    this.currentLanguage.set(language);
    this.currentVersion.update((version) => version + 1);

    this.updateDocument(language);

    try {
      this.document.defaultView?.localStorage.setItem(this.storageKey, language);
    } catch {
      // Language still changes even if storage is blocked.
    }
  }

  toggleLanguage(): void {
    this.setLanguage(this.isArabic() ? 'en' : 'ar');
  }

  private updateDocument(language: Language): void {
    this.document.documentElement.lang = language;

    this.document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }

  private getInitialLanguage(): Language {
    try {
      const savedLanguage = this.document.defaultView?.localStorage.getItem(this.storageKey);

      if (savedLanguage === 'en' || savedLanguage === 'ar') {
        return savedLanguage;
      }
    } catch {
      // Continue with the default language.
    }

    return 'en';
  }
}
