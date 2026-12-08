import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';

import { provideRouter, TitleStrategy, withInMemoryScrolling } from '@angular/router';

import { provideHttpClient, withInterceptors } from '@angular/common/http';

import { CookieService } from 'ngx-cookie-service';

import { ngxSpinnerInterceptor } from 'ngx-spinner';

import { provideToastr } from '@openng/ngx-toastr';

import { authInterceptor } from './core/interceptors/auth-interceptor';

import { languageInterceptor } from './core/interceptors/language-interceptor';

import { LocalizedTitleStrategy } from './core/localization/localized-title.strategy';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    // ========================================
    // GLOBAL ERROR LISTENERS
    // ========================================

    provideBrowserGlobalErrorListeners(),
    // ========================================
    // ROUTER
    // ========================================
    provideRouter(
      routes,
      withInMemoryScrolling({
        scrollPositionRestoration: 'enabled',
        anchorScrolling: 'enabled',
      }),
    ),

    // ========================================
    // LOCALIZED PAGE TITLES
    // ========================================

    {
      provide: TitleStrategy,
      useExisting: LocalizedTitleStrategy,
    },

    // ========================================
    // HTTP CLIENT
    // ========================================

    provideHttpClient(
      withInterceptors([languageInterceptor, authInterceptor, ngxSpinnerInterceptor]),
    ),

    // ========================================
    // TOAST NOTIFICATIONS
    // ========================================

    provideToastr({
      positionClass: 'toast-top-right',
      timeOut: 3000,
      closeButton: true,
      progressBar: true,
    }),

    // ========================================
    // COOKIES
    // ========================================

    CookieService,
  ],
};
