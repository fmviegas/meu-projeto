import { describe, expect, it } from '@jest/globals';
import {
  ConflictError,
  DomainError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
  ValidationException,
} from '../index';

describe('DomainError', () => {
  it('extends the native Error with status 500 by default', () => {
    const error = new DomainError('boom');

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('DomainError');
    expect(error.message).toBe('boom');
    expect(error.statusCode).toBe(500);
  });

  it('keeps the cause', () => {
    const cause = new Error('root');

    expect(new DomainError('boom', { cause }).cause).toBe(cause);
  });
});

describe.each([
  [ValidationError, 'ValidationError', 422, 'Validation failed'],
  [NotFoundError, 'NotFoundError', 404, 'Resource not found'],
  [ConflictError, 'ConflictError', 409, 'Resource conflict'],
  [UnauthorizedError, 'UnauthorizedError', 401, 'Unauthorized'],
])('%p', (ErrorClass, name, statusCode, defaultMessage) => {
  it(`is a DomainError with status ${statusCode}`, () => {
    const error = new ErrorClass();

    expect(error).toBeInstanceOf(DomainError);
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe(name);
    expect(error.statusCode).toBe(statusCode);
    expect(error.message).toBe(defaultMessage);
  });

  it('accepts a custom message', () => {
    expect(new ErrorClass('custom').message).toBe('custom');
  });
});

describe('ValidationError', () => {
  it('with a field and an error code, builds the fullCode used as translation key', () => {
    const error = new ValidationError('user.email', 'invalid.email');

    expect(error.fieldCode).toBe('user.email');
    expect(error.errorCode).toBe('invalid.email');
    expect(error.fullCode).toBe('user.email.invalid.email');
    expect(error.message).toBe('user.email.invalid.email');
    expect(error.statusCode).toBe(422);
  });

  it('with only a message, uses the generic key and keeps the message and the cause', () => {
    const cause = new Error('root');
    const error = new ValidationError('Invalid form', { cause });

    expect(error.fullCode).toBe('validation.failed');
    expect(error.message).toBe('Invalid form');
    expect(error.cause).toBe(cause);
    expect(error.fieldCode).toBeUndefined();
    expect(error.errorCode).toBeUndefined();
  });
});

describe('ValidationException', () => {
  it('is a DomainError with status 422 that carries every ValidationError', () => {
    const errors = [new ValidationError('user.id', 'required'), new ValidationError('user.name', 'min.length')];
    const exception = new ValidationException(errors);

    expect(exception).toBeInstanceOf(DomainError);
    expect(exception.name).toBe('ValidationException');
    expect(exception.statusCode).toBe(422);
    expect(exception.message).toBe('Validation failed');
    expect(exception.errors).toBe(errors);
  });
});
