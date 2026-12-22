import { Injectable } from '@angular/core';
import { AuthSession } from '../models/auth-session';

@Injectable({ providedIn: 'root' })
export class AuthStorageService {
  private readonly key = 'employee_admin_session';

  saveSession(session: AuthSession): void {
    localStorage.setItem(this.key, JSON.stringify(session));
  }

  getSession(): AuthSession | null {
    try {
      const raw = localStorage.getItem(this.key);
      if (!raw) return null;
      const s = JSON.parse(raw) as AuthSession;
      if (s && s.user && ['admin', 'employee'].includes(s.user.role) &&
          typeof s.accessToken === 'string' && typeof s.refreshToken === 'string' &&
          Number.isFinite(s.accessTokenExpiresAt) && Number.isFinite(s.refreshTokenExpiresAt)) {
        return s;
      }
    } catch { /* malformed stored session */ }
    this.clearSession();
    return null;
  }

  clearSession(): void {
    localStorage.removeItem(this.key);
  }
}
