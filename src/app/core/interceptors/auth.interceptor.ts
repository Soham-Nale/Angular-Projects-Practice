import { HttpErrorResponse, HttpEventType, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, pipe, switchMap, tap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { TokenRefreshService } from '../services/token-refresh.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
    const authService = inject(AuthService);
    const refreshService = inject(TokenRefreshService);
    const apiUrl = 'http://localhost:3000/api/';
    // 1. Exclude external and authentication APIs
    if ( !req.url.startsWith(apiUrl) || req.url.startsWith(`${apiUrl}auth/`) ) {
      return next(req);
    }
    // 2. Hold completely new requests during refresh
    if (refreshService.refreshing) {
      console.log('[HOLD NEW REQUEST]', req.url);
      return refreshService.waitForToken().pipe(
        switchMap(newToken => {
          return next(
            addToken(req, newToken)
          );
        })
      );
    }
    // 3. Retrieve current access token
    const token = authService.getAccessToken();
    const authRequest = token ? addToken(req, token) : req;
    // 4. Execute original request
    return next(authRequest).pipe(
      catchError((error: HttpErrorResponse) => {
        // Handle only 401 errors
        if (error.status !== 401) {
          return throwError(() => error);
        }
        console.log('[401 DETECTED]', req.url);
        const latestToken = authService.getAccessToken();
        // Session was already cleared
        if (!latestToken) {
          return throwError(() => error);
        }

        // 5. Handle a delayed 401 from an old token
        if ( !refreshService.refreshing && latestToken !== token ) {
          console.log('[USE UPDATED TOKEN]', req.url);
          return next(
            addToken(req, latestToken)
          );
        }

        // 6. Start refresh or wait for existing refresh
        return refreshService.refreshOrWait().pipe(
          switchMap(newToken => {
            console.log('[RETRY]', req.url);
            return next( addToken(req, newToken) );
          })
        );
      })
    );
  };

function addToken( req: HttpRequest<unknown>, token: string ): HttpRequest<unknown> {
  return req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`
    }
  });

}
