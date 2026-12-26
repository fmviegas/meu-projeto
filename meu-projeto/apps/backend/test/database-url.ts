/** O banco dos testes: o mesmo servidor do DATABASE_URL, com `_test` no fim do nome. */
export function testDatabaseUrl(databaseUrl: string | undefined): string {
  if (!databaseUrl)
    throw new Error(
      'Falta a variável DATABASE_URL. Veja o .env.example do backend.',
    );
  const url = new URL(databaseUrl);
  // O banco de testes é apagado e recriado: nunca num servidor que não seja desta máquina.
  if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
    throw new Error(
      `Os testes de banco só rodam em localhost, e o DATABASE_URL aponta para ${url.hostname}.`,
    );
  }
  if (url.searchParams.has('host') || url.searchParams.has('hostaddr')) {
    throw new Error(
      'Os testes de banco não aceitam o parâmetro host no DATABASE_URL.',
    );
  }
  if (!url.pathname.endsWith('_test')) url.pathname += '_test';
  return url.toString();
}
