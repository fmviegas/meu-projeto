import type { User, UserRepository } from '@meu-projeto/auth';
import type { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER } from '@nestjs/core';
import { InMemorySessionStore, PasswordHasher } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import type { App } from 'supertest/types.js';
import { configureHttp } from '../src/common/configure-http.js';
import { DomainErrorFilter } from '../src/common/domain-error.filter.js';
import { AuthModule } from '../src/modules/auth/auth.module.js';
import { PrismaSessionStore } from '../src/modules/auth/prisma-session.store.js';
import { PrismaUserRepository } from '../src/modules/auth/prisma-user.repository.js';

export class InMemoryUsers implements UserRepository {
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

export interface AuthApp {
  app: INestApplication<App>;
  users: InMemoryUsers;
}

/** O módulo auth num servidor sem banco. O que depende do banco está em auth.db-spec.ts. */
export async function createAuthApp(): Promise<AuthApp> {
  const users = new InMemoryUsers();
  const moduleRef = await Test.createTestingModule({
    imports: [ConfigModule.forRoot({ ignoreEnvFile: true }), AuthModule],
    providers: [{ provide: APP_FILTER, useClass: DomainErrorFilter }],
  })
    .overrideProvider(PrismaUserRepository)
    .useValue(users)
    // Sem o nosso registrado, o pacote guarda as sessões na memória.
    .overrideProvider(PrismaSessionStore)
    .useValue(new InMemorySessionStore())
    .overrideProvider(PasswordHasher)
    .useValue(new PasswordHasher({ logN: 10 }))
    .compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>();
  configureHttp(app);
  await app.init();
  return { app, users };
}

/** O `nome=valor` do cookie da sessão, para enviar de volta. */
export function sessionCookie(headers: Record<string, unknown>): string {
  const [cookie] = headers['set-cookie'] as string[];
  return cookie.split(';')[0];
}
