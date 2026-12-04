import { Component, computed, inject, signal } from '@angular/core';

import { Router, RouterLink, RouterLinkActive } from '@angular/router';

import {
  LucideCalendarDays,
  LucideGrid2X2,
  LucideLogOut,
  LucideMenu,
  LucideMoonStar,
  LucideSunMedium,
  LucideTags,
  LucideTicket,
  LucideUsers,
  LucideX,
} from '@lucide/angular';

import { AuthService } from '../../../features/auth/services/auth.service';
import { ThemeService } from '../../../core/services/theme.service';
import { TranslationService } from '../../../core/services/translation.service';

import { LANGUAGE_SWITCHER_ENABLED } from '../../../core/localization/localization.config';

import { LanguageSwitcherComponent } from '../../../shared/components/language-switcher/language-switcher.component';

@Component({
  selector: 'app-admin-sidebar',
  standalone: true,
  imports: [
    RouterLink,
    RouterLinkActive,
    LucideGrid2X2,
    LucideCalendarDays,
    LucideTicket,
    LucideTags,
    LucideUsers,
    LucideLogOut,
    LucideMenu,
    LucideMoonStar,
    LucideSunMedium,
    LucideX,
    LanguageSwitcherComponent,
  ],
  templateUrl: './admin-sidebar.component.html',
  styleUrl: './admin-sidebar.component.css',
})
export class AdminSidebarComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly themeService = inject(ThemeService);

  protected readonly translation = inject(TranslationService);

  protected readonly languageSwitcherEnabled = LANGUAGE_SWITCHER_ENABLED;

  readonly isMenuOpen = signal(false);

  private readonly userFullName = this.authService.getUserFullName();

  readonly adminName = computed(() => this.userFullName ?? this.translation.t('admin.role'));

  toggleMenu(): void {
    this.isMenuOpen.update((value) => !value);
  }

  closeMenu(): void {
    this.isMenuOpen.set(false);
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  logout(): void {
    this.authService.logout().subscribe({
      next: () => {
        this.authService.clearTokens();
        void this.router.navigate(['/login']);
      },

      error: (error) => {
        console.error('Logout failed:', error);

        this.authService.clearTokens();
        void this.router.navigate(['/login']);
      },
    });
  }
}
