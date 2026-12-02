import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { JwtStrategy } from './jwt.strategy';

const exp = Math.floor(Date.now() / 1000) + 3600;
const config = {
  get: (key: string) => (key === 'JWT_SECRET' ? 'test-secret' : undefined),
} as unknown as ConfigService;

describe('API-T54 JWT strategy payload and database role', () => {
  const prisma = { user: { findUnique: jest.fn() } };
  const strategy = new JwtStrategy(config, prisma as unknown as PrismaService);

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it.each([
    null,
    {},
    { exp },
    { sub: 123, exp },
    { sub: ' ', exp },
    { sub: 'user-1' },
    { sub: 'user-1', exp: '3600' },
    { sub: 'user-1', exp: NaN },
    { sub: 'user-1', exp: 0 },
  ])('rejects invalid payload %j before lookup', async (payload) => {
    await expect(strategy.validate(payload)).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
    });
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it('rejects a deleted user', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(
      strategy.validate({ sub: 'user-1', exp }),
    ).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
    });
  });

  it('keeps the database role rather than trusting a claim', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      role: 'CUSTOMER',
    });
    await expect(
      strategy.validate({ sub: 'user-1', role: 'MANAGER', exp }),
    ).resolves.toEqual({ id: 'user-1', role: 'CUSTOMER' });
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      select: { id: true, role: true },
    });
  });

  it('propagates database errors for a generic 500 response', async () => {
    const error = new Error('private database detail');
    prisma.user.findUnique.mockRejectedValue(error);
    await expect(strategy.validate({ sub: 'user-1', exp })).rejects.toBe(error);
  });
});
