import type { Entity } from '../model/entity';

/** Grava as mudanças de uma entidade existente (update). Lança `NotFoundError` se o id não existir. */
export interface UpdateRepository<E extends Entity> {
  update(entity: E): Promise<void>;
}
