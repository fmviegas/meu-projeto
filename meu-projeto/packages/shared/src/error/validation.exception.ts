import { DomainError } from './domain.error';
import type { ValidationError } from './validation.error';

export class ValidationException extends DomainError {
  override readonly statusCode: number = 422;

  constructor(readonly errors: readonly ValidationError[]) {
    super('Validation failed');
  }
}
