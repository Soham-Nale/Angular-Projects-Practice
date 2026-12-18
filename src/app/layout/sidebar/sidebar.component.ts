import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss'
})
export class SidebarComponent {
  menuItems = [
        {
            label: 'Dashboard',
            route: '/admin/dashboard',
            icon: 'bi-speedometer2'
        },
        {
            label: 'Employees',
            route: '/admin/employees',
            icon: 'bi-people'
        },
        {
            label: 'Departments',
            route: '/admin/departments',
            icon: 'bi-building'
        },
        {
            label: 'Profile',
            route: '/admin/profile',
            icon: 'bi-person'
        }
    ];
}
