import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { DateBrRule, DateTimeRule, FutureDateRule, PastDateRule, type ValidationRule } from '../index';

function check(rule: ValidationRule, code: string, valid: unknown[], invalid: unknown[]): void {
  for (const value of valid) expect([value, rule.validate(value)]).toEqual([value, null]);
  for (const value of invalid) expect([value, rule.validate(value)]).toEqual([value, code]);
}

describe('DateBrRule', () => {
  it('aceita datas existentes no formato DD/MM/AAAA', () => {
    check(new DateBrRule(), 'invalid.date', ['25/12/2026', '29/02/2024', '01/01/0001'], [
      '31/04/2026', '29/02/2026', '00/01/2026', '01/13/2026', '1/1/2026', '2026-12-25', '25-12-2026',
      new Date(), 20261225,
    ]);
  });
});

describe('DateTimeRule', () => {
  it('aceita ISO 8601 com fuso obrigatório e Date válido', () => {
    check(
      new DateTimeRule(),
      'invalid.datetime',
      ['2026-12-25T21:00:00-03:00', '2026-12-25T21:00Z', '2026-12-25T21:00:00.123Z', '2026-12-25T21:00:00.123456789+05:30',
        '2024-02-29T23:59:59+14:00', new Date()],
      [
        '2026-12-25T21:00:00', // sem fuso
        '2026-12-25 21:00:00Z',
        '2026-12-25',
        '2026-02-30T10:00:00Z',
        '2026-12-25T24:00:00Z',
        '2026-12-25T21:60:00Z',
        '2026-12-25T21:00:60Z',
        '2026-12-25T21:00:00+15:00',
        '2026-12-25T21:00:00+03:60',
        '2026-12-25T21:00:00+0300',
        new Date(NaN),
        1735164000000,
      ],
    );
  });
});

describe('PastDateRule e FutureDateRule', () => {
  // Agora: 25/12/2026 às 12:00 UTC.
  beforeEach(() => {
    jest.useFakeTimers({ now: Date.UTC(2026, 11, 25, 12) });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('em datas sem hora, comparam o dia: hoje não é passado nem futuro', () => {
    check(new PastDateRule(), 'date.not.past', ['2026-12-24', '1990-05-10'], ['2026-12-25', '2026-12-26']);
    check(new FutureDateRule(), 'date.not.future', ['2026-12-26', '2100-01-01'], ['2026-12-25', '2026-12-24']);
  });

  it('em data e hora e em Date, comparam o instante, considerando o fuso', () => {
    check(new PastDateRule(), 'date.not.past', ['2026-12-25T11:59:59Z', '2026-12-25T08:59:00-03:00', new Date(Date.UTC(2026, 11, 25, 11))], [
      '2026-12-25T12:00:00Z', // agora mesmo
      '2026-12-25T09:00:01-03:00',
      new Date(Date.UTC(2026, 11, 25, 13)),
    ]);
    check(new FutureDateRule(), 'date.not.future', ['2026-12-25T12:00:01Z', new Date(Date.UTC(2026, 11, 26))], [
      '2026-12-25T12:00:00Z',
      new Date(Date.UTC(2026, 11, 24)),
    ]);
  });

  it('devolvem invalid.date quando o valor não é uma data', () => {
    for (const rule of [new PastDateRule(), new FutureDateRule()]) {
      for (const value of ['25/12/2026', '2026-02-30', 'ontem', new Date(NaN), 0]) {
        expect(rule.validate(value)).toBe('invalid.date');
      }
    }
  });
});
