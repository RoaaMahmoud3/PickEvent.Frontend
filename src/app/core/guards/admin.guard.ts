import { CanActivateFn } from '@angular/router';

import { checkAuthSession } from './auth.guard';

// ========================================
// ADMIN GUARD
// ========================================

export const adminGuard: CanActivateFn = () => checkAuthSession('Admin');
