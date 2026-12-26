import { checkBounds } from './bounds';
import { isValidDate, parseBrDate, parseIsoDate, parseIsoDateTime, utcDay } from './dates';
import { isEmpty } from './empty';
import type { ValidationRule } from './validation-rule.interface';

/** Date válido ou `AAAA-MM-DD`. */
function asDate(value: unknown): Date | undefined {
  if (value instanceof Date) return isValidDate(value) ? value : undefined;
  return typeof value === 'string' ? parseIsoDate(value) : undefined;
}

/** Aceita um Date válido ou uma data existente no formato `AAAA-MM-DD`. */
export class DateRule implements ValidationRule {
  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
    return asDate(value) ? null : 'invalid.date';
  }
}

/** Aceita uma data existente no formato brasileiro `DD/MM/AAAA`. */
export class DateBrRule implements ValidationRule {
  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
    return typeof value === 'string' && parseBrDate(value) ? null : 'invalid.date';
  }
}

/** Aceita um Date válido ou data e hora ISO 8601 com fuso: `2026-12-25T21:00:00-03:00` ou `...Z`. */
export class DateTimeRule implements ValidationRule {
  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
    if (value instanceof Date) return isValidDate(value) ? null : 'invalid.datetime';
    return typeof value === 'string' && parseIsoDateTime(value) ? null : 'invalid.datetime';
  }
}

export class AgeRule implements ValidationRule {
  constructor(private readonly min: number, private readonly max: number) {
    checkBounds(min, max);
  }

  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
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

/**
 * Compara o valor com o momento atual. Datas sem hora (`AAAA-MM-DD`) comparam o dia, no
 * calendário UTC; Date e data e hora ISO 8601 comparam o instante. Devolve -1 (antes),
 * 0 (mesmo dia ou instante) ou 1 (depois), ou undefined se o valor não for uma data.
 */
function compareWithNow(value: unknown): number | undefined {
  const now = new Date();
  if (typeof value === 'string') {
    const day = parseIsoDate(value);
    if (day) {
      const [given, today] = [utcDay(day), utcDay(now)];
      return given < today ? -1 : given > today ? 1 : 0;
    }
    const instant = parseIsoDateTime(value);
    return instant && Math.sign(instant.getTime() - now.getTime());
  }
  return isValidDate(value) ? Math.sign(value.getTime() - now.getTime()) : undefined;
}

/** A data tem de ser anterior a hoje (datas sem hora) ou a agora (Date e data e hora). */
export class PastDateRule implements ValidationRule {
  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
    const order = compareWithNow(value);
    if (order === undefined) return 'invalid.date';
    return order < 0 ? null : 'date.not.past';
  }
}

/** A data tem de ser posterior a hoje (datas sem hora) ou a agora (Date e data e hora). */
export class FutureDateRule implements ValidationRule {
  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
    const order = compareWithNow(value);
    if (order === undefined) return 'invalid.date';
    return order > 0 ? null : 'date.not.future';
  }
}
