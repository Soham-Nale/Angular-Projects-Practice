import { Injectable, inject } from '@angular/core';

import {
  BehaviorSubject,
  Observable,
  filter,
  take,
  switchMap,
  of,
  throwError,
  timeout
} from 'rxjs';

import { AuthService } from './auth.service';

type RefreshState = { status: 'idle' } | { status: 'pending' } | { status: 'success'; token: string } | { status: 'failed'; error: unknown };

@Injectable({
  providedIn: 'root'
})
export class TokenRefreshService {

  private authService = inject(AuthService);

  private isRefreshing = false;

  private refreshState$ = new BehaviorSubject<RefreshState>({
      status: 'idle'
    });

  get refreshing(): boolean {
    return this.isRefreshing;
  }

  refreshOrWait(): Observable<string> {
    // If refresh is already running, wait
    if (this.isRefreshing) {
      console.log('[WAIT] Refresh already running');
      return this.waitForToken();
    }

    // Prevent refreshing after session is cleared
    if (!this.authService.getAccessToken()) {
      return throwError(
        () => new Error('No active session')
      );
    }

    // Lock the refresh operation
    this.isRefreshing = true;
    this.refreshState$.next({
      status: 'pending'
    });
    console.log('[REFRESH] Starting refresh API');
    // Start one shared refresh operation
    this.authService.refreshToken()
      .pipe(
        timeout(10000)
      )
      .subscribe({
        next: response => {
          this.isRefreshing = false;
          console.log('[REFRESH] Successful');
          // Notify all waiting requests
          this.refreshState$.next({
            status: 'success',
            token: response.accessToken
          });
        },
        error: error => {
          this.isRefreshing = false;
          console.log('[REFRESH] Failed');
          // Clear session and navigate to login
          this.authService.clearSession();
          // Notify all waiting requests
          this.refreshState$.next({
            status: 'failed',
            error
          });
        }
      });
    return this.waitForToken();
  }

  waitForToken(): Observable<string> {
    return this.refreshState$.pipe(
      filter( state => state.status === 'success' || state.status === 'failed' ),
      take(1),
      switchMap(state => {
        if (state.status === 'success') {
          return of(state.token);
        }
        if (state.status === 'failed') {
          return throwError(
            () => state.error
          );
        }

        return throwError(
          () => new Error('Unexpected refresh state')
        );
      })
    );
  }
}