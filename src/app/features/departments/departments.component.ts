import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { map } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EmployeeService } from '../../core/services/employee.service';
@Component({
  selector: 'app-departments',
  standalone: true,
  imports: [AsyncPipe],
  templateUrl: './departments.component.html',
})
export class DepartmentsComponent implements OnInit {
  private service = inject(EmployeeService);
  private destroyRef = inject(DestroyRef);
  error = '';
  departments$ = this.service.employees$.pipe(
    map((employees) => {
      const counts = new Map<string, number>();
      for (const e of employees)
        counts.set(e.department, (counts.get(e.department) ?? 0) + 1);
      return Array.from(counts, ([name, count]) => ({ name, count }));
    }),
  );
  ngOnInit(): void {
    this.service
      .loadEmployees()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ error: () => (this.error = 'Could not load departments.') });
  }
}
