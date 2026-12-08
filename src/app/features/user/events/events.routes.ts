import { Routes } from '@angular/router';

import type { TranslationKey } from '../../../core/localization/translations';

// ========================================
// LOCALIZED ROUTE TITLE
// ========================================

function localizedTitle(key: TranslationKey): { titleKey: TranslationKey } {
  return {
    titleKey: key,
  };
}

// ========================================
// EVENT ROUTES
// ========================================

export const EVENT_ROUTES: Routes = [
  // ========================================
  // ALL EVENTS
  // ========================================

  {
    path: '',

    title: 'Events',

    data: localizedTitle('nav.events'),

    loadComponent: () =>
      import('./pages/events-page/events-page.component').then((m) => m.EventsPageComponent),
  },

  // ========================================
  // EVENT DETAILS
  // ========================================

  {
    path: ':id',
    title: 'Event Details',
    data: localizedTitle('eventDetails.pageTitle'),

    loadComponent: () =>
      import('./pages/event-details-page/event-details-page.component').then(
        (m) => m.EventDetailsPageComponent,
      ),
  },
];
