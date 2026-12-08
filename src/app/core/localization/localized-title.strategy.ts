import { effect, inject, Injectable, signal } from '@angular/core';

import { Title } from '@angular/platform-browser';

import { PRIMARY_OUTLET, RouterStateSnapshot, TitleStrategy } from '@angular/router';

import { TranslationService } from '../services/translation.service';

import type { TranslationKey } from './translations';

// ========================================
// ACTIVE ROUTE TITLE
// ========================================

interface ActiveRouteTitle {
  key: TranslationKey | null;

  fallback: string;
}

@Injectable({
  providedIn: 'root',
})
export class LocalizedTitleStrategy extends TitleStrategy {
  // ========================================
  // DEPENDENCIES
  // ========================================

  private readonly titleService = inject(Title);

  private readonly translation = inject(TranslationService);

  // ========================================
  // ACTIVE TITLE STATE
  // ========================================

  private readonly activeTitle = signal<ActiveRouteTitle | null>(null);

  // ========================================
  // LANGUAGE REACTIVITY
  // ========================================

  constructor() {
    super();

    effect(() => {
      const active = this.activeTitle();

      if (active === null) {
        return;
      }

      this.applyTitle(active);
    });
  }

  // ========================================
  // ROUTER TITLE UPDATE
  // ========================================

  override updateTitle(snapshot: RouterStateSnapshot): void {
    let current = snapshot.root;

    let titleKey: TranslationKey | null = null;

    // Follow the primary route tree.
    // The deepest configured title takes priority.

    while (true) {
      const configuredKey = current.routeConfig?.data?.['titleKey'];

      if (typeof configuredKey === 'string' && configuredKey.length > 0) {
        titleKey = configuredKey as TranslationKey;
      } else if (current.routeConfig?.title !== undefined) {
        titleKey = null;
      }

      const child = current.children.find((route) => route.outlet === PRIMARY_OUTLET);

      if (!child) {
        break;
      }

      current = child;
    }

    const active: ActiveRouteTitle = {
      key: titleKey,

      fallback: this.buildTitle(snapshot) ?? 'PickEvent',
    };

    this.activeTitle.set(active);

    // Update immediately after navigation.
    this.applyTitle(active);
  }

  // ========================================
  // APPLY LOCALIZED TITLE
  // ========================================

  private applyTitle(active: ActiveRouteTitle): void {
    let title = active.fallback;

    if (active.key !== null) {
      const localized = this.translation.t(active.key);

      if (localized.trim() && localized !== active.key) {
        title = `${localized} | PickEvent`;
      }
    }

    if (this.titleService.getTitle() !== title) {
      this.titleService.setTitle(title);
    }
  }
}
