import { describe, expect, it } from '@jest/globals';
import { DomainError, NotFoundError, UnauthorizedError, ValidationError } from '../index';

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
