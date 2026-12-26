import { User } from '@meu-projeto/auth';
import { ConflictError } from '@meu-projeto/shared';
import { Test, type TestingModule } from '@nestjs/testing';
import { all } from '@prisma/orm-postgres/orm-client';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { PrismaUserRepository } from './prisma-user.repository.js';

describe('PrismaUserRepository', () => {
  let moduleRef: TestingModule;
  let users: PrismaUserRepository;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [PrismaModule],
      providers: [PrismaUserRepository],
    }).compile();
    users = moduleRef.get(PrismaUserRepository);
  });
  beforeEach(async () => {
    await moduleRef
      .get(PrismaService)
      .db.orm.public.User.where(all())
      .deleteAll();
  });
  afterAll(() => moduleRef.get(PrismaService).onApplicationShutdown());

  const newUser = () =>
    new User({
      name: 'Ana Souza',
      email: 'ana@exemplo.com',
      passwordHash: 'hash',
    });

  it('devolve o usuário como foi gravado, com todos os campos', async () => {
    const user = newUser();
    await users.create(user);

    expect(await users.findByEmail(user.email)).toEqual(user);
    expect(await users.findById(user.id)).toEqual(user);
  });

  it('devolve null quando não encontra', async () => {
    expect(await users.findByEmail('ninguem@exemplo.com')).toBeNull();
    expect(await users.findById(newUser().id)).toBeNull();
  });

  it('recusa e-mail repetido, mesmo com gravações ao mesmo tempo', async () => {
    const results = await Promise.allSettled([
      users.create(newUser()),
      users.create(newUser()),
    ]);

    const errors = results
      .filter((r) => r.status === 'rejected')
      .map((r) => r.reason as unknown);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toBeInstanceOf(ConflictError);
    expect(errors[0]).toHaveProperty('message', 'user.email.already.in.use');
  });

  it('não confunde id repetido com e-mail repetido', async () => {
    const user = newUser();
    await users.create(user);

    const error = await users
      .create(user.clone({ email: 'outra@exemplo.com' }))
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(ConflictError);
  });
});
