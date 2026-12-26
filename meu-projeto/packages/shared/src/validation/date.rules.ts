import { checkBounds } from './bounds';
import type { ValidationRule } from './validation-rule.interface';

function asDate(value: unknown): Date | undefined {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? undefined : value;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;

  // O JavaScript normaliza dias inexistentes, como 31 de abril, para o mês seguinte.
  const date = new Date(value);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    return undefined;
  }
  return date;
}

export class DateRule implements ValidationRule {
  validate(value: unknown): string | null {
    return asDate(value) ? null : 'invalid.date';
  }
}

export class AgeRule implements ValidationRule {
  constructor(private readonly min: number, private readonly max: number) {
    checkBounds(min, max);
  }

  validate(value: unknown): string | null {
    const birth = asDate(value);
    if (!birth) return 'age.range';

    const today = new Date();
    let age = today.getUTCFullYear() - birth.getUTCFullYear();
    const month = today.getUTCMonth() - birth.getUTCMonth();
    if (month < 0 || (month === 0 && today.getUTCDate() < birth.getUTCDate())) {
      age--;
    }
    return age >= this.min && age <= this.max ? null : 'age.range';
  }
}
