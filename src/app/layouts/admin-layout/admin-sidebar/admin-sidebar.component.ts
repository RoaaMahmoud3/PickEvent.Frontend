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
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly authService = inject(AuthService);

  private readonly router = inject(Router);

  readonly themeService = inject(ThemeService);

  protected readonly translation = inject(TranslationService);

  protected readonly languageSwitcherEnabled = LANGUAGE_SWITCHER_ENABLED;

  // ========================================
  // SIDEBAR STATE
  // ========================================

  readonly isMenuOpen = signal(false);

  private isLoggingOut = false;

  // ========================================
  // ADMIN NAME
  // ========================================

  readonly adminName = computed(() => {
    // Update the name when the session changes.

    this.authService.getSessionVersion();

    return this.authService.getUserFullName() ?? this.translation.t('admin.role');
  });

  // ========================================
  // MOBILE MENU
  // ========================================

  toggleMenu(): void {
    this.isMenuOpen.update((value) => !value);
  }

  closeMenu(): void {
    this.isMenuOpen.set(false);
  }

  // ========================================
  // THEME
  // ========================================

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  // ========================================
  // LOGOUT
  // ========================================

  logout(): void {
    if (this.isLoggingOut) {
      return;
    }

    this.isLoggingOut = true;

    this.closeMenu();

    this.authService.logout().subscribe({
      error: () => {
        console.warn('Server logout could not be confirmed.');
      },
    });

    void this.router
      .navigate(['/login'], {
        replaceUrl: true,
      })
      .catch(() => {
        console.warn('Could not navigate to login.');
      })
      .finally(() => {
        this.isLoggingOut = false;
      });
  }
}
