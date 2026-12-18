import { inject } from '@angular/core';

import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from '../services/auth.service';

export const guestGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  console.log('authService.isAuthenticated():', authService.isAuthenticated());
  
  return authService.isAuthenticated()
    ? router.createUrlTree(['/admin/dashboard'])
    : true;
};
