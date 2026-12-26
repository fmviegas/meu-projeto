import type { Entity } from '../model/entity';

/** Busca uma entidade pelo id (select). Devolve `null` se não existir, em vez de lançar erro. */
export interface FindByIdRepository<E extends Entity> {
  findById(id: string): Promise<E | null>;
}
