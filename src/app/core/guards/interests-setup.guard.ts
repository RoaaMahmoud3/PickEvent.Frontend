import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';

import { InterestsService } from '../../features/user/interests/services/interests.service';

export const interestsSetupGuard: CanActivateFn = () => {
  const interestsService = inject(InterestsService);
  const router = inject(Router);

  return interestsService
    .getMyInterests()
    .pipe(map((interests) => (interests.length === 0 ? true : router.parseUrl('/explore'))));
};