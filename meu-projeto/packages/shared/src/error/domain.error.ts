/**
 * Base de todos os erros da aplicação.
 * As subclasses sobrescrevem `statusCode` de acordo com o tipo de erro.
 */
export class DomainError extends Error {
  readonly statusCode: number = 500;

  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = new.target.name;
  }
}
