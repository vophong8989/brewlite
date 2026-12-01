import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { DomainError } from '../domain/errors';
import {
  normalizeEmail,
  validateName,
  validatePassword,
} from '../domain/validation';
import { PrismaService } from '../prisma/prisma.service';
import { LoginResponse, PublicUser } from './auth-user';
import { LoginDto, RegisterDto } from './dto/auth.dto';

const PUBLIC_USER_SELECT = {
  id: true,
  email: true,
  name: true,
  role: true,
} as const;

const BCRYPT_COST = 10;
// Băm giả cost 10, không thuộc bất kỳ tài khoản nào.
const DUMMY_HASH =
  '$2b$10$CCWnO8N.VQoQ1NSTUaBwWuyfUB08dBTQB8XMFUp6zy4VySwqenSUu';

function emailTaken(): DomainError {
  return new DomainError('EMAIL_TAKEN', 'Email đã được sử dụng.');
}

function invalidCredentials(): DomainError {
  return new DomainError(
    'INVALID_CREDENTIALS',
    'Email hoặc mật khẩu không đúng.',
  );
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<PublicUser> {
    const email = normalizeEmail(dto.email);
    const name = validateName(dto.name);
    const password = validatePassword(dto.password);
    const existing = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existing) {
      throw emailTaken();
    }
    const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
    try {
      const user = await this.prisma.user.create({
        data: { email, name, passwordHash, role: 'CUSTOMER' },
        select: PUBLIC_USER_SELECT,
      });
      return {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const target = error.meta?.target;
        const isEmailTarget =
          (Array.isArray(target) && target.includes('email')) ||
          (typeof target === 'string' &&
            /(?:^|[^a-z0-9])email(?:$|[^a-z0-9])/i.test(target));
        if (isEmailTarget) {
          throw emailTaken();
        }
      }
      throw error;
    }
  }

  async login(dto: LoginDto): Promise<LoginResponse> {
    let email: string;
    try {
      email = normalizeEmail(dto.email);
    } catch (error) {
      if (!(error instanceof DomainError)) {
        throw error;
      }
      await bcrypt.compare('invalid-login-input', DUMMY_HASH);
      throw invalidCredentials();
    }
    // Không kiểm tra độ mạnh lúc login; tài khoản seed có thể dùng mật khẩu cũ.
    if (dto.password.length === 0 || Buffer.byteLength(dto.password) > 72) {
      await bcrypt.compare('invalid-login-input', DUMMY_HASH);
      throw invalidCredentials();
    }
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { ...PUBLIC_USER_SELECT, passwordHash: true },
    });
    const matches = await bcrypt.compare(
      dto.password,
      user?.passwordHash ?? DUMMY_HASH,
    );
    if (!user || !matches) {
      throw invalidCredentials();
    }
    const accessToken = await this.jwt.signAsync({
      sub: user.id,
      role: user.role,
    });
    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    };
  }
}
