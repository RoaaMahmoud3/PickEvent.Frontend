import { Routes } from '@angular/router';

import type { TranslationKey } from '../../core/localization/translations';

// ========================================
// LOCALIZED ROUTE TITLE
// ========================================

function localizedTitle(key: TranslationKey): { titleKey: TranslationKey } {
  return {
    titleKey: key,
  };
}

// ========================================
// ADMIN ROUTES
// ========================================

export const ADMIN_ROUTES: Routes = [
  {
    path: '',

    loadComponent: () =>
      import('../../layouts/admin-layout/admin-layout.component').then(
        (m) => m.AdminLayoutComponent,
      ),

    children: [
      // ========================================
      // DASHBOARD
      // ========================================

      {
        path: '',

        pathMatch: 'full',

        title: 'Admin Dashboard | PickEvent',

        data: localizedTitle('admin.nav.dashboard'),

        loadComponent: () =>
          import('./dashboard/pages/admin-dashboard/admin-dashboard.component').then(
            (m) => m.AdminDashboardComponent,
          ),
      },

      // ========================================
      // EVENTS
      // ========================================

      {
        path: 'events',

        title: 'Admin Events | PickEvent',

        data: localizedTitle('admin.events.management'),

        loadComponent: () =>
          import('./events/pages/admin-events/admin-events.component').then(
            (m) => m.AdminEventsComponent,
          ),
      },

      // ========================================
      // CREATE EVENT
      // ========================================

      {
        path: 'events/new',

        title: 'Create Event | PickEvent',

        data: localizedTitle('admin.eventForm.create'),

        loadComponent: () =>
          import('./events/pages/admin-create-event/admin-create-event.component').then(
            (m) => m.AdminCreateEventComponent,
          ),
      },

      // ========================================
      // EDIT EVENT
      // ========================================

      {
        path: 'events/:id/edit',

        title: 'Edit Event | PickEvent',

        data: localizedTitle('admin.events.edit'),

        loadComponent: () =>
          import('./events/pages/admin-edit-event/admin-edit-event.component').then(
            (m) => m.AdminEditEventComponent,
          ),
      },

      // ========================================
      // BOOKING CONFIGURATION
      // ========================================

      {
        path: 'events/:id/booking-configuration',

        title: 'Booking Configuration | PickEvent',

        data: localizedTitle('admin.config.title'),

        loadComponent: () =>
          import('./events/pages/admin-booking-configuration/admin-booking-configuration.component').then(
            (m) => m.AdminBookingConfigurationComponent,
          ),
      },

      // ========================================
      // EVENT RECURRENCE
      // ========================================

      {
        path: 'events/:id/recurrence',

        title: 'Event Recurrence | PickEvent',

        data: localizedTitle('admin.recurrence.title'),

        loadComponent: () =>
          import('./events/pages/admin-event-recurrence/admin-event-recurrence.component').then(
            (m) => m.AdminEventRecurrenceComponent,
          ),
      },

      // ========================================
      // EVENT SESSIONS
      // ========================================

      {
        path: 'events/:id/sessions',

        title: 'Event Sessions | PickEvent',

        data: localizedTitle('admin.ops.sessions'),

        loadComponent: () =>
          import('./events/pages/admin-event-sessions/admin-event-sessions.component').then(
            (m) => m.AdminEventSessionsComponent,
          ),
      },

      // ========================================
      // EVENT TICKET PACKAGES
      // ========================================

      {
        path: 'events/:id/ticket-packages',

        title: 'Event Ticket Packages | PickEvent',

        data: localizedTitle('admin.ops.packages'),

        loadComponent: () =>
          import('./events/pages/admin-event-ticket-packages/admin-event-ticket-packages.component').then(
            (m) => m.AdminEventTicketPackagesComponent,
          ),
      },

      // ========================================
      // BOOKINGS
      // ========================================

      {
        path: 'bookings',

        title: 'Admin Bookings | PickEvent',

        data: localizedTitle('admin.ops.bookings'),

        loadComponent: () =>
          import('./bookings/pages/admin-bookings/admin-bookings.component').then(
            (m) => m.AdminBookingsComponent,
          ),
      },

      // ========================================
      // BOOKING DETAILS
      // ========================================

      {
        path: 'bookings/:id',

        title: 'Booking Details | PickEvent',

        data: localizedTitle('admin.ops.bookingDetails'),

        loadComponent: () =>
          import('./bookings/pages/admin-booking-details/admin-booking-details.component').then(
            (m) => m.AdminBookingDetailsComponent,
          ),
      },

      // ========================================
      // CATEGORIES
      // ========================================

      {
        path: 'categories',

        title: 'Admin Categories | PickEvent',

        data: localizedTitle('admin.categories.management'),

        loadComponent: () =>
          import('./categories/pages/admin-categories/admin-categories.component').then(
            (m) => m.AdminCategoriesComponent,
          ),
      },

      // ========================================
      // USERS
      // ========================================

      {
        path: 'users',

        title: 'Admin Users | PickEvent',

        data: localizedTitle('admin.users.management'),

        loadComponent: () =>
          import('./users/pages/admin-users/admin-users.component').then(
            (m) => m.AdminUsersComponent,
          ),
      },
    ],
  },
];
