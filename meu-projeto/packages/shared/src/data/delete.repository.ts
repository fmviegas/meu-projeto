/** Remove uma entidade pelo id (delete). Lança `NotFoundError` se o id não existir. */
export interface DeleteRepository {
  delete(id: string): Promise<void>;
}
