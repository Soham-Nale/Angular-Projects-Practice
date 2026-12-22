import { User } from './user';

export interface AuthSession {

  user: User;
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: number;
  refreshTokenExpiresAt: number;

}