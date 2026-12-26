import type { INestApplication } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import { all } from '@prisma/orm-postgres/orm-client';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Cadastro com o banco de verdade', () => {
  const input = {
    name: 'Ana Souza',
    email: 'ana@exemplo.com',
    password: 'Senha#123',
  };
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });
  afterAll(() => app.close());

  const users = () => app.get(PrismaService).db.orm.public.User;
  beforeEach(async () => {
    await users().where(all()).deleteAll();
  });

  const register = () =>
    request(app.getHttpServer()).post('/auth/register').send(input);

  it('grava o usuário com o hash da senha', async () => {
    const { body } = await register().expect(201);

    const row = await users().where({ email: input.email }).firstOrThrow();
    expect(body).toEqual({ id: row.id, name: row.name, email: row.email });
    expect(row.passwordHash).not.toContain(input.password);
    const hasher = app.get(PasswordHasher, { strict: false });
    expect(await hasher.verify(input.password, row.passwordHash)).toBe(true);
  });

  it('aceita só um de dois cadastros simultâneos com o mesmo e-mail', async () => {
    const responses = await Promise.all([register(), register()]);

    expect(responses.map((r) => r.status)).toEqual(
      expect.arrayContaining([201, 409]),
    );
  });
});
