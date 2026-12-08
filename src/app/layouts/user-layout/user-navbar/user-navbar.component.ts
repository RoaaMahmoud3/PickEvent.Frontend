import { Component, computed, DestroyRef, inject, OnDestroy, OnInit, signal } from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { NavigationEnd, Router, RouterLink } from '@angular/router';

import { filter, Subscription } from 'rxjs';

import {
  LucideCompass,
  LucideCalendarDays,
  LucideLayoutGrid,
  LucideSparkles,
  LucideTicket,
  LucideHeart,
  LucideShoppingCart,
  LucideBell,
  LucideLogOut,
  LucideMenu,
  LucideX,
  LucideMoonStar,
  LucideSunMedium,
} from '@lucide/angular';

import { AuthService, SessionChangedError } from '../../../features/auth/services/auth.service';

import { BasketService } from '../../../features/user/basket/services/basket.service';

import { FavoritesService } from '../../../features/user/favorites/services/favorites.service';

import { NotificationsService } from '../../../features/user/notifications/services/notifications.service';

import { ThemeService } from '../../../core/services/theme.service';

import { LanguageService } from '../../../core/services/language.service';

import { TranslationService } from '../../../core/services/translation.service';

import { LocaleFormatService } from '../../../core/services/locale-format.service';

import { LANGUAGE_SWITCHER_ENABLED } from '../../../core/localization/localization.config';

import { LanguageSwitcherComponent } from '../../../shared/components/language-switcher/language-switcher.component';

// ========================================
// NAVBAR CONFIGURATION
// ========================================

const MAIN_NAV_ITEM_COUNT = 8;

const NOTCH_ITEM_WIDTH = 100;

@Component({
  selector: 'app-user-navbar',
  standalone: true,
  imports: [
    RouterLink,
    LucideCompass,
    LucideCalendarDays,
    LucideLayoutGrid,
    LucideSparkles,
    LucideTicket,
    LucideHeart,
    LucideShoppingCart,
    LucideBell,
    LucideLogOut,
    LucideMenu,
    LucideX,
    LucideMoonStar,
    LucideSunMedium,
    LanguageSwitcherComponent,
  ],
  templateUrl: './user-navbar.component.html',
  styleUrl: './user-navbar.component.css',
})
export class UserNavbarComponent implements OnInit, OnDestroy {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly router = inject(Router);

  private readonly authService = inject(AuthService);

  private readonly basketService = inject(BasketService);

  private readonly favoritesService = inject(FavoritesService);

  private readonly notificationsService = inject(NotificationsService);

  private readonly languageService = inject(LanguageService);

  private readonly destroyRef = inject(DestroyRef);

  readonly themeService = inject(ThemeService);

  protected readonly translation = inject(TranslationService);

  protected readonly localeFormat = inject(LocaleFormatService);

  protected readonly languageSwitcherEnabled = LANGUAGE_SWITCHER_ENABLED;

  // ========================================
  // COUNTERS
  // ========================================

  readonly basketItemCount = this.basketService.itemCount;

  readonly favoriteCount = this.favoritesService.favoriteCount;

  readonly notificationCount = this.notificationsService.unreadCount;

  // ========================================
  // NAVBAR STATE
  // ========================================

  readonly activeIndex = signal<number>(-1);

  readonly calendarActive = signal(false);

  readonly isMenuOpen = signal(false);

  private isLoggingOut = false;

  private routerSubscription?: Subscription;

  // ========================================
  // ACTIVE INDICATOR
  // ========================================

  private readonly visualActiveIndex = computed(() => {
    const index = Math.max(0, this.activeIndex());

    return this.languageService.isArabic() ? MAIN_NAV_ITEM_COUNT - 1 - index : index;
  });

  readonly activeCenter = computed(() => {
    const itemWidth = 100 / MAIN_NAV_ITEM_COUNT;

    return `${(this.visualActiveIndex() + 0.5) * itemWidth}%`;
  });

  readonly notchTranslate = computed(() => this.visualActiveIndex() * NOTCH_ITEM_WIDTH);

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    this.basketService.loadBasket();

    this.favoritesService
      .getFavorites(1, 1)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        error: (error: unknown) => {
          if (error instanceof SessionChangedError) {
            return;
          }

          console.error('Failed to load favorites count.');
        },
      });

    this.notificationsService.loadUnreadCount();

    this.syncActiveItem();

    this.routerSubscription = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(() => {
        this.syncActiveItem();

        if (!this.isLoggingOut && this.authService.getUserId() !== null) {
          this.notificationsService.loadUnreadCount();
        }
      });
  }

  ngOnDestroy(): void {
    this.routerSubscription?.unsubscribe();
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

    this.isMenuOpen.set(false);

    // Local session is cleared immediately.
    // Server revocation may finish later.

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

  // ========================================
  // NAVIGATION ACTIONS
  // ========================================

  setActive(index: number): void {
    this.activeIndex.set(index);

    this.calendarActive.set(false);

    this.isMenuOpen.set(false);
  }

  openCalendar(): void {
    this.activeIndex.set(-1);

    this.calendarActive.set(true);

    this.isMenuOpen.set(false);
  }

  toggleMenu(): void {
    this.isMenuOpen.update((value) => !value);
  }

  // ========================================
  // SYNCHRONIZE ACTIVE ROUTE
  // ========================================

  private syncActiveItem(): void {
    const url = this.router.url.split(/[?#]/)[0];

    if (url === '/my-calendar' || url.startsWith('/my-calendar/')) {
      this.calendarActive.set(true);

      this.activeIndex.set(-1);

      return;
    }

    this.calendarActive.set(false);

    const pages: Array<[string, number]> = [
      ['/explore', 0],
      ['/events', 1],
      ['/categories', 2],
      ['/for-you', 3],
      ['/bookings', 4],
      ['/favorites', 5],
      ['/basket', 6],
      ['/notifications', 7],
    ];

    for (const [path, index] of pages) {
      if (url === path || url.startsWith(path + '/')) {
        this.activeIndex.set(index);

        return;
      }
    }

    this.activeIndex.set(-1);
  }
}
