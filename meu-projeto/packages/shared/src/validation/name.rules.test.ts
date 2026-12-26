import { describe, expect, it } from '@jest/globals';
import { PersonNameRule } from '../index';

describe('PersonNameRule', () => {
  const full = ['Ana Silva', 'José da Conceição', "Joana D'Arc", 'Maria Sant’Anna', 'Ana-Lívia Souza', 'João Silva Jr.', 'Jose\u0301 Souza', '李 小龙'];
  const invalid = ['Ana 2', 'Jo@o Silva', ' Ana Silva', 'Ana Silva ', 'Ana  Silva', '-Ana', "Ana'", '<b>Ana</b>', '.', 42];

  it.each([...full, 'Ana'])('aceita %s', name => {
    expect(new PersonNameRule().validate(name)).toBeNull();
  });

  it.each(invalid)('rejeita %p', name => {
    expect(new PersonNameRule().validate(name)).toBe('invalid.name');
    expect(new PersonNameRule({ fullName: true }).validate(name)).toBe('invalid.name');
  });

  it('com fullName, exige nome e sobrenome', () => {
    const rule = new PersonNameRule({ fullName: true });

    for (const name of full) expect([name, rule.validate(name)]).toEqual([name, null]);
    expect(rule.validate('Ana')).toBe('invalid.name');
  });

  it('aprova o vazio', () => {
    for (const value of [null, undefined, '', '  ']) expect(new PersonNameRule().validate(value)).toBeNull();
  });

  it('responde rápido a um texto longo que quase casa', () => {
    const start = performance.now();

    expect(new PersonNameRule().validate(`${'a'.repeat(50_000)}!`)).toBe('invalid.name');
    expect(performance.now() - start).toBeLessThan(1000);
  });
});
