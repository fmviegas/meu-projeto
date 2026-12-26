export interface ValidationRule<T = unknown> {
  /** Retorna o código do erro ou null quando o valor é válido. */
  validate(value: T): string | null;
}
