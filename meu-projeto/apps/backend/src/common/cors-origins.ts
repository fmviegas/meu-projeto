const DEFAULT_ORIGINS = ['http://localhost:3000'];

/**
 * Lê a variável CORS_ORIGINS: as origens que podem chamar a API pelo navegador, separadas por
 * vírgula. Vazia ou ausente, só o frontend local é aceito.
 */
export function parseCorsOrigins(value: string | undefined): string[] {
  const origins = (value ?? '')
    .split(',')
    // O navegador envia a origem sem barra no fim.
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter((origin) => origin !== '');
  return origins.length > 0 ? origins : DEFAULT_ORIGINS;
}
