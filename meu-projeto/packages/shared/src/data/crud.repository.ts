import type { Entity } from '../model/entity';
import type { CreateRepository } from './create.repository';
import type { DeleteRepository } from './delete.repository';
import type { FindByIdRepository } from './find-by-id.repository';
import type { FindPageRepository } from './find-page.repository';
import type { UpdateRepository } from './update.repository';

/**
 * Repositório completo: criar, atualizar, remover, buscar pelo id e buscar uma página.
 * Cada caso de uso deve depender só da interface menor de que precisa (ex.: `FindByIdRepository`),
 * e a implementação concreta (banco, memória, API) implementa `CrudRepository`.
 */
export interface CrudRepository<E extends Entity, F = undefined>
  extends CreateRepository<E>,
    UpdateRepository<E>,
    DeleteRepository,
    FindByIdRepository<E>,
    FindPageRepository<E, F> {}
