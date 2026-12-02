import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { DomainError } from '../../domain/errors';
import { AuthUser } from '../auth-user';

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthUser => {
    const { user } = context.switchToHttp().getRequest<{ user?: AuthUser }>();
    if (!user) {
      throw new DomainError('UNAUTHORIZED', 'Yêu cầu xác thực.');
    }
    return { id: user.id, role: user.role };
  },
);
