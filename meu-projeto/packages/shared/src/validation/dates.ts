/**
 * Leitura estrita de datas. Cada função devolve undefined para formatos errados e
 * para datas que não existem: o JavaScript normalizaria 31/04 para 1º/05, e aqui não.
 * Datas sem hora são tratadas no calendário UTC.
 */

/** Data e hora UTC, ou undefined se algum componente estiver fora do calendário. */
function utc(year: number, month: number, day: number, hour = 0, minute = 0, second = 0, ms = 0): Date | undefined {
  if (hour > 23 || minute > 59 || second > 59) return undefined;
  // setUTCFullYear em vez de Date.UTC: o Date.UTC soma 1900 aos anos de 0 a 99.
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute, second, ms);
  const exists =
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return exists ? date : undefined;
}

const isoDate = /^(\d{4})-(\d{2})-(\d{2})$/;
const brDate = /^(\d{2})\/(\d{2})\/(\d{4})$/;
const isoDateTime =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(?:(Z)|([+-])(\d{2}):(\d{2}))$/;

/** `AAAA-MM-DD`. */
export function parseIsoDate(value: string): Date | undefined {
  const match = isoDate.exec(value);
  return match ? utc(+match[1], +match[2], +match[3]) : undefined;
}

/** `DD/MM/AAAA`. */
export function parseBrDate(value: string): Date | undefined {
  const match = brDate.exec(value);
  return match ? utc(+match[3], +match[2], +match[1]) : undefined;
}

/** ISO 8601 com fuso obrigatório: `2026-12-25T21:00:00-03:00` ou `...Z`. */
export function parseIsoDateTime(value: string): Date | undefined {
  const match = isoDateTime.exec(value);
  if (!match) return undefined;

  const [, year, month, day, hour, minute, second = '0', fraction = '', zulu, sign, offH, offM] = match;
  let offset = 0;
  if (!zulu) {
    if (+offH > 14 || +offM > 59) return undefined;
    offset = (sign === '-' ? -1 : 1) * (+offH * 60 + +offM);
  }

  const ms = +fraction.padEnd(3, '0').slice(0, 3);
  const local = utc(+year, +month, +day, +hour, +minute, +second, ms);
  return local && new Date(local.getTime() - offset * 60_000);
}

/**
 * Instante de um Date válido, de uma data `AAAA-MM-DD` (meia-noite UTC) ou de uma data e hora
 * ISO 8601 com fuso. Undefined para qualquer outro valor.
 */
export function toInstant(value: unknown): Date | undefined {
  if (value instanceof Date) return isValidDate(value) ? value : undefined;
  if (typeof value !== 'string') return undefined;
  return parseIsoDate(value) ?? parseIsoDateTime(value);
}

/** Um Date válido. */
export function isValidDate(value: unknown): value is Date {
  return value instanceof Date && !Number.isNaN(value.getTime());
}

/** Dia no calendário UTC, no formato `AAAA-MM-DD`, que pode ser comparado como texto. */
export function utcDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}
