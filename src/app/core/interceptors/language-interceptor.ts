import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';

import { environment } from '../../../environments/environment';
import { LanguageService } from '../services/language.service';

export const languageInterceptor: HttpInterceptorFn = (req, next) => {
  const apiBaseUrl = environment.apiBaseUrl;

  const isApiRequest =
    req.url === apiBaseUrl ||
    req.url.startsWith(`${apiBaseUrl}/`) ||
    req.url.startsWith(`${apiBaseUrl}?`);

  if (!isApiRequest || req.headers.has('Accept-Language')) {
    return next(req);
  }

  const languageService = inject(LanguageService);

  return next(
    req.clone({
      setHeaders: {
        'Accept-Language': languageService.language(),
      },
    }),
  );
};
