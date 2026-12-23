import { DomainError } from './domain.error';

export class ValidationError extends DomainError {
  override readonly statusCode: number = 422;

  constructor(message = 'Validation failed', options?: ErrorOptions) {
    super(message, options);
  }
}
