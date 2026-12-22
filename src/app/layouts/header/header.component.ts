import { Component, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../core/services/auth.service';
import { EmployeeService } from '../../core/services/employee.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [AsyncPipe],
  templateUrl: './header.component.html',
})
export class HeaderComponent {
  private auth = inject(AuthService);
  private employees = inject(EmployeeService);
  private router = inject(Router);
  currentUser$ = this.auth.currentUser$;
  refreshing$ = this.auth.refreshing$;
  notification = '';

  constructor() {
    this.employees.employeeCreated$
      .pipe(takeUntilDestroyed())
      .subscribe((employee) => {
        this.notification = employee.name + ' added successfully';
      });
  }
  clearNotification(): void {
    this.notification = '';
  }
  logout(): void {
    // Explicitly confirm logout. Forced session expiry bypasses the form guard.
    if (!window.confirm('Log out? Any unsaved changes will be discarded.'))
      return;
    this.auth.logout();
    this.employees.clearEmployees();
    void this.router.navigate(['/login']);
  }
}
