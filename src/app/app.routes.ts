import { Routes } from '@angular/router';
import { LoginComponent } from './features/auth/login/login.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { AdminLayoutComponent } from './layout/admin-layout/admin-layout.component';
import { DepartmentsComponent } from './features/departments/departments.component';
import { EmployeesComponent } from './features/employees/employees.component';
import { ProfileComponent } from './features/profile/profile.component';
import { authGuard } from './core/guards/auth.guard';
import { authChildGuard } from './core/guards/auth-child.guard';
import { guestGuard } from './core/guards/guest.guard';

export const routes: Routes = [
    {
        path:"",
        redirectTo: "login", // which route to redirect in this case, so we redirected to login route
        pathMatch: "full"
    },
    {
        path:"login",
        canActivate: [guestGuard],
        loadComponent:() => import(`./features/auth/login/login.component`).then( m => m.LoginComponent)
    },
     {
        path: 'admin',
        canActivate: [authGuard],
        canActivateChild: [authChildGuard],
        loadComponent: () =>
            import('./layout/admin-layout/admin-layout.component')
                .then(m => m.AdminLayoutComponent),

        children: [

            {
                path: '',
                redirectTo: 'dashboard',
                pathMatch: 'full'
            },

            {
                path: 'dashboard',

                loadComponent: () =>
                    import('./features/dashboard/dashboard.component')
                        .then(m => m.DashboardComponent)
            },

            {
                path: 'employees',

                loadComponent: () =>
                    import('./features/employees/employees.component')
                        .then(m => m.EmployeesComponent)
            },

            {
                path: 'departments',

                loadComponent: () =>
                    import('./features/departments/departments.component')
                        .then(m => m.DepartmentsComponent)
            },

            {
                path: 'profile',

                loadComponent: () =>
                    import('./features/profile/profile.component')
                        .then(m => m.ProfileComponent)
            }

        ]
    },
    {
        path:"**", // whildcard route for unmatched URLs
        component: LoginComponent
    }
];
