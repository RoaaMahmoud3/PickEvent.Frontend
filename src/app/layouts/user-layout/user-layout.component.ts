import { Component, HostListener, OnDestroy, OnInit, inject, signal } from '@angular/core';

import { DOCUMENT } from '@angular/common';

import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';

import { filter, Subscription } from 'rxjs';

import { ThemeService } from '../../core/services/theme.service';
import { TranslationService } from '../../core/services/translation.service';

import { UserNavbarComponent } from './user-navbar/user-navbar.component';
import { AmbientBackgroundComponent } from '../../shared/components/ambient-background/ambient-background.component';
import { ChatbotBadgeComponent } from '../../features/user/chatbot/components/chatbot-badge/chatbot-badge.component';

import { LucideArrowUp } from '@lucide/angular';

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
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly document = inject(DOCUMENT);

  readonly themeService = inject(ThemeService);

  protected readonly translation = inject(TranslationService);

  readonly pageBackground = signal('#ffffff');
  readonly isChatbotPage = signal(false);

  readonly showScrollToTop = signal(false);

  private routerSubscription?: Subscription;

  ngOnInit(): void {
    this.updateLayoutState(this.router.url);
    this.updateScrollToTopVisibility();

    this.routerSubscription = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.updateLayoutState(event.urlAfterRedirects);
        this.updateScrollToTopVisibility();
      });
  }

  ngOnDestroy(): void {
    this.routerSubscription?.unsubscribe();
  }

  @HostListener('window:scroll')
  onWindowScroll(): void {
    this.updateScrollToTopVisibility();
  }

  private updateScrollToTopVisibility(): void {
    const scrollY = this.document.defaultView?.scrollY ?? 0;

    this.showScrollToTop.set(scrollY > 350);
  }

  scrollToTop(): void {
    this.document.defaultView?.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  }

  private updateLayoutState(currentUrl: string): void {
    this.isChatbotPage.set(currentUrl.split('?')[0].split('#')[0] === '/chatbot');

    this.updatePageBackground();
  }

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
