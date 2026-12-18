import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class ApiService {

  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:3000/api';

  getUsers() {
    return this.http.get(`${this.apiUrl}/users`);
  }
  getProducts() {
    return this.http.get(`${this.apiUrl}/products`);
  }

  getOrders() {
    return this.http.get(`${this.apiUrl}/orders`);
  }

  getProfile() {
    return this.http.get(`${this.apiUrl}/profile`);
  }

  getNotifications() {
    return this.http.get(`${this.apiUrl}/notifications`);
  }
}