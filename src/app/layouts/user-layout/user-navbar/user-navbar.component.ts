import { Component, inject, OnDestroy, OnInit, signal } from '@angular/core';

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

import { AuthService } from '../../../features/auth/services/auth.service';

import { BasketService } from '../../../features/user/basket/services/basket.service';

import { FavoritesService } from '../../../features/user/favorites/services/favorites.service';

import { NotificationsService } from '../../../features/user/notifications/services/notifications.service';

import { ThemeService } from '../../../core/services/theme.service';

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
  ],
  templateUrl: './user-navbar.component.html',
  styleUrl: './user-navbar.component.css',
})
export class UserNavbarComponent implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly basketService = inject(BasketService);
  private readonly favoritesService = inject(FavoritesService);
  private readonly notificationsService = inject(NotificationsService);

  readonly themeService = inject(ThemeService);

  basketItemCount = this.basketService.itemCount;
  favoriteCount = this.favoritesService.favoriteCount;
  notificationCount = this.notificationsService.unreadCount;

  activeIndex = signal<number>(0);

  isMenuOpen = false;

  private routerSubscription?: Subscription;

  ngOnInit(): void {
    this.basketService.loadBasket();

    this.favoritesService.getFavorites(1, 1).subscribe({
      error: (error) => console.error('Failed to load favorites count', error),
    });

    this.notificationsService.loadUnreadCount();
    this.syncActiveItem();

    this.routerSubscription = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(() => {
        this.syncActiveItem();
        this.notificationsService.loadUnreadCount();
      });
  }

  ngOnDestroy(): void {
    this.routerSubscription?.unsubscribe();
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

  setActive(index: number): void {
    this.activeIndex.set(index);
    this.isMenuOpen = false;
  }

  toggleMenu(): void {
    this.isMenuOpen = !this.isMenuOpen;
  }

  get activeCenter(): string {
    return `${6.25 + this.activeIndex() * 12.5}%`;
  }

  get notchTranslate(): number {
    return this.activeIndex() * 100;
  }

  private syncActiveItem(): void {
    const url = this.router.url.split('?')[0];

    if (url === '/explore' || url.startsWith('/explore/')) {
      this.activeIndex.set(0);
      return;
    }

    if (url === '/events' || url.startsWith('/events/')) {
      this.activeIndex.set(1);
      return;
    }

    if (url === '/categories' || url.startsWith('/categories/')) {
      this.activeIndex.set(2);
      return;
    }

    if (url === '/for-you' || url.startsWith('/for-you/')) {
      this.activeIndex.set(3);
      return;
    }

    if (url === '/bookings' || url.startsWith('/bookings/')) {
      this.activeIndex.set(4);
      return;
    }

    if (url === '/favorites' || url.startsWith('/favorites/')) {
      this.activeIndex.set(5);
      return;
    }

    if (url === '/basket' || url.startsWith('/basket/')) {
      this.activeIndex.set(6);
      return;
    }

    if (url === '/notifications' || url.startsWith('/notifications/')) {
      this.activeIndex.set(7);
      return;
    }
  }
}
