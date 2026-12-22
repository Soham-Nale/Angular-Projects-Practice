import { inject } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  // Only attach credentials to our own API. Never intercept auth endpoints.
  if (!req.url.startsWith('/api/') || req.url.startsWith('/api/auth/')) {
    return next(req);
  }

  const auth = inject(AuthService);
  const router = inject(Router);
  const generation = auth.getGeneration();

  const redirectToLogin = (error: unknown) => {
    // A newer login/logout must not be overwritten by an older HTTP response.
    if (auth.getGeneration() === generation) auth.clearSession();
    if (!auth.getCurrentUser()) void router.navigate(['/login']);
    return throwError(() => error);
  };

  const send = (token: string | null) => {
    if (generation !== auth.getGeneration()) {
      return throwError(() => new Error('Session changed'));
    }
    return next(
      token
        ? req.clone({ setHeaders: { Authorization: 'Bearer ' + token } })
        : req,
    );
  };

  const sendAfterRefresh = (token: string) =>
    send(token).pipe(
      catchError((error) => {
        if (
          error instanceof HttpErrorResponse &&
          error.status === 401 &&
          generation === auth.getGeneration()
        )
          return redirectToLogin(error);
        return throwError(() => error);
      }),
    );

  const refreshAndRetry = () =>
    auth
      .refreshAccessToken()
      .pipe(catchError(redirectToLogin), switchMap(sendAfterRefresh));

  // While a refresh is already running, hold new requests instead of sending stale tokens.
  const waiting = auth.getPendingRefresh();
  if (waiting) {
    return waiting.pipe(
      catchError(redirectToLogin),
      switchMap(sendAfterRefresh),
    );
  }

  const token = auth.getAccessToken();

  // A 401 starts one shared refresh operation. Retry each original request once.
  return send(token).pipe(
    catchError((error) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
        return throwError(() => error); // 403, network errors and others are not token expiry
      }
      if (generation !== auth.getGeneration()) return throwError(() => error);

      const latest = auth.getAccessToken();
      // A delayed 401 may arrive after another request already refreshed the token.
      if (latest && latest !== token) return sendAfterRefresh(latest);

      return refreshAndRetry();
    }),
  );
};
