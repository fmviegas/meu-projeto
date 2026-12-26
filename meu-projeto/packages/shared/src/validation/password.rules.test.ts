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
    expect(rule.validate('Aa1!')).toBe('password.min.length');
    expect(rule.validate(`Aa1!${'x'.repeat(125)}`)).toBe('password.max.length');
    expect(rule.validate('senha#123')).toBe('password.uppercase');
    expect(rule.validate('SENHA#123')).toBe('password.lowercase');
    expect(rule.validate('Senha#abc')).toBe('password.digit');
    expect(rule.validate('Senha 123')).toBe('password.symbol');
    expect(rule.validate(12345678)).toBe('invalid.password');
  });

  it('reconhece letras acentuadas como maiúsculas e minúsculas', () => {
    expect(rule.validate('ÇÃO#1234a')).toBeNull();
    expect(rule.validate('ção#1234')).toBe('password.uppercase');
  });

  it('permite ajustar o tamanho e desligar exigências', () => {
    const pin = new StrongPasswordRule({ minLength: 4, maxLength: 6, uppercase: false, lowercase: false, symbol: false });
    expect(pin.validate('1234')).toBeNull();
    expect(pin.validate('123')).toBe('password.min.length');
    expect(pin.validate('1234567')).toBe('password.max.length');
    expect(pin.validate('abcd')).toBe('password.digit');

    const relaxed = new StrongPasswordRule({ minLength: 12, digit: false, symbol: false });
    expect(relaxed.validate('SenhaSemNumero')).toBeNull();
  });

  it('rejeita limites inválidos na configuração', () => {
    expect(() => new StrongPasswordRule({ minLength: 10, maxLength: 5 })).toThrow(RangeError);
    expect(() => new StrongPasswordRule({ minLength: -1 })).toThrow(RangeError);
  });
});
