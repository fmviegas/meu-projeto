import type { User, UserRepository } from '@meu-projeto/auth';
import type { INestApplication } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { PasswordHasher } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { DomainErrorFilter } from '../../common/domain-error.filter.js';
import { AuthModule } from './auth.module.js';
import { PrismaUserRepository } from './prisma-user.repository.js';

// Sem banco: o que depende dele está em test/auth.db-spec.ts.
class InMemoryUsers implements UserRepository {
  readonly saved: User[] = [];

  create(user: User): Promise<void> {
    this.saved.push(user);
    return Promise.resolve();
  }

  findById(id: string): Promise<User | null> {
    return Promise.resolve(this.saved.find((u) => u.id === id) ?? null);
  }

  findByEmail(email: string): Promise<User | null> {
    return Promise.resolve(this.saved.find((u) => u.email === email) ?? null);
  }
}

describe('POST /auth/register', () => {
  const input = {
    name: 'Ana Souza',
    email: 'Ana@Exemplo.com',
    password: 'Senha#123',
  };
  let app: INestApplication<App>;
  let users: InMemoryUsers;

  beforeEach(async () => {
    users = new InMemoryUsers();
    const moduleRef = await Test.createTestingModule({
      imports: [AuthModule],
      providers: [{ provide: APP_FILTER, useClass: DomainErrorFilter }],
    })
      .overrideProvider(PrismaUserRepository)
      .useValue(users)
      .overrideProvider(PasswordHasher)
      .useValue(new PasswordHasher({ logN: 10 }))
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });
  afterEach(() => app.close());

  const register = (body?: object) =>
    request(app.getHttpServer()).post('/auth/register').send(body);

  it('cadastra e responde sem a senha nem o hash', async () => {
    const { body } = await register(input).expect(201);

    expect(body).toEqual({
      id: users.saved[0].id,
      name: 'Ana Souza',
      email: 'ana@exemplo.com',
    });
    expect(users.saved[0].passwordHash).toMatch(/^\$scrypt\$/);
  });

  it('responde 422 com todos os campos inválidos', async () => {
    const { body } = await register({
      name: 'A',
      email: 'ana',
      password: '123',
    }).expect(422);

    const fields = (body as { errors: { field: string }[] }).errors.map(
      (e) => e.field,
    );
    expect(new Set(fields)).toEqual(
      new Set(['user.name', 'user.email', 'user.password']),
    );
    expect(users.saved).toHaveLength(0);
  });

  it.each([
    ['sem corpo', undefined],
    ['com uma lista', []],
    ['com tipos errados', { name: 1, email: {}, password: ['Senha#123'] }],
  ])('responde 422 %s', async (_, body) => {
    await register(body).expect(422);
    expect(users.saved).toHaveLength(0);
  });

  it('responde 409 para um e-mail já cadastrado', async () => {
    await register(input).expect(201);
    const { body } = await register(input).expect(409);

    expect(body).toMatchObject({ message: 'user.email.already.in.use' });
  });

  it('responde 429 depois de 10 tentativas, sem limitar as outras rotas', async () => {
    for (let i = 0; i < 10; i += 1) await register({}).expect(422);

    await register(input).expect(429);
    expect(users.saved).toHaveLength(0);
    await request(app.getHttpServer()).get('/auth').expect(200);
  });
});
