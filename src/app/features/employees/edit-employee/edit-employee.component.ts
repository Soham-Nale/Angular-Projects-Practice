import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, finalize, map, switchMap } from 'rxjs';
import { EmployeeService } from '../../../core/services/employee.service';
import { CanLeavePage } from '../../../core/guards/unsaved-changes.guard';
import { employeeNameValidator } from '../../../shared/validators/employee-name.validator';
import { Employee } from '../../../core/models/employee';

@Component({
  selector: 'app-edit-employee',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './edit-employee.component.html',
})
export class EditEmployeeComponent implements OnInit, CanLeavePage {
  private fb = inject(FormBuilder);
  private service = inject(EmployeeService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  employeeId = 0;
  attributes: Record<string, string> = {};
  departments = ['Engineering', 'HR', 'Finance', 'Marketing'];
  loading = true;
  saving = false;
  error = '';
  employeeForm = this.fb.nonNullable.group({
    name: [
      '',
      [Validators.required, Validators.minLength(3), employeeNameValidator],
    ],
    email: ['', [Validators.required, Validators.email]],
    department: ['', Validators.required],
    salary: [0, [Validators.required, Validators.min(10000)]],
    isActive: [true],
    skills: this.fb.array<FormControl<string>>([]),
  });

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        map((params) => Number(params.get('id'))),
        switchMap((id) => {
          this.employeeId = id;
          this.loading = true;
          this.error = '';
          return this.service.getEmployeeById(id).pipe(
            catchError(() => {
              this.error = 'Employee not found.';
              return EMPTY;
            }),
            finalize(() => (this.loading = false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((employee) => this.populate(employee));
  }

  private populate(employee: Employee): void {
    const { id, attributes, skills, ...fields } = employee;
    this.attributes = attributes ?? {};
    this.skills.clear();
    for (const skill of skills)
      this.skills.push(this.fb.nonNullable.control(skill, Validators.required));
    this.employeeForm.setValue({ ...fields, skills });
    this.employeeForm.markAsPristine();
  }
  get skills() {
    return this.employeeForm.controls.skills;
  }
  addSkill(): void {
    this.skills.push(this.fb.nonNullable.control('', Validators.required));
    this.skills.markAsDirty();
  }
  removeSkill(i: number): void {
    this.skills.removeAt(i);
    this.skills.markAsDirty();
  }

  onSubmit(): void {
    if (this.loading || this.saving) return;
    if (this.employeeForm.invalid) {
      this.employeeForm.markAllAsTouched();
      return;
    }
    this.saving = true;
    this.service
      .updateEmployee(this.employeeId, {
        ...this.employeeForm.getRawValue(),
        attributes: this.attributes,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => (this.saving = false)),
      )
      .subscribe({
        next: () => {
          this.employeeForm.markAsPristine();
          void this.router.navigate(['/admin/employees']);
        },
        error: () => (this.error = 'Update failed.'),
      });
  }
  canDeactivate(): boolean {
    return (
      this.employeeForm.pristine || window.confirm('Discard unsaved changes?')
    );
  }
}
