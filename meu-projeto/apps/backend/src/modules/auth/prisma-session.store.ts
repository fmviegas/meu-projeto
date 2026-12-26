import {
  AuthenticationStorage,
  type SessionRecord,
  type SessionStore,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

/**
 * Guarda as sessões de login no Postgres. As regras de cada método estão na interface
 * `SessionStore`, e a suíte de testes do próprio pacote as confere (prisma-session.store.db-spec.ts).
 */
@Injectable()
export class PrismaSessionStore implements SessionStore {
  constructor(
    private readonly prisma: PrismaService,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ sessions: this });
  }

  async getSession(id: string): Promise<SessionRecord | undefined> {
    const row = await this.sessions.where({ id }).first();
    return row ? toRecord(row) : undefined;
  }

  async createSession(record: SessionRecord): Promise<void> {
    await this.sessions.create(toRow(record));
    // Aproveita para limpar as vencidas: assim a tabela não cresce para sempre.
    await this.sessions
      .where((s) => s.expiresAt.lte(record.createdAt))
      .deleteAndCount();
  }

  /** Um update só, com a condição junto: não recria uma sessão que acabou de ser encerrada. */
  async touchSession(id: string, lastActiveAt: Date): Promise<void> {
    await this.sessions
      .where({ id })
      .where((s) => s.lastActiveAt.lt(lastActiveAt))
      .updateAndCount({ lastActiveAt });
  }

  async deleteSession(id: string): Promise<boolean> {
    return (await this.sessions.where({ id }).deleteAndCount()) > 0;
  }

  async listUserSessions(userId: string): Promise<SessionRecord[]> {
    const rows = await this.sessions.where({ userId }).all();
    return rows.map(toRecord);
  }

  async deleteUserSessions(userId: string): Promise<void> {
    await this.sessions.where({ userId }).deleteAndCount();
  }

  private get sessions() {
    return this.prisma.db.orm.public.Session;
  }
}

type SessionTable = PrismaService['db']['orm']['public']['Session'];
type SessionInput = Parameters<SessionTable['create']>[0];
type SessionRow = NonNullable<Awaited<ReturnType<SessionTable['first']>>>;

function toRow(record: SessionRecord): SessionInput {
  const { id, userId, createdAt, expiresAt, lastActiveAt } = record;
  return {
    id,
    userId,
    createdAt,
    expiresAt,
    lastActiveAt,
    mfa: record.mfa ?? null,
    // O pacote só pede que volte igual: é sempre um objeto que vira JSON.
    metadata: (record.metadata ?? null) as SessionInput['metadata'],
  };
}

/** O pacote pede que um campo opcional vazio fique ausente, e não `null`. */
function toRecord(row: SessionRow): SessionRecord {
  const { id, userId, createdAt, expiresAt, lastActiveAt, mfa, metadata } = row;
  return {
    id,
    userId,
    createdAt,
    expiresAt,
    lastActiveAt,
    ...(mfa !== null && { mfa: mfa as SessionRecord['mfa'] }),
    ...(metadata !== null && {
      metadata: metadata as SessionRecord['metadata'],
    }),
  };
}
