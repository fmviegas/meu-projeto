import { DomainError } from './domain.error';

export class ValidationError extends DomainError {
  override readonly statusCode: number = 422;
  readonly fieldCode?: string;
  readonly errorCode?: string;
  readonly fullCode: string;

  constructor(fieldCode: string, errorCode: string);
  constructor(message?: string, options?: ErrorOptions);
  constructor(messageOrField = 'Validation failed', optionsOrCode?: ErrorOptions | string) {
    const isFieldError = typeof optionsOrCode === 'string';
    const fullCode = isFieldError ? `${messageOrField}.${optionsOrCode}` : 'validation.failed';
    super(isFieldError ? fullCode : messageOrField, isFieldError ? undefined : optionsOrCode);

    this.fullCode = fullCode;
    if (isFieldError) {
      this.fieldCode = messageOrField;
      this.errorCode = optionsOrCode;
    }
  }
}
