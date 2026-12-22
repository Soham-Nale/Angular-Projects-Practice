import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {
  BehaviorSubject,
  Observable,
  catchError,
  distinctUntilChanged,
  finalize,
  map,
  shareReplay,
  throwError,
  tap,
} from 'rxjs';
import { AuthSession } from '../models/auth-session';
import { User } from '../models/user';
import { AuthStorageService } from './auth-storage.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly storage = inject(AuthStorageService);
  private readonly sessionSubject = new BehaviorSubject<AuthSession | null>(
    null,
  );
  private readonly refreshingSubject = new BehaviorSubject(false);
  private refreshInFlight$: Observable<string> | null = null;
  private generation = 0;

  readonly session$ = this.sessionSubject.asObservable();
  readonly currentUser$ = this.session$.pipe(
    map((s) => s?.user ?? null),
    distinctUntilChanged(),
  );
  readonly isLoggedIn$ = this.session$.pipe(
    map((s) => !!s),
    distinctUntilChanged(),
  );
  readonly refreshing$ = this.refreshingSubject.asObservable();

  constructor() {
    this.restoreSession();
  }

  private setSession(session: AuthSession): void {
    this.storage.saveSession(session);
    this.sessionSubject.next(session);
  }

  private restoreSession(): void {
    const session = this.storage.getSession();
    if (session && session.refreshTokenExpiresAt > Date.now()) {
      this.sessionSubject.next(session);
    } else {
      this.storage.clearSession();
    }
    // The first protected request refreshes an expired access token.
  }

  login(email: string, password: string): Observable<AuthSession> {
    this.clearSession();
    const generation = this.generation;
    return this.http
      .post<AuthSession>('/api/auth/login', { email, password })
      .pipe(
        tap((session) => {
          if (this.generation !== generation)
            throw new Error('Login superseded');
          this.setSession(session);
        }),
      );
  }

  getGeneration(): number {
    return this.generation;
  }
  getAccessToken(): string | null {
    return this.sessionSubject.value?.accessToken ?? null;
  }
  getRefreshToken(): string | null {
    return this.sessionSubject.value?.refreshToken ?? null;
  }
  getCurrentUser(): User | null {
    return this.sessionSubject.value?.user ?? null;
  }
  isLoggedIn(): boolean {
    return !!this.sessionSubject.value && !this.isRefreshTokenExpired();
  }
  isAccessTokenExpired(): boolean {
    return (
      !this.sessionSubject.value ||
      this.sessionSubject.value.accessTokenExpiresAt <= Date.now()
    );
  }
  isRefreshTokenExpired(): boolean {
    return (
      !this.sessionSubject.value ||
      this.sessionSubject.value.refreshTokenExpiresAt <= Date.now()
    );
  }

  getPendingRefresh(): Observable<string> | null {
    return this.refreshInFlight$;
  }

  // One refresh request for all concurrent callers. Replay its result to waiters.
  refreshAccessToken(): Observable<string> {
    if (this.refreshInFlight$) return this.refreshInFlight$;
    const refreshToken = this.getRefreshToken();
    if (!refreshToken || this.isRefreshTokenExpired()) {
      this.clearSession();
      return throwError(() => new Error('Session expired'));
    }

    const generation = this.generation;
    const request$ = this.http
      .post<AuthSession>('/api/auth/refresh', { refreshToken })
      .pipe(
        map((session) => {
          if (generation !== this.generation)
            throw new Error('Session changed during refresh');
          this.setSession(session);
          return session.accessToken;
        }),
        catchError((error) => {
          if (generation === this.generation) this.clearSession();
          return throwError(() => error);
        }),
        finalize(() => {
          if (this.refreshInFlight$ === request$) {
            this.refreshInFlight$ = null;
            this.refreshingSubject.next(false);
          }
        }),
        shareReplay({ bufferSize: 1, refCount: false }),
      );

    this.refreshInFlight$ = request$;
    this.refreshingSubject.next(true);
    return request$;
  }

  clearSession(): void {
    ++this.generation;
    this.refreshInFlight$ = null;
    this.refreshingSubject.next(false);
    this.storage.clearSession();
    this.sessionSubject.next(null);
  }

  logout(): void {
    const refreshToken = this.getRefreshToken();
    this.clearSession();
    if (refreshToken) {
      // Best-effort revocation; local logout must not wait for the server.
      this.http
        .post('/api/auth/logout', { refreshToken })
        .subscribe({ error: () => {} });
    }
  }
}
