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
    ],
  },
];