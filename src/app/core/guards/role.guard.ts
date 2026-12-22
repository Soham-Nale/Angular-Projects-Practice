import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { User } from '../models/user';

export const roleGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const user = auth.getCurrentUser();
  if (!auth.isLoggedIn() || !user)
    return router.createUrlTree(['/login'], {
      queryParams: { returnUrl: state.url },
    });
  const allowed = route.data['roles'] as User['role'][] | undefined;
  return allowed?.includes(user.role)
    ? true
    : router.createUrlTree(['/admin/unauthorized']);
};
