import { isUniqueViolation } from './errors.js';

describe('isUniqueViolation', () => {
  const dbError = (sqlState: string, constraint: string) =>
    Object.assign(new Error('erro do banco'), { sqlState, constraint });

  it('reconhece só o valor repetido da restrição informada', () => {
    expect(
      isUniqueViolation(dbError('23505', 'users_email_key'), 'users_email_key'),
    ).toBe(true);
    expect(
      isUniqueViolation(dbError('23505', 'users_pkey'), 'users_email_key'),
    ).toBe(false);
    expect(
      isUniqueViolation(dbError('23503', 'users_email_key'), 'users_email_key'),
    ).toBe(false);
    expect(isUniqueViolation(new Error('outro erro'), 'users_email_key')).toBe(
      false,
    );
    expect(isUniqueViolation(undefined, 'users_email_key')).toBe(false);
  });
});
