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
