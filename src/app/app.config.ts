import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';

import { CookieService } from 'ngx-cookie-service';
import { ngxSpinnerInterceptor } from 'ngx-spinner';
import { provideToastr } from '@openng/ngx-toastr';

import { authInterceptor } from './core/interceptors/auth-interceptor';
import { languageInterceptor } from './core/interceptors/language-interceptor';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),

    provideRouter(
      routes,
      withInMemoryScrolling({
        scrollPositionRestoration: 'enabled',
        anchorScrolling: 'enabled',
      }),
    ),

    provideHttpClient(
      withInterceptors([languageInterceptor, authInterceptor, ngxSpinnerInterceptor]),
    ),

    provideToastr({
      positionClass: 'toast-top-right',
      timeOut: 3000,
      closeButton: true,
      progressBar: true,
    }),

    CookieService,
  ],
};
