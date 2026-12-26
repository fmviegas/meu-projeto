import { checkBounds } from './bounds';
import { isEmpty } from './empty';
import type { ValidationRule } from './validation-rule.interface';

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function checkLimit(...limits: number[]): void {
  if (!limits.every(Number.isFinite)) throw new RangeError('Expected finite numeric limits');
}

/** Número inteiro seguro (rejeita 1.5, NaN, Infinity e textos como '1'). */
export class IntegerRule implements ValidationRule {
  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
    return Number.isSafeInteger(value) ? null : 'invalid.integer';
  }
}

export class MinRule implements ValidationRule {
  constructor(private readonly min: number) {
    checkLimit(min);
  }

  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
    return isFiniteNumber(value) && value >= this.min ? null : 'min.value';
  }
}

export class MaxRule implements ValidationRule {
  constructor(private readonly max: number) {
    checkLimit(max);
  }

  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
    return isFiniteNumber(value) && value <= this.max ? null : 'max.value';
  }
}

export class RangeRule implements ValidationRule {
  constructor(private readonly min: number, private readonly max: number) {
    checkLimit(min, max);
    if (min > max) throw new RangeError('Expected min <= max');
  }

  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
    return isFiniteNumber(value) && value >= this.min && value <= this.max ? null : 'range.value';
  }
}

/** Casas decimais do número como o JavaScript o escreve, inclusive em notação científica (1e-7). */
function decimalPlaces(value: number): number {
  const [mantissa, exponent = '0'] = String(value).split('e');
  const decimals = mantissa.split('.')[1]?.length ?? 0;
  return Math.max(0, decimals - Number(exponent));
}

/**
 * Número finito com no máximo `max` casas decimais: `new PrecisionRule(2)` para reais.
 * O resultado de uma conta pode ter casas a mais (0.1 + 0.2 = 0.30000000000000004): arredonde antes.
 */
export class PrecisionRule implements ValidationRule {
  constructor(private readonly max: number) {
    checkBounds(0, max);
  }

  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
    return isFiniteNumber(value) && decimalPlaces(value) <= this.max ? null : 'max.decimals';
  }
}
