import { describe, expect, it } from '@jest/globals';
import { StrongPasswordRule } from '../index';

describe('StrongPasswordRule', () => {
  const rule = new StrongPasswordRule();

  it('aceita senhas com 8 a 128 caracteres, maiúscula, minúscula, número e símbolo', () => {
    for (const value of ['Senha#123', 'Ação forte 9!', `Aa1!${'x'.repeat(124)}`]) {
      expect(rule.validate(value)).toBeNull();
    }
  });

  it('devolve o código da primeira exigência que falhar', () => {
    expect(rule.validate('Aa1!')).toBe('min.length');
    expect(rule.validate(`Aa1!${'x'.repeat(125)}`)).toBe('max.length');
    expect(rule.validate('senha#123')).toBe('missing.uppercase');
    expect(rule.validate('SENHA#123')).toBe('missing.lowercase');
    expect(rule.validate('Senha#abc')).toBe('missing.digit');
    expect(rule.validate('Senha 123')).toBe('missing.symbol');
    expect(rule.validate(12345678)).toBe('invalid.password');
  });

  it('reconhece letras acentuadas como maiúsculas e minúsculas', () => {
    expect(rule.validate('ÇÃO#1234a')).toBeNull();
    expect(rule.validate('ção#1234')).toBe('missing.uppercase');
  });

  it('permite ajustar o tamanho e desligar exigências', () => {
    const pin = new StrongPasswordRule({ minLength: 4, maxLength: 6, uppercase: false, lowercase: false, symbol: false });
    expect(pin.validate('1234')).toBeNull();
    expect(pin.validate('123')).toBe('min.length');
    expect(pin.validate('1234567')).toBe('max.length');
    expect(pin.validate('abcd')).toBe('missing.digit');

    const relaxed = new StrongPasswordRule({ minLength: 12, digit: false, symbol: false });
    expect(relaxed.validate('SenhaSemNumero')).toBeNull();
  });

  it('rejeita limites inválidos na configuração', () => {
    expect(() => new StrongPasswordRule({ minLength: 10, maxLength: 5 })).toThrow(RangeError);
    expect(() => new StrongPasswordRule({ minLength: -1 })).toThrow(RangeError);
  });
});
