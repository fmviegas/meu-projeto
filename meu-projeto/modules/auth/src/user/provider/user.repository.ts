import type { CreateRepository, FindByIdRepository } from '@meu-projeto/shared';
import type { User } from '../model';

/**
 * Onde os usuários ficam guardados. `create` lança `ConflictError` se o e-mail já existir: só o
 * banco, com um índice único, garante isso quando dois cadastros chegam ao mesmo tempo.
 */
export interface UserRepository extends CreateRepository<User>, FindByIdRepository<User> {
  /** Recebe o e-mail já normalizado (`User.normalizeEmail`). Devolve `null` se não encontrar. */
  findByEmail(email: string): Promise<User | null>;
}
