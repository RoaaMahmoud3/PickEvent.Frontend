import { Routes } from '@angular/router';

export const EVENT_ROUTES: Routes = [
  {
    path: '',
    title: 'Events',
    loadComponent: () =>
      import('./pages/events-page/events-page.component').then(
        (m) => m.EventsPageComponent
      ),
  },
  {
    path: ':id',
    title: 'Event Details',
    loadComponent: () =>
      import('./pages/event-details-page/event-details-page.component').then(
        (m) => m.EventDetailsPageComponent
      ),
  },
];