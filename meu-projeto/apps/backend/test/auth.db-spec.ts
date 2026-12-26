import type { INestApplication } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import { all } from '@prisma/orm-postgres/orm-client';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureHttp } from '../src/common/configure-http.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { sessionCookie } from './auth-app.js';

describe('Cadastro e login com o banco de verdade', () => {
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
    configureHttp(app);
    await app.init();
  });
  afterAll(() => app.close());

  const users = () => app.get(PrismaService).db.orm.public.User;
  const sessions = () => app.get(PrismaService).db.orm.public.Session;
  beforeEach(async () => {
    await sessions().where(all()).deleteAll();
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

  it('entra, reconhece o usuário pelo cookie e sai', async () => {
    const { body: user } = await register().expect(201);
    const server = app.getHttpServer();

    const { headers } = await request(server)
      .post('/auth/login')
      .send({ email: input.email, password: input.password })
      .expect(200);
    const cookie = sessionCookie(headers);
    const [session] = await sessions().all();
    expect(session.userId).toBe((user as { id: string }).id);
    // Quem ler o banco não consegue usar a sessão: o código do cookie não está lá.
    expect(JSON.stringify(session)).not.toContain(cookie.split('=')[1]);

    const me = () => request(server).get('/auth/me').set('Cookie', cookie);
    const { body } = await me().expect(200);
    expect(body).toEqual(user);

    await request(server)
      .post('/auth/logout')
      .set('Cookie', cookie)
      .expect(204);
    expect(await sessions().all()).toHaveLength(0);
    await me().expect(401);
  });
});
