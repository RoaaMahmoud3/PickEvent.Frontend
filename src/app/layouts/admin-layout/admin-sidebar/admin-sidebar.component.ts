import { Component, inject, signal } from '@angular/core';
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
  ],
  templateUrl: './admin-sidebar.component.html',
  styleUrl: './admin-sidebar.component.css',
})
export class AdminSidebarComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly themeService = inject(ThemeService);

  readonly isMenuOpen = signal(false);
  readonly adminName = this.authService.getUserFullName() ?? 'Admin';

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
        this.router.navigate(['/login']);
      },

      error: (error) => {
        console.error('Logout failed:', error);

        this.authService.clearTokens();
        this.router.navigate(['/login']);
      },
    });
  }
}
