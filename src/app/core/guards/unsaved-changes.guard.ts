import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';

export interface CanLeavePage {
  canDeactivate(): boolean;
}
export const unsavedChangesGuard: CanDeactivateFn<CanLeavePage> = (component) =>
  !inject(AuthService).isLoggedIn() || component.canDeactivate();
