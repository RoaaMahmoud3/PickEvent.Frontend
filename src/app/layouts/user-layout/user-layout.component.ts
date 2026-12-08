import { DOCUMENT } from '@angular/common';

import {
  Component,
  DestroyRef,
  HostListener,
  inject,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  ActivatedRoute,
  NavigationEnd,
  NavigationStart,
  Router,
  RouterOutlet,
  Scroll,
} from '@angular/router';

import { AuthService, type AuthSessionContext } from '../../features/auth/services/auth.service';

import { ThemeService } from '../../core/services/theme.service';

import { LanguageService } from '../../core/services/language.service';

import { TranslationService } from '../../core/services/translation.service';

import { UserNavbarComponent } from './user-navbar/user-navbar.component';

import { AmbientBackgroundComponent } from '../../shared/components/ambient-background/ambient-background.component';

import { ChatbotBadgeComponent } from '../../features/user/chatbot/components/chatbot-badge/chatbot-badge.component';

import { LucideArrowUp } from '@lucide/angular';

// ========================================
// SCROLL CACHE CONFIGURATION
// ========================================

const SCROLL_CACHE_DURATION = 15 * 60 * 1000;

const MAX_SCROLL_CACHE_ENTRIES = 30;

const SCROLL_RESTORE_TIMEOUT = 3000;

const SCROLL_CACHE_ROUTES = new Set([
  '/explore',
  '/events',
  '/categories',
  '/for-you',
  '/bookings',
  '/favorites',
  '/notifications',
  '/my-calendar',
]);

interface ScrollCacheEntry {
  position: number;

  savedAt: number;
}

@Component({
  selector: 'app-user-layout',
  standalone: true,

  imports: [
    RouterOutlet,
    UserNavbarComponent,
    ChatbotBadgeComponent,
    AmbientBackgroundComponent,
    LucideArrowUp,
  ],

  templateUrl: './user-layout.component.html',

  styleUrl: './user-layout.component.css',
})
export class UserLayoutComponent implements OnInit, OnDestroy {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly router = inject(Router);

  private readonly activatedRoute = inject(ActivatedRoute);

  private readonly document = inject(DOCUMENT);

  private readonly authService = inject(AuthService);

  private readonly languageService = inject(LanguageService);

  private readonly destroyRef = inject(DestroyRef);

  readonly themeService = inject(ThemeService);

  protected readonly translation = inject(TranslationService);

  // ========================================
  // SESSION STATE
  // ========================================

  private readonly layoutSession: AuthSessionContext = this.authService.getSessionContext();

  // ========================================
  // LAYOUT STATE
  // ========================================

  readonly pageBackground = signal('#ffffff');

  readonly isChatbotPage = signal(false);

  readonly showScrollToTop = signal(false);

  // ========================================
  // SCROLL CACHE STATE
  // ========================================

  private readonly scrollPositions = new Map<string, ScrollCacheEntry>();

  private activeUrl: string | null = null;

  private lastNavigationId: number | null = null;

  private pendingScrollFrame: number | null = null;

  // ========================================
  // LIFECYCLE
  // ========================================

  ngOnInit(): void {
    this.activeUrl = this.router.url;

    this.updateLayoutState(this.router.url);

    this.updateScrollToTopVisibility();

    // ========================================
    // SESSION CHANGE
    // ========================================

    this.authService.sessionChanges$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.clearScrollCache();
    });

    // ========================================
    // ROUTER EVENTS
    // ========================================

    this.router.events.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((event) => {
      // Save the previous page before
      // Angular resets the scroll position.

      if (event instanceof NavigationStart) {
        if (this.pendingScrollFrame === null) {
          this.rememberScrollPosition();
        }

        this.cancelPendingScroll();

        this.lastNavigationId = null;

        return;
      }

      // Update the layout after navigation.

      if (event instanceof NavigationEnd) {
        this.activeUrl = event.urlAfterRedirects;

        this.lastNavigationId = event.id;

        this.updateLayoutState(event.urlAfterRedirects);

        this.updateScrollToTopVisibility();

        return;
      }

      // Restore cached scroll after the
      // Angular Router has processed navigation.

      if (event instanceof Scroll) {
        this.handleRouterScroll(event);
      }
    });
  }

  ngOnDestroy(): void {
    this.clearScrollCache();
  }

  // ========================================
  // SESSION VALIDATION
  // ========================================

  private isSameSession(): boolean {
    return (
      this.layoutSession.userId !== null &&
      this.layoutSession.sessionId !== null &&
      this.authService.isCurrentSession(this.layoutSession)
    );
  }

  // ========================================
  // SCROLL CACHE KEY
  // ========================================

  private getScrollCacheKey(url: string): string | null {
    const urlWithoutFragment = url.split('#')[0];

    const path = urlWithoutFragment.split('?')[0];

    if (!SCROLL_CACHE_ROUTES.has(path)) {
      return null;
    }

    // Keep different query parameters separate.
    // Keep different language layouts separate.

    return JSON.stringify([this.languageService.language(), urlWithoutFragment]);
  }

  // ========================================
  // REMOVE EXPIRED ENTRIES
  // ========================================

  private pruneScrollCache(): void {
    const now = Date.now();

    for (const [key, entry] of this.scrollPositions) {
      if (now - entry.savedAt > SCROLL_CACHE_DURATION) {
        this.scrollPositions.delete(key);
      }
    }

    while (this.scrollPositions.size > MAX_SCROLL_CACHE_ENTRIES) {
      const oldestKey = this.scrollPositions.keys().next().value;

      if (oldestKey === undefined) {
        break;
      }

      this.scrollPositions.delete(oldestKey);
    }
  }

  // ========================================
  // SAVE SCROLL POSITION
  // ========================================

  private rememberScrollPosition(): void {
    if (!this.activeUrl || !this.isSameSession()) {
      return;
    }

    const window = this.document.defaultView;

    if (!window) {
      return;
    }

    const key = this.getScrollCacheKey(this.activeUrl);

    if (key === null) {
      return;
    }

    const position = window.scrollY;

    if (!Number.isFinite(position) || position < 0) {
      return;
    }

    // Reinsert the entry so recently visited
    // pages remain at the end of the map.

    this.scrollPositions.delete(key);

    this.scrollPositions.set(key, {
      position,

      savedAt: Date.now(),
    });

    this.pruneScrollCache();
  }

  // ========================================
  // ROUTER SCROLL EVENT
  // ========================================

  private handleRouterScroll(event: Scroll): void {
    if (
      !this.isSameSession() ||
      !this.activeUrl ||
      event.routerEvent.id !== this.lastNavigationId
    ) {
      return;
    }

    // Preserve Angular's existing Back/Forward
    // and anchor scrolling behavior.

    if (event.position !== null || event.anchor !== null) {
      return;
    }

    const key = this.getScrollCacheKey(this.activeUrl);

    if (key === null) {
      return;
    }

    this.pruneScrollCache();

    const cached = this.scrollPositions.get(key);

    if (!cached || cached.position <= 0) {
      return;
    }

    this.restoreScrollPosition(cached.position, this.lastNavigationId);
  }

  // ========================================
  // RESTORE SCROLL POSITION
  // ========================================

  private restoreScrollPosition(position: number, navigationId: number): void {
    this.cancelPendingScroll();

    const window = this.document.defaultView;

    if (!window) {
      return;
    }

    const deadline = window.performance.now() + SCROLL_RESTORE_TIMEOUT;

    const restore = (timestamp: number): void => {
      this.pendingScrollFrame = null;

      if (!this.isSameSession() || navigationId !== this.lastNavigationId) {
        return;
      }

      // Wait for the page to render enough
      // content before restoring its position.

      const documentHeight = Math.max(
        this.document.documentElement.scrollHeight,

        this.document.body?.scrollHeight ?? 0,
      );

      const maximumScroll = Math.max(
        0,

        documentHeight - window.innerHeight,
      );

      const canRestore = maximumScroll >= position - 1;

      if (canRestore || timestamp >= deadline) {
        window.scrollTo({
          top: Math.min(position, maximumScroll),

          behavior: 'instant',
        });

        this.updateScrollToTopVisibility();

        return;
      }

      this.pendingScrollFrame = window.requestAnimationFrame(restore);
    };

    // Run after Angular's own initial scroll.

    this.pendingScrollFrame = window.requestAnimationFrame(restore);
  }

  // ========================================
  // CANCEL PENDING SCROLL
  // ========================================

  private cancelPendingScroll(): void {
    if (this.pendingScrollFrame === null) {
      return;
    }

    this.document.defaultView?.cancelAnimationFrame(this.pendingScrollFrame);

    this.pendingScrollFrame = null;
  }

  // ========================================
  // CLEAR SESSION SCROLL STATE
  // ========================================

  private clearScrollCache(): void {
    this.cancelPendingScroll();

    this.scrollPositions.clear();

    this.activeUrl = null;

    this.lastNavigationId = null;
  }

  // ========================================
  // USER SCROLL INTERACTION
  // ========================================

  @HostListener('window:wheel')
  onUserWheel(): void {
    this.cancelPendingScroll();
  }

  @HostListener('window:touchstart')
  onUserTouch(): void {
    this.cancelPendingScroll();
  }

  @HostListener('window:pointerdown')
  onUserPointerDown(): void {
    this.cancelPendingScroll();
  }

  @HostListener('window:keydown')
  onUserKeyDown(): void {
    this.cancelPendingScroll();
  }

  // ========================================
  // SCROLL TO TOP VISIBILITY
  // ========================================

  @HostListener('window:scroll')
  onWindowScroll(): void {
    this.updateScrollToTopVisibility();
  }

  private updateScrollToTopVisibility(): void {
    const scrollY = this.document.defaultView?.scrollY ?? 0;

    this.showScrollToTop.set(scrollY > 350);
  }

  // ========================================
  // SCROLL TO TOP
  // ========================================

  scrollToTop(): void {
    this.cancelPendingScroll();

    this.document.defaultView?.scrollTo({
      top: 0,

      behavior: 'smooth',
    });
  }

  // ========================================
  // UPDATE LAYOUT STATE
  // ========================================

  private updateLayoutState(currentUrl: string): void {
    this.isChatbotPage.set(currentUrl.split('?')[0].split('#')[0] === '/chatbot');

    this.updatePageBackground();
  }

  // ========================================
  // PAGE BACKGROUND
  // ========================================

  private updatePageBackground(): void {
    let route = this.activatedRoute;

    let background = '#ffffff';

    while (route.firstChild) {
      route = route.firstChild;

      const routeBackground = route.snapshot.data['pageBackground'];

      if (typeof routeBackground === 'string') {
        background = routeBackground;
      }
    }

    this.pageBackground.set(background);
  }
}
