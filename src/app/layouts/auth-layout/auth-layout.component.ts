import { Component, inject } from '@angular/core';

import { RouterOutlet } from '@angular/router';

import { ThemeService } from '../../core/services/theme.service';
import { LanguageService } from '../../core/services/language.service';

import { AuthNavbarComponent } from './auth-navbar/auth-navbar.component';

@Component({
  selector: 'app-auth-layout',
  standalone: true,
  imports: [RouterOutlet, AuthNavbarComponent],
  templateUrl: './auth-layout.component.html',
  styleUrl: './auth-layout.component.css',
})
export class AuthLayoutComponent {
  // ========================================
  // DEPENDENCIES
  // ========================================

  readonly themeService = inject(ThemeService);
  readonly languageService = inject(LanguageService);
}
