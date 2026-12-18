import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs';

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
}

interface LoginResponse {
  accessToken: string;
  user: User;
}

interface RefreshResponse {
  accessToken: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private http = inject(HttpClient);

  private router = inject(Router);

  private apiUrl = 'http://localhost:3000/api/auth';

  private accessToken: string | null = null;

  currentUser = signal<User | null>(null);

  login(email: string, password: string) {
    
    const payLoad:object = {email, password};
    return this.http.post<LoginResponse>(`${this.apiUrl}/login `, payLoad, {withCredentials: true}).pipe(
      tap((response)=>{
        this.setAccessToken(response.accessToken);
        this.currentUser.set(response.user);
      })
    )
  }

  getAccessToken(): string | null {
    return this.accessToken;
  }

  setAccessToken(token: string): void {
    this.accessToken = token;
  }

  refreshToken() {
    return this.http.post<RefreshResponse>(
      `${this.apiUrl}/refresh`,
      {},
      { withCredentials: true }
    ).pipe(
      tap(response => {
        this.setAccessToken(response.accessToken);
      })
    );
  }

  clearSession(): void {
    this.accessToken = null;
    this.currentUser.set(null);
    this.router.navigate(['/login']);
  }

  logout() {
    return this.http.post(
      `${this.apiUrl}/logout`,
      {},
      { withCredentials: true }
    );

  }

}