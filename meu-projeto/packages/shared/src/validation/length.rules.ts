import { checkBounds } from './bounds';
import { isEmpty } from './empty';
import type { ValidationRule } from './validation-rule.interface';

export class MinLengthRule implements ValidationRule {
  constructor(private readonly min: number) {
    checkBounds(min, Number.MAX_SAFE_INTEGER);
  }

  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
    return typeof value === 'string' && value.length >= this.min ? null : 'min.length';
  }
}

export class MaxLengthRule implements ValidationRule {
  constructor(private readonly max: number) {
    checkBounds(0, max);
  }

  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
    return typeof value === 'string' && value.length <= this.max ? null : 'max.length';
  }
}

export class RangeLengthRule implements ValidationRule {
  constructor(private readonly min: number, private readonly max: number) {
    checkBounds(min, max);
  }

  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
    const valid = typeof value === 'string' && value.length >= this.min && value.length <= this.max;
    return valid ? null : 'range.length';
  }
}
