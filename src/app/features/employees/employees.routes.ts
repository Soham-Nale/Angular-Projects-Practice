import { Routes } from '@angular/router';
import { roleGuard } from '../../core/guards/role.guard';
import { unsavedChangesGuard } from '../../core/guards/unsaved-changes.guard';

export const EMPLOYEE_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./employees.component').then((m) => m.EmployeesComponent),
  },
  {
    path: 'add',
    canActivate: [roleGuard],
    canDeactivate: [unsavedChangesGuard],
    data: { roles: ['admin'] },
    loadComponent: () =>
      import('./add-employee/add-employee.component').then(
        (m) => m.AddEmployeeComponent,
      ),
  },
  {
    path: 'edit/:id',
    canActivate: [roleGuard],
    canDeactivate: [unsavedChangesGuard],
    data: { roles: ['admin'] },
    loadComponent: () =>
      import('./edit-employee/edit-employee.component').then(
        (m) => m.EditEmployeeComponent,
      ),
  },
  {
    path: 'details/:id',
    loadComponent: () =>
      import('./employee-details/employee-details.component').then(
        (m) => m.EmployeeDetailsComponent,
      ),
  },
];
