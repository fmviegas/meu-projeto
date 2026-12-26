import type { Entity } from '../model/entity';

export type SortDirection = 'asc' | 'desc';

/** Ordenação de uma consulta: o nome do campo e a direção. */
export interface Sort<E> {
  readonly field: keyof E & string;
  readonly direction: SortDirection;
}

/**
 * Pedido de uma página. `page` começa em 1 e `size` é a quantidade de itens por página.
 * `filter` é o filtro próprio de cada repositório (ex.: `{ name?: string; active?: boolean }`).
 */
export interface PageRequest<E, F = undefined> {
  readonly page: number;
  readonly size: number;
  readonly filter?: F;
  readonly sort?: readonly Sort<E>[];
}

/** Resposta de uma consulta paginada. */
export interface Page<E> {
  /** Os itens desta página, no máximo `size`. */
  readonly items: readonly E[];
  /** A página devolvida, começando em 1. */
  readonly page: number;
  /** O tamanho de página pedido. */
  readonly size: number;
  /** O total de itens que atendem ao filtro, somando todas as páginas. */
  readonly total: number;
  /** O total de páginas: `Math.ceil(total / size)`, ou 0 quando não há itens. */
  readonly totalPages: number;
}

/** Busca uma página de entidades, com filtro e ordenação opcionais. */
export interface FindPageRepository<E extends Entity, F = undefined> {
  findPage(request: PageRequest<E, F>): Promise<Page<E>>;
}
