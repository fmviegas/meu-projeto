import { Injectable, type OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createPrismaClient, type PrismaClient } from './client.js';

/** Acesso ao banco. Nos repositórios: `this.prisma.db.orm.public.<Modelo>`. */
@Injectable()
export class PrismaService implements OnApplicationShutdown {
  private client?: PrismaClient;

  constructor(private readonly config: ConfigService) {}

  /** O cliente nasce no primeiro uso, para os testes que não usam o banco rodarem sem ele. */
  get db(): PrismaClient {
    if (!this.client) {
      const url = this.config.get<string>('DATABASE_URL');
      if (!url) {
        throw new Error(
          'Falta a variável DATABASE_URL. Veja o .env.example do backend.',
        );
      }
      this.client = createPrismaClient(url);
    }
    return this.client;
  }

  /** Confere se o banco responde. O main.ts chama antes de o servidor começar a atender. */
  async connect(): Promise<void> {
    const { db } = this;
    try {
      // O db.connect() não fala com o servidor: só pegar uma conexão mostra se ele responde.
      const connection = await db.runtime().connection();
      await connection.release();
    } catch (cause) {
      throw new Error(
        'Não foi possível conectar ao banco. Em desenvolvimento, suba-o com: npm run db:start -w apps/backend',
        { cause },
      );
    }
  }

  async onApplicationShutdown(): Promise<void> {
    await this.client?.close();
  }
}
