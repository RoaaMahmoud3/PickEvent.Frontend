import { Routes } from '@angular/router';

import { AuthLayoutComponent } from '../../layouts/auth-layout/auth-layout.component';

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
// AUTH ROUTES
// ========================================

export const AUTH_ROUTES: Routes = [
  {
    path: '',
    component: AuthLayoutComponent,

    children: [
      // ========================================
      // DEFAULT ROUTE
      // ========================================

      {
        path: '',
        redirectTo: 'login',
        pathMatch: 'full',
      },

      // ========================================
      // LOGIN
      // ========================================

      {
        path: 'login',

        title: 'Login',

        data: localizedTitle('auth.login.pageTitle'),

        loadComponent: () => import('./login/login.component').then((c) => c.LoginComponent),
      },

      // ========================================
      // REGISTER
      // ========================================

      {
        path: 'register',

        title: 'Register',

        data: localizedTitle('auth.register.pageTitle'),

        loadComponent: () =>
          import('./register/register.component').then((c) => c.RegisterComponent),
      },

      // ========================================
      // FORGOT PASSWORD
      // ========================================

      {
        path: 'forgot-password',

        title: 'Forgot Password',

        data: localizedTitle('auth.forgot.pageTitle'),

        loadComponent: () =>
          import('./forgot-password/forgot-password.component').then(
            (c) => c.ForgotPasswordComponent,
          ),
      },
    ],
  },
];
