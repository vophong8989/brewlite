import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { DomainError } from '../domain/errors';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser } from './auth-user';
import { requireJwtSecret } from './jwt-config';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: requireJwtSecret(config),
      ignoreExpiration: false,
      algorithms: ['HS256'],
    });
  }

  async validate(payload: unknown): Promise<AuthUser> {
    if (!payload || typeof payload !== 'object') {
      throw new DomainError('UNAUTHORIZED', 'Token không hợp lệ.');
    }
    const { sub, exp } = payload as { sub?: unknown; exp?: unknown };
    if (
      typeof sub !== 'string' ||
      !sub.trim() ||
      typeof exp !== 'number' ||
      !Number.isFinite(exp) ||
      exp <= 0
    ) {
      throw new DomainError('UNAUTHORIZED', 'Token không hợp lệ.');
    }
    // Role hiện tại từ DB là nguồn quyết định, không tin role cũ trong token.
    const user = await this.prisma.user.findUnique({
      where: { id: sub },
      select: { id: true, role: true },
    });
    if (!user) {
      throw new DomainError('UNAUTHORIZED', 'Token không hợp lệ.');
    }
    return { id: user.id, role: user.role };
  }
}
