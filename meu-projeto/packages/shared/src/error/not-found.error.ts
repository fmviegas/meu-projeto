import { DomainError } from './domain.error';

export class NotFoundError extends DomainError {
  override readonly statusCode: number = 404;

  constructor(message = 'Resource not found', options?: ErrorOptions) {
    super(message, options);
  }
}
