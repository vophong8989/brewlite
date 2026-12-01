import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

const input = {
  email: '  USER@EXAMPLE.COM ',
  password: 'LocalPassword1',
  name: ' User ',
};
const publicUser = {
  id: 'user-1',
  email: 'user@example.com',
  name: 'User',
  role: 'CUSTOMER',
} as const;
const invalid = {
  code: 'INVALID_CREDENTIALS',
  message: 'Email hoặc mật khẩu không đúng.',
};

describe('AuthService', () => {
  const prisma = { user: { findUnique: jest.fn(), create: jest.fn() } };
  const jwt = { signAsync: jest.fn() };
  const service = new AuthService(
    prisma as unknown as PrismaService,
    jwt as unknown as JwtService,
  );
  let passwordHash: string;

  beforeAll(async () => {
    passwordHash = await bcrypt.hash(input.password, 10);
  });

  beforeEach(() => {
    jest.resetAllMocks();
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue(publicUser);
    jwt.signAsync.mockResolvedValue('test-token');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('API-T40 registers CUSTOMER with normalized email and bcrypt hash', async () => {
    const result = await service.register(input);
    expect(result).toEqual(publicUser);
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: publicUser.email },
      select: { id: true },
    });
    const { data, select } = prisma.user.create.mock.calls[0][0];
    expect(data).toEqual({
      email: publicUser.email,
      name: 'User',
      passwordHash: expect.any(String),
      role: 'CUSTOMER',
    });
    expect(data.passwordHash).not.toBe(input.password);
    expect(bcrypt.getRounds(data.passwordHash)).toBe(10);
    expect(await bcrypt.compare(input.password, data.passwordHash)).toBe(true);
    expect(select).not.toHaveProperty('passwordHash');
  });

  it('API-T41 rejects a duplicate email regardless of case', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'existing' });
    await expect(service.register(input)).rejects.toMatchObject({
      code: 'EMAIL_TAKEN',
    });
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it.each([{ target: ['email'] }, { target: 'User_email_key' }])(
    'API-T41 maps a concurrent email unique violation (%j)',
    async ({ target }) => {
      prisma.user.create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('unique violation', {
          code: 'P2002',
          clientVersion: '5.22.0',
          meta: { target },
        }),
      );
      await expect(service.register(input)).rejects.toMatchObject({
        code: 'EMAIL_TAKEN',
      });
    },
  );

  it('API-T41 does not mask a non-email unique violation', async () => {
    const error = new Prisma.PrismaClientKnownRequestError('unique violation', {
      code: 'P2002',
      clientVersion: '5.22.0',
      meta: { target: 'User_id_key' },
    });
    prisma.user.create.mockRejectedValue(error);
    await expect(service.register(input)).rejects.toBe(error);
  });

  it('API-T43 searches wildcard-like email characters literally', async () => {
    await expect(
      service.login({ ...input, email: 'JOHN_%DOE@EXAMPLE.COM' }),
    ).rejects.toMatchObject(invalid);
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: 'john_%doe@example.com' },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        passwordHash: true,
      },
    });
    expect(jwt.signAsync).not.toHaveBeenCalled();
  });

  it('API-T42 signs only sub and role and returns public user fields', async () => {
    prisma.user.findUnique.mockResolvedValue({ ...publicUser, passwordHash });
    await expect(service.login(input)).resolves.toEqual({
      accessToken: 'test-token',
      user: publicUser,
    });
    expect(jwt.signAsync).toHaveBeenCalledWith({
      sub: publicUser.id,
      role: publicUser.role,
    });
  });

  it('API-T43 rejects wrong password with the shared error', async () => {
    prisma.user.findUnique.mockResolvedValue({ ...publicUser, passwordHash });
    await expect(
      service.login({ ...input, password: 'WrongPassword1' }),
    ).rejects.toMatchObject(invalid);
    expect(jwt.signAsync).not.toHaveBeenCalled();
  });

  it('API-T43 compares a dummy bcrypt hash even when email is absent', async () => {
    const compare = jest.spyOn(bcrypt, 'compare');
    await expect(service.login(input)).rejects.toMatchObject(invalid);
    expect(compare).toHaveBeenCalledWith(
      input.password,
      expect.stringMatching(/^\$2[aby]\$10\$/),
    );
    expect(jwt.signAsync).not.toHaveBeenCalled();
  });

  it('API-T43 does not authenticate truncated overlong bcrypt input', async () => {
    const compare = jest.spyOn(bcrypt, 'compare');
    await expect(
      service.login({ ...input, password: 'a'.repeat(73) }),
    ).rejects.toMatchObject(invalid);
    expect(compare).toHaveBeenCalled();
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
    expect(jwt.signAsync).not.toHaveBeenCalled();
  });
});
