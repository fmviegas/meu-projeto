import type { AuthenticateUserOutput, UserRepository } from '@meu-projeto/auth';
import {
  AuthenticationRegistry,
  SessionCookieProvider,
  type SessionRecord,
} from '@nestjs/authentication';
import { Inject, Injectable } from '@nestjs/common';
import { PrismaUserRepository } from './prisma-user.repository.js';

/** Quem está logado, como as rotas recebem no `@CurrentUser()`: sem o hash da senha. */
export type LoggedUser = AuthenticateUserOutput;

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: LoggedUser;
    session: SessionRecord;
  }
}

/** Reconhece, pelo cookie da sessão, quem fez a requisição. */
@Injectable()
export class SessionAuth extends SessionCookieProvider<LoggedUser> {
  constructor(
    @Inject(PrismaUserRepository) private readonly users: UserRepository,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  /** Lê o usuário a cada requisição: se ele deixar de existir, a sessão termina na hora. */
  protected async validate({
    userId,
  }: SessionRecord): Promise<LoggedUser | null> {
    const user = await this.users.findById(userId);
    return user && { id: user.id, name: user.name, email: user.email };
  }
}
