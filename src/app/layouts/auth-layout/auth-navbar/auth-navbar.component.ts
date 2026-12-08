import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LucideMoonStar, LucideSunMedium } from '@lucide/angular';

import { ThemeService } from '../../../core/services/theme.service';
import { TranslationService } from '../../../core/services/translation.service';

import { LanguageSwitcherComponent } from '../../../shared/components/language-switcher/language-switcher.component';

@Component({
  selector: 'app-auth-navbar',
  standalone: true,
  imports: [LanguageSwitcherComponent, LucideMoonStar, LucideSunMedium],
  templateUrl: './auth-navbar.component.html',
  styleUrl: './auth-navbar.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthNavbarComponent {
  // ========================================
  // DEPENDENCIES
  // ========================================

  readonly themeService = inject(ThemeService);

  readonly translation = inject(TranslationService);

  // ========================================
  // THEME ACTION
  // ========================================

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }
}
