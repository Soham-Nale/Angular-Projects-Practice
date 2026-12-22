import { Component, DestroyRef, inject } from '@angular/core';
import { JsonPipe } from '@angular/common';
import {
  FormBuilder,
  FormControl,
  FormRecord,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { debounceTime, distinctUntilChanged, finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EmployeeService } from '../../../core/services/employee.service';
import { CanLeavePage } from '../../../core/guards/unsaved-changes.guard';
import { employeeNameValidator } from '../../../shared/validators/employee-name.validator';

@Component({
  selector: 'app-add-employee',
  standalone: true,
  imports: [ReactiveFormsModule, JsonPipe],
  templateUrl: './add-employee.component.html',
})
export class AddEmployeeComponent implements CanLeavePage {
  private fb = inject(FormBuilder);
  private employeeService = inject(EmployeeService);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);
  departments = ['Engineering', 'HR', 'Finance', 'Marketing'];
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

  dynamicFields = ['location', 'designation', 'employeeCode'];
  dynamicForm = new FormRecord<FormControl<string>>({});
  loading = false;
  error = '';

  constructor() {
    for (const field of this.dynamicFields) {
      this.dynamicForm.addControl(field, this.fb.nonNullable.control(''));
    }
    this.employeeForm.controls.name.valueChanges
      .pipe(debounceTime(500), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((value) => console.log('Name changed:', value));
    this.employeeForm.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((value) => console.log('Form changed:', value));
    this.employeeForm.statusChanges
      .pipe(takeUntilDestroyed())
      .subscribe((status) => console.log('Form status:', status));
  }

  get skills() {
    return this.employeeForm.controls.skills;
  }
  addSkill(): void {
    this.skills.push(this.fb.nonNullable.control('', Validators.required));
    this.skills.markAsDirty();
  }
  removeSkill(index: number): void {
    this.skills.removeAt(index);
    this.skills.markAsDirty();
  }
  setEmployee(): void {
    this.skills.clear();
    this.addSkill();
    this.addSkill();
    this.employeeForm.setValue({
      name: 'Rahul Sharma',
      email: 'rahul@example.com',
      department: 'Engineering',
      salary: 50000,
      isActive: true,
      skills: ['Angular', 'JavaScript'],
    });
    this.employeeForm.markAsDirty();
  }
  updateEmployee(): void {
    this.employeeForm.patchValue({ department: 'Finance', salary: 60000 });
    this.employeeForm.markAsDirty();
  }
  resetEmployee(): void {
    this.skills.clear();
    this.employeeForm.reset();
    this.dynamicForm.reset();
  }

  onSubmit(): void {
    if (this.loading) return;
    if (this.employeeForm.invalid || this.dynamicForm.invalid) {
      this.employeeForm.markAllAsTouched();
      this.dynamicForm.markAllAsTouched();
      return;
    }
    this.error = '';
    this.loading = true;
    const employee = {
      ...this.employeeForm.getRawValue(),
      attributes: this.dynamicForm.getRawValue(),
    };
    this.employeeService
      .addEmployee(employee)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => (this.loading = false)),
      )
      .subscribe({
        next: () => {
          this.employeeForm.markAsPristine();
          this.dynamicForm.markAsPristine();
          void this.router.navigate(['/admin/employees']);
        },
        error: () => (this.error = 'Could not save employee.'),
      });
  }

  canDeactivate(): boolean {
    return (
      (!this.employeeForm.dirty && !this.dynamicForm.dirty) ||
      window.confirm('Discard unsaved changes?')
    );
  }
}
