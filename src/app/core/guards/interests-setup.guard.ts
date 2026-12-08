import { CanActivateFn } from '@angular/router';

import { checkInterests } from './interests.guard';

// ========================================
// INTERESTS SETUP GUARD
// ========================================

export const interestsSetupGuard: CanActivateFn = () => checkInterests(true);
