import type { Entity } from '../model/entity';

/** Grava uma entidade nova (insert). A entidade já chega válida e com id. */
export interface CreateRepository<E extends Entity> {
  create(entity: E): Promise<void>;
}
