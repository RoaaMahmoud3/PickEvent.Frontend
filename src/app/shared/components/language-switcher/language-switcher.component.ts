import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { LanguageService, type Language } from '../../../core/services/language.service';

@Component({
  selector: 'app-language-switcher',
  standalone: true,
  templateUrl: './language-switcher.component.html',
  styleUrl: './language-switcher.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.full-width]': 'fullWidth()',
  },
})
export class LanguageSwitcherComponent {
  private readonly languageService = inject(LanguageService);

  readonly fullWidth = input(false);

  protected readonly targetLanguage = computed<Language>(() =>
    this.languageService.isArabic() ? 'en' : 'ar',
  );

  protected readonly targetLabel = computed(() =>
    this.targetLanguage() === 'ar' ? 'العربية' : 'English',
  );

  toggleLanguage(): void {
    this.languageService.toggleLanguage();
  }
}
