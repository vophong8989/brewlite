import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { DomainError } from '../../domain/errors';
import { AuthUser } from '../auth-user';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<TUser = AuthUser>(
    err: unknown,
    user: TUser | false | null | undefined,
  ): TUser {
    if (err) {
      throw err;
    }
    if (!user) {
      throw new DomainError('UNAUTHORIZED', 'Token thiếu hoặc không hợp lệ.');
    }
    return user;
  }
}
