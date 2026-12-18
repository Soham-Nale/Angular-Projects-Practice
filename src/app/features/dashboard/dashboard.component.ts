import { Component, inject } from '@angular/core';

import { ApiService } from '../../core/services/api.service';

import { AuthService } from '../../core/services/auth.service';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent {

   private apiService = inject(ApiService);

  authService = inject(AuthService);

  logs: string[] = [];

  getUsers(): void {
    this.executeRequest( 'Users', this.apiService.getUsers() );
  }

  callMultipleApis(): void {
    this.logs = [];
    this.executeRequest('Users', this.apiService.getUsers() );
    this.executeRequest( 'Products', this.apiService.getProducts() );
    this.executeRequest( 'Orders', this.apiService.getOrders() );
    this.executeRequest( 'Profile', this.apiService.getProfile() );
    this.executeRequest( 'Notifications', this.apiService.getNotifications() );
    
  }

  private executeRequest( name: string, request$: Observable<unknown> ): void {
    this.logs.push(`${name}: Request started`);
    request$.subscribe({
      next: response => {
        this.logs.push(`${name}: Success`);
        console.log(name, response);
      },
      error: error => {
        this.logs.push( `${name}: Failed (${error.status})` );
      }
    });
  }

  clearLogs(): void {
    this.logs = [];
  }

  logout(): void {
    this.authService.logout().subscribe({
      next: () => {
        this.authService.clearSession();
      },
      error: () => {
        this.authService.clearSession();
      }
    });
  }
}