import { checkBounds } from './bounds';
import { isEmpty } from './empty';
import type { ValidationRule } from './validation-rule.interface';

export interface StrongPasswordOptions {
  readonly minLength?: number;
  readonly maxLength?: number;
  readonly uppercase?: boolean;
  readonly lowercase?: boolean;
  readonly digit?: boolean;
  readonly symbol?: boolean;
}

/**
 * Senha forte. Por padrão: de 8 a 128 caracteres, com letra maiúscula, letra minúscula,
 * número e símbolo (qualquer caractere que não seja letra, número ou espaço).
 * Devolve o código da primeira exigência que falhar, nesta ordem: min.length, max.length,
 * missing.uppercase, missing.lowercase, missing.digit, missing.symbol. O nome do campo entra no
 * fullCode: user.password.missing.digit.
 */
export class StrongPasswordRule implements ValidationRule {
  private readonly checks: ReadonlyArray<readonly [string, (value: string) => boolean]>;

  constructor({
    minLength = 8,
    maxLength = 128,
    uppercase = true,
    lowercase = true,
    digit = true,
    symbol = true,
  }: StrongPasswordOptions = {}) {
    checkBounds(minLength, maxLength);

    const checks: Array<readonly [string, (value: string) => boolean]> = [
      ['min.length', value => value.length >= minLength],
      ['max.length', value => value.length <= maxLength],
    ];
    if (uppercase) checks.push(['missing.uppercase', value => /\p{Lu}/u.test(value)]);
    if (lowercase) checks.push(['missing.lowercase', value => /\p{Ll}/u.test(value)]);
    if (digit) checks.push(['missing.digit', value => /\p{Nd}/u.test(value)]);
    if (symbol) checks.push(['missing.symbol', value => /[^\p{L}\p{N}\s]/u.test(value)]);
    this.checks = checks;
  }

  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
    if (typeof value !== 'string') return 'invalid.password';
    return this.checks.find(([, passes]) => !passes(value))?.[0] ?? null;
  }
}
