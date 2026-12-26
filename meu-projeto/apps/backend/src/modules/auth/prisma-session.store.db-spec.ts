import { AuthenticationStorage } from '@nestjs/authentication';
import { authenticationStoreContract } from '@nestjs/authentication/testing';
import { Test, type TestingModule } from '@nestjs/testing';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { PrismaSessionStore } from './prisma-session.store.js';

describe('PrismaSessionStore', () => {
  let moduleRef: TestingModule;
  let store: PrismaSessionStore;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [PrismaModule],
      providers: [PrismaSessionStore, AuthenticationStorage],
    }).compile();
    store = moduleRef.get(PrismaSessionStore);
  });
  afterAll(() => moduleRef.get(PrismaService).onApplicationShutdown());

  // A suíte oficial do pacote, com os casos de chamadas ao mesmo tempo.
  const cases = authenticationStoreContract(() => ({ sessions: store }), {
    contracts: ['sessions'],
    concurrent: true,
  });
  it.each(cases)('$name', (testCase) => testCase.run());

  it('apaga as sessões vencidas ao criar outra, e só elas', async () => {
    const at = (minutes: number) => new Date(Date.UTC(2030, 0, 1, 0, minutes));
    const session = (id: string, created: number, expires: number) => ({
      id,
      userId: 'limpeza',
      createdAt: at(created),
      expiresAt: at(expires),
      lastActiveAt: at(created),
    });
    await store.createSession(session('vencida', 0, 10));
    await store.createSession(session('valida', 0, 30));
    await store.createSession(session('nova', 20, 60));

    const left = await store.listUserSessions('limpeza');
    expect(left.map((s) => s.id).sort()).toEqual(['nova', 'valida']);
  });
});
