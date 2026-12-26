import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './contract.d.js';
import contractJson from './contract.json' with { type: 'json' };

/** Cria o cliente do banco. A conexão só abre na primeira consulta ou no `connect()`. */
export function createPrismaClient(url: string) {
  return postgres({
    contract: contractFromJson<Contract>(contractJson),
    url,
    poolOptions: { connectionTimeoutMillis: 5000 },
  });
}

export type PrismaClient = ReturnType<typeof createPrismaClient>;
