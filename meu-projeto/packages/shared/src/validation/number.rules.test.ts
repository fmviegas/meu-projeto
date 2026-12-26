import { describe, expect, it } from '@jest/globals';
import { IntegerRule, MaxRule, MinRule, RangeRule, type ValidationRule } from '../index';

function check(rule: ValidationRule, code: string, valid: unknown[], invalid: unknown[]): void {
  for (const value of valid) expect([value, rule.validate(value)]).toEqual([value, null]);
  for (const value of invalid) expect([value, rule.validate(value)]).toEqual([value, code]);
}

describe('IntegerRule', () => {
  it('aceita inteiros seguros e rejeita decimais, textos e não finitos', () => {
    check(new IntegerRule(), 'invalid.integer', [0, -5, 42, Number.MAX_SAFE_INTEGER], [
      1.5, NaN, Infinity, '1', 2 ** 53, true,
    ]);
  });
});

describe('MinRule, MaxRule e RangeRule', () => {
  it('incluem os limites e rejeitam o que não é número finito', () => {
    check(new MinRule(0), 'min.value', [0, 0.1, 100], [-0.1, '5', NaN, Infinity]);
    check(new MaxRule(10), 'max.value', [10, -3, 9.99], [10.01, '5', NaN, -Infinity]);
    check(new RangeRule(1.5, 2.5), 'range.value', [1.5, 2, 2.5], [1.49, 2.51, '2', NaN]);
    check(new RangeRule(3, 3), 'range.value', [3], [2, 4]);
  });

  it('rejeitam limites não finitos e mínimo maior que o máximo', () => {
    expect(() => new MinRule(NaN)).toThrow(RangeError);
    expect(() => new MaxRule(Infinity)).toThrow(RangeError);
    expect(() => new RangeRule(0, NaN)).toThrow(RangeError);
    expect(() => new RangeRule(5, 4)).toThrow(RangeError);
  });
});
