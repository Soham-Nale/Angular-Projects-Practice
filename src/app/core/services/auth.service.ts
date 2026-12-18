import {
  Injectable,
  signal,
  computed
} from '@angular/core';

import {
  Observable,
  of,
  delay,
  map,
  tap
} from 'rxjs';

import {
  User,
  LoginCredentials
} from '../models/user.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private readonly SESSION_KEY = 'employee_admin_session';

  private readonly userState =
    signal<User | null>(this.restoreSession());

  readonly currentUser =
    this.userState.asReadonly();

  readonly isAuthenticated = computed(() =>
    this.currentUser() !== null
  );

  readonly userRole = computed(() =>
    this.currentUser()?.role ?? null
  );

  private readonly mockUsers = [
    {
      id: 1,
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'Admin@123',
      role: 'admin'
    },
    {
      id: 2,
      name: 'Manager User',
      email: 'manager@example.com',
      password: 'Manager@123',
      role: 'manager'
    },
    {
      id: 3,
      name: 'Employee User',
      email: 'employee@example.com',
      password: 'Employee@123',
      role: 'employee'
    }
  ] as const;

  login(credentials: LoginCredentials): Observable<User> {

    return of(credentials).pipe(

      delay(1000),

      map(({ email, password }) => {

        const matchedUser = this.mockUsers.find(
          user =>
            user.email === email.toLowerCase().trim() &&
            user.password === password
        );

        if (!matchedUser) {
          throw new Error('Invalid email or password');
        }

        const user: User = {
          id: matchedUser.id,
          name: matchedUser.name,
          email: matchedUser.email,
          role: matchedUser.role
        };

        return user;
      }),

      tap(user => {

        sessionStorage.setItem(
          this.SESSION_KEY,
          JSON.stringify(user)
        );

        this.userState.set(user);

      })

    );
  }

  logout(): void {

    sessionStorage.removeItem(this.SESSION_KEY);

    this.userState.set(null);
  }

  private restoreSession(): User | null {

    try {

      const session =
        sessionStorage.getItem(this.SESSION_KEY);

      if (!session) {
        return null;
      }

      const user = JSON.parse(session) as User;

      if (
        !user ||
        typeof user.id !== 'number' ||
        typeof user.name !== 'string' ||
        typeof user.email !== 'string' ||
        !['admin', 'manager', 'employee'].includes(user.role)
      ) {
        sessionStorage.removeItem(this.SESSION_KEY);
        return null;
      }

      return user;

    } catch {

      sessionStorage.removeItem(this.SESSION_KEY);

      return null;
    }
  }
}