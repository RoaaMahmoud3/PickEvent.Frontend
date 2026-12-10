import { Routes } from '@angular/router';

import { adminGuard } from './core/guards/admin.guard';

import { authGuard } from './core/guards/auth.guard';

import { userGuard } from './core/guards/user.guard';

export const routes: Routes = [
  // ========================================
  // AUTHENTICATION ROUTES
  // ========================================

  {
    path: '',
    loadChildren: () => import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },

  // ========================================
  // ADMIN ROUTES
  // ========================================

  {
    path: 'admin',
    canActivate: [adminGuard],
    loadChildren: () => import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },

  // ========================================
  // USER ROUTES
  // ========================================

  {
    path: '',
    canActivate: [authGuard, userGuard],
    loadChildren: () => import('./features/user/user.routes').then((m) => m.USER_ROUTES),
  },

  // ========================================
  // NOT FOUND
  // ========================================

  {
    path: '**',

    title: 'Page not found',

    data: {
      titleKey: 'notFound.label',
    },

    loadComponent: () =>
      import('./shared/components/not-found/not-found.component').then((m) => m.NotFoundComponent),
  },
];
