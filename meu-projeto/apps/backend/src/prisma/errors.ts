/** Código do PostgreSQL para um valor repetido num campo único. */
const UNIQUE_VIOLATION = '23505';

/**
 * Diz se o erro é de valor repetido. Informe a restrição (ex.: `users_email_key`) para não
 * confundir com outro campo único da mesma tabela, nem com o id.
 */
export function isUniqueViolation(error: unknown, constraint: string): boolean {
  return (
    error instanceof Error &&
    'sqlState' in error &&
    error.sqlState === UNIQUE_VIOLATION &&
    'constraint' in error &&
    error.constraint === constraint
  );
}
