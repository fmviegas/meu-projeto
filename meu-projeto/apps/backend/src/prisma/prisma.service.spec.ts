import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { PrismaModule } from './prisma.module.js';
import { PrismaService } from './prisma.service.js';

// Estes testes não precisam de banco.
describe('PrismaService', () => {
  async function createService(databaseUrl?: string) {
    const config = ConfigModule.forRoot({
      isGlobal: true,
      ignoreEnvFile: true,
      load: [() => ({ DATABASE_URL: databaseUrl })],
    });
    const moduleRef = await Test.createTestingModule({
      imports: [config, PrismaModule],
    }).compile();
    return moduleRef.get(PrismaService);
  }

  beforeEach(() => vi.stubEnv('DATABASE_URL', undefined));
  afterEach(() => vi.unstubAllEnvs());

  it('só exige o DATABASE_URL quando o banco é usado', async () => {
    const service = await createService();

    await expect(service.connect()).rejects.toThrow('DATABASE_URL');
    await expect(service.onApplicationShutdown()).resolves.toBeUndefined();
  });

  it('explica o que fazer quando o banco não responde, sem mostrar a senha', async () => {
    const service = await createService(
      'postgresql://user:segredo@127.0.0.1:1/db',
    );

    const error = await service.connect().catch((e: unknown) => e);

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toContain('db:start');
    expect(
      String((error as Error).stack) + String((error as Error).cause),
    ).not.toContain('segredo');
    await service.onApplicationShutdown();
  });
});
