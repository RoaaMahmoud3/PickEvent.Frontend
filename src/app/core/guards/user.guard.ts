import { CanActivateFn } from '@angular/router';

import { checkAuthSession } from './auth.guard';

// ========================================
// USER GUARD
// ========================================

export const userGuard: CanActivateFn = () => checkAuthSession('User');
