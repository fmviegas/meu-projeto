import { DomainError } from './domain.error';

export class ConflictError extends DomainError {
  override readonly statusCode: number = 409;

  constructor(message = 'Resource conflict', options?: ErrorOptions) {
    super(message, options);
  }
}
