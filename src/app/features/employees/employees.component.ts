import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { Router } from '@angular/router';
import { finalize, map } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EmployeeService } from '../../core/services/employee.service';
import { AuthService } from '../../core/services/auth.service';
import { Employee } from '../../core/models/employee';

@Component({
  selector: 'app-employees', standalone: true, imports: [AsyncPipe],
  templateUrl: './employees.component.html'
})
export class EmployeesComponent implements OnInit {
  private employeeService = inject(EmployeeService);
  private auth = inject(AuthService);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  employees$ = this.employeeService.employees$;
  isAdmin$ = this.auth.currentUser$.pipe(map(user => user?.role === 'admin'));
  loading = false;
  saving = false;
  error = '';

  ngOnInit(): void { this.loadEmployees(); }

  loadEmployees(): void {
    if (this.loading) return;
    this.error = '';
    this.loading = true;
    this.employeeService.loadEmployees().pipe(
      takeUntilDestroyed(this.destroyRef), finalize(() => this.loading = false)
    ).subscribe({ error: () => this.error = 'Could not load employees.' });
  }

  addEmployee(): void { void this.router.navigate(['/admin/employees/add']); }
  editEmployee(id: number): void { void this.router.navigate(['/admin/employees/edit', id]); }
  viewEmployee(id: number): void { void this.router.navigate(['/admin/employees/details', id]); }

  deleteEmployee(id: number): void {
    if (!this.isAdmin() || this.saving || !window.confirm('Delete this employee?')) return;
    this.saving = true;
    this.employeeService.deleteEmployee(id).pipe(
      takeUntilDestroyed(this.destroyRef), finalize(() => this.saving = false)
    ).subscribe({ error: () => this.error = 'Delete failed.' });
  }

  toggleActive(employee: Employee): void {
    if (!this.isAdmin() || this.saving) return;
    this.saving = true;
    this.employeeService.patchEmployee(employee.id, { isActive: !employee.isActive }).pipe(
      takeUntilDestroyed(this.destroyRef), finalize(() => this.saving = false)
    ).subscribe({ error: () => this.error = 'Status update failed.' });
  }

  private isAdmin(): boolean { return this.auth.isLoggedIn() && this.auth.getCurrentUser()?.role === 'admin'; }
}
