import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable, Subject, tap } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from './auth.service';
import { Employee, EmployeeInput } from '../models/employee';

@Injectable({ providedIn: 'root' })
export class EmployeeService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/employees';
  private readonly employeesSubject = new BehaviorSubject<Employee[]>([]);
  private readonly employeeCreatedSubject = new Subject<Employee>();
  readonly employees$ = this.employeesSubject.asObservable();
  readonly employeeCreated$ = this.employeeCreatedSubject.asObservable();

  constructor() {
    inject(AuthService)
      .currentUser$.pipe(takeUntilDestroyed())
      .subscribe((user) => {
        if (!user) this.clearEmployees();
      });
  }

  // HTTP GET returns a cold observable; the subscriber starts the request.
  loadEmployees(): Observable<Employee[]> {
    return this.http
      .get<Employee[]>(this.base)
      .pipe(tap((employees) => this.employeesSubject.next(employees)));
  }

  // HttpParams example. Phase 9 will add reactive search.
  getByDepartment(department: string): Observable<Employee[]> {
    const params = new HttpParams().set('department', department);
    return this.http.get<Employee[]>(this.base, { params });
  }

  getEmployeeById(id: number): Observable<Employee> {
    return this.http.get<Employee>(this.base + '/' + id);
  }

  addEmployee(employee: EmployeeInput): Observable<Employee> {
    return this.http.post<Employee>(this.base, employee).pipe(
      tap((created) => {
        this.employeesSubject.next([...this.employeesSubject.value, created]);
        this.employeeCreatedSubject.next(created);
      }),
    );
  }

  updateEmployee(id: number, employee: EmployeeInput): Observable<Employee> {
    return this.http.put<Employee>(this.base + '/' + id, employee).pipe(
      tap((updated) => {
        this.replaceInState(updated);
      }),
    );
  }

  patchEmployee(
    id: number,
    changes: Partial<EmployeeInput>,
  ): Observable<Employee> {
    return this.http.patch<Employee>(this.base + '/' + id, changes).pipe(
      tap((updated) => {
        this.replaceInState(updated);
      }),
    );
  }

  deleteEmployee(id: number): Observable<void> {
    return this.http.delete<void>(this.base + '/' + id).pipe(
      tap(() => {
        this.employeesSubject.next(
          this.employeesSubject.value.filter((e) => e.id !== id),
        );
      }),
    );
  }

  clearEmployees(): void {
    this.employeesSubject.next([]);
  }

  private replaceInState(updated: Employee): void {
    this.employeesSubject.next(
      this.employeesSubject.value.map((e) =>
        e.id === updated.id ? updated : e,
      ),
    );
  }
}
