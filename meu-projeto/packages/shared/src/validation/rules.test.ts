import { afterEach, describe, expect, it, jest } from '@jest/globals';
import {
  AgeRule,
  DateRule,
  EmailRule,
  MaxLengthRule,
  MinLengthRule,
  RangeLengthRule,
  RequiredRule,
  type ValidationRule,
} from '../index';

function check(rule: ValidationRule, code: string, valid: unknown[], invalid: unknown[]): void {
  for (const value of valid) expect([value, rule.validate(value)]).toEqual([value, null]);
  for (const value of invalid) expect([value, rule.validate(value)]).toEqual([value, code]);
}

describe('RequiredRule', () => {
  it('aceita zero e falso, mas rejeita valores vazios', () => {
    check(new RequiredRule(), 'required', [0, false, 'a', [0]], [null, undefined, '', ' \t', []]);
  });
});

describe('EmailRule', () => {
  it('verifica o formato da parte local e do domínio', () => {
    check(
      new EmailRule(),
      'invalid.email',
      ['ana@example.org', 'ana.silva+dev@sub.example.com.br'],
      [2, 'ana', 'a@b', '@a.org', 'a@@b.org', 'a b@c.org', 'a..b@c.org',
        'a@-b.com', 'a@b..com', 'a@b.org ', '<ana>@b.org', `${'a'.repeat(65)}@b.org`,
        `a@${'b'.repeat(250)}.org`],
    );
  });
});

describe('regras de comprimento', () => {
  it('incluem os limites e rejeitam tipos incorretos', () => {
    check(new MinLengthRule(2), 'min.length', ['ab', 'abc'], ['a', ['a', 'b']]);
    check(new MaxLengthRule(2), 'max.length', ['ab'], ['abc', 2]);
    check(new RangeLengthRule(2, 4), 'range.length', ['ab', 'abc', 'abcd'], ['a', 'abcde', {}]);
    check(new RangeLengthRule(1, 1), 'range.length', ['a'], ['ab', 7]);
  });
});

describe('DateRule', () => {
  it('rejeita datas inexistentes e formatos ambíguos', () => {
    check(
      new DateRule(),
      'invalid.date',
      [new Date(0), '2000-02-29', '2024-12-31', '0001-01-01'],
      [0, new Date(NaN), '1900-02-29', '2024-04-31', '2024-13-01', '2024-01-00',
        '31/12/2024', '2024-1-1', '2024-12-31T00:00:00Z'],
    );
  });
});

describe('AgeRule', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('compara anos completos no aniversário mínimo e máximo', () => {
    jest.useFakeTimers({ now: Date.UTC(2026, 5, 15) });
    check(
      new AgeRule(18, 60),
      'age.range',
      ['2008-06-15', new Date('1966-06-15'), '1965-06-16'],
      ['2008-06-16', '1965-06-15', '2000-02-31', new Date(NaN), 18],
    );
    check(new AgeRule(0, 0), 'age.range', ['2026-06-15'], ['2026-06-16']);
  });

  it('em ano comum, o aniversário de 29 de fevereiro ocorre em 1º de março', () => {
    jest.useFakeTimers({ now: Date.UTC(2026, 1, 28) });
    const rule = new AgeRule(18, 18);
    expect(rule.validate('2008-02-29')).toBe('age.range');

    jest.setSystemTime(Date.UTC(2026, 2, 1));
    expect(rule.validate('2008-02-29')).toBeNull();
  });
});

describe('limites inválidos', () => {
  it('falham na configuração das regras', () => {
    expect(() => new MinLengthRule(-1)).toThrow(RangeError);
    expect(() => new MaxLengthRule(1.5)).toThrow(RangeError);
    expect(() => new RangeLengthRule(5, 4)).toThrow(RangeError);
    expect(() => new AgeRule(20, 10)).toThrow(RangeError);
    expect(() => new AgeRule(NaN, 20)).toThrow(RangeError);
  });
});
