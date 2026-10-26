import { Component, inject, OnDestroy, OnInit, signal } from '@angular/core';

import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';

import { filter, Subscription } from 'rxjs';

import { ThemeService } from '../../core/services/theme.service';
import { UserNavbarComponent } from './user-navbar/user-navbar.component';
import { AmbientBackgroundComponent } from '../../shared/components/ambient-background/ambient-background.component';

import { ChatbotBadgeComponent } from '../../features/user/chatbot/components/chatbot-badge/chatbot-badge.component';

@Component({
  selector: 'app-user-layout',
  standalone: true,
  imports: [RouterOutlet, UserNavbarComponent, ChatbotBadgeComponent, AmbientBackgroundComponent],
  templateUrl: './user-layout.component.html',
  styleUrl: './user-layout.component.css',
})
export class UserLayoutComponent implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);

  readonly themeService = inject(ThemeService);

  readonly pageBackground = signal('#ffffff');
  readonly isChatbotPage = signal(false);

  private routerSubscription?: Subscription;

  ngOnInit(): void {
    this.updateLayoutState(this.router.url);

    this.routerSubscription = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.updateLayoutState(event.urlAfterRedirects);
      });
  }

  ngOnDestroy(): void {
    this.routerSubscription?.unsubscribe();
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
