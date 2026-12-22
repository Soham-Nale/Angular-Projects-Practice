import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { AsyncPipe, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, forkJoin, map, switchMap } from 'rxjs';
import { EmployeeService } from '../../core/services/employee.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [AsyncPipe, DatePipe],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent implements OnInit {
  private service = inject(EmployeeService);
  private auth = inject(AuthService);
  private http = inject(HttpClient);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  employeeCount$ = this.service.employees$.pipe(map((list) => list.length));
  activeEmployeeCount$ = this.service.employees$.pipe(
    map((list) => list.filter((e) => e.isActive).length),
  );
  inactiveEmployeeCount$ = this.service.employees$.pipe(
    map((list) => list.filter((e) => !e.isActive).length),
  );
  session$ = this.auth.session$;
  busy = false;
  message = '';
  error = '';

  ngOnInit(): void {
    this.service
      .loadEmployees()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ error: () => (this.error = 'Could not load dashboard.') });
  }

  testConcurrentRequests(): void {
    if (this.busy) return;
    this.busy = true;
    this.message = '';
    this.error = '';
    // Demo endpoint invalidates the current access token on the server.
    // Then five protected GETs run concurrently: only one refresh POST is needed.
    this.http
      .post('/api/demo/expire-access', {})
      .pipe(
        switchMap(() =>
          forkJoin([
            this.service.loadEmployees(),
            this.service.loadEmployees(),
            this.service.loadEmployees(),
            this.service.loadEmployees(),
            this.service.loadEmployees(),
          ]),
        ),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => (this.busy = false)),
      )
      .subscribe({
        next: (lists) =>
          (this.message =
            'All ' +
            lists.length +
            ' requests succeeded. Check Network for one refresh request.'),
        error: () => (this.error = 'Request or refresh failed.'),
      });
  }

  refreshToken(): void {
    if (this.busy) return;
    this.busy = true;
    this.message = '';
    this.error = '';
    this.auth
      .refreshAccessToken()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => (this.busy = false)),
      )
      .subscribe({
        next: () => (this.message = 'Access token refreshed.'),
        error: () => {
          this.error = 'Refresh failed. Return to login.';
          if (!this.auth.getCurrentUser())
            void this.router.navigate(['/login']);
        },
      });
  }

  checkExpiry(): void {
    this.message =
      'Access expired: ' +
      this.auth.isAccessTokenExpired() +
      '; refresh expired: ' +
      this.auth.isRefreshTokenExpired();
  }
}
