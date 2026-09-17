import { Routes } from '@angular/router';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('../../layouts/admin-layout/admin-layout.component').then(
        (m) => m.AdminLayoutComponent,
      ),
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Admin Dashboard | PickEvent',
        loadComponent: () =>
          import('./dashboard/pages/admin-dashboard/admin-dashboard.component').then(
            (m) => m.AdminDashboardComponent,
          ),
      },
      {
        path: 'events',
        title: 'Admin Events | PickEvent',
        loadComponent: () =>
          import('./events/pages/admin-events/admin-events.component').then(
            (m) => m.AdminEventsComponent,
          ),
      },
      {
        path: 'events/new',
        title: 'Create Event | PickEvent',
        loadComponent: () =>
          import('./events/pages/admin-create-event/admin-create-event.component').then(
            (m) => m.AdminCreateEventComponent,
          ),
      },
      {
        path: 'events/:id/edit',
        title: 'Edit Event | PickEvent',
        loadComponent: () =>
          import('./events/pages/admin-edit-event/admin-edit-event.component').then(
            (m) => m.AdminEditEventComponent,
          ),
      },
      {
        path: 'events/:id/booking-configuration',
        title: 'Booking Configuration | PickEvent',
        loadComponent: () =>
          import('./events/pages/admin-booking-configuration/admin-booking-configuration.component').then(
            (m) => m.AdminBookingConfigurationComponent,
          ),
      },
      {
        path: 'events/:id/recurrence',
        title: 'Event Recurrence | PickEvent',
        loadComponent: () =>
          import('./events/pages/admin-event-recurrence/admin-event-recurrence.component').then(
            (m) => m.AdminEventRecurrenceComponent,
          ),
      },
      {
        path: 'events/:id/sessions',
        title: 'Event Sessions | PickEvent',
        loadComponent: () =>
          import('./events/pages/admin-event-sessions/admin-event-sessions.component').then(
            (m) => m.AdminEventSessionsComponent,
          ),
      },
      {
        path: 'events/:id/ticket-packages',
        title: 'Event Ticket Packages | PickEvent',
        loadComponent: () =>
          import('./events/pages/admin-event-ticket-packages/admin-event-ticket-packages.component').then(
            (m) => m.AdminEventTicketPackagesComponent,
          ),
      },

      {
        path: 'bookings',
        title: 'Admin Bookings | PickEvent',
        loadComponent: () =>
          import('./bookings/pages/admin-bookings/admin-bookings.component').then(
            (m) => m.AdminBookingsComponent,
          ),
      },
      {
        path: 'bookings/:id',
        title: 'Booking Details | PickEvent',
        loadComponent: () =>
          import('./bookings/pages/admin-booking-details/admin-booking-details.component').then(
            (m) => m.AdminBookingDetailsComponent,
          ),
      },
      {
        path: 'categories',
        title: 'Admin Categories | PickEvent',
        loadComponent: () =>
          import('./categories/pages/admin-categories/admin-categories.component').then(
            (m) => m.AdminCategoriesComponent,
          ),
      },
      {
        path: 'users',
        title: 'Admin Users | PickEvent',
        loadComponent: () =>
          import('./users/pages/admin-users/admin-users.component').then(
            (m) => m.AdminUsersComponent,
          ),
      },
    ],
  },
];
