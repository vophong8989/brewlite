import { Role } from '../domain/constants';

export interface AuthUser {
  id: string;
  role: Role;
}

export interface PublicUser extends AuthUser {
  email: string;
  name: string;
}

export interface LoginResponse {
  accessToken: string;
  user: PublicUser;
}
