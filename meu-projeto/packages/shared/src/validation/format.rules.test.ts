import { describe, expect, it } from '@jest/globals';
import { InRule, PatternRule, UrlRule, UuidRule, type ValidationRule } from '../index';

function check(rule: ValidationRule, code: string, valid: unknown[], invalid: unknown[]): void {
  for (const value of valid) expect([value, rule.validate(value)]).toEqual([value, null]);
  for (const value of invalid) expect([value, rule.validate(value)]).toEqual([value, code]);
}

describe('PatternRule', () => {
  it('usa o código padrão invalid.format ou o código informado', () => {
    check(new PatternRule(/^[A-Z]{3}$/), 'invalid.format', ['ABC'], ['AB', 'abcd', 123]);
    check(new PatternRule(/^\d+$/, 'invalid.digits'), 'invalid.digits', ['0123'], ['12a']);
  });

  it('ignora as flags g e y, que dariam resultados diferentes a cada chamada', () => {
    const rule = new PatternRule(/a/gy);
    expect(rule.validate('a')).toBeNull();
    expect(rule.validate('a')).toBeNull();
    expect(new PatternRule(/abc/i).validate('ABC')).toBeNull();
  });
});

describe('InRule', () => {
  it('aceita apenas os valores permitidos, com comparação estrita', () => {
    check(new InRule(['draft', 'published', 1]), 'not.allowed', ['draft', 'published', 1], ['DRAFT', '1', 2, {}]);
    check(new InRule([NaN]), 'not.allowed', [NaN], [0]);
    check(new InRule(['a'], 'invalid.status'), 'invalid.status', ['a'], ['b']);
  });

  it('exige ao menos um valor permitido', () => {
    expect(() => new InRule([])).toThrow(RangeError);
  });
});

describe('UuidRule', () => {
  const v4 = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';
  const v7 = '01890a5d-ac96-774b-bcce-b302099a8057';
  const v1 = 'c232ab00-9414-11ec-b3c8-9f6bdeced846';

  it('aceita as versões 1 a 8, em maiúsculas ou minúsculas', () => {
    check(new UuidRule(), 'invalid.uuid', [v4, v7, v1, v4.toUpperCase()], [
      '00000000-0000-0000-0000-000000000000', // nil UUID: versão 0
      '3f2504e0-4f89-91d3-9a0c-0305e82c3301', // versão 9
      '3f2504e0-4f89-41d3-7a0c-0305e82c3301', // variante errada
      '3f2504e04f8941d39a0c0305e82c3301', // sem hífens
      `{${v4}}`,
      `${v4} `,
      42,
    ]);
  });

  it('com uma versão, aceita só aquela versão', () => {
    check(new UuidRule(4), 'invalid.uuid', [v4], [v7, v1]);
    check(new UuidRule(7), 'invalid.uuid', [v7], [v4]);
  });

  it('rejeita versões fora de 1 a 8 na configuração', () => {
    for (const version of [0, 9, 4.5, NaN]) expect(() => new UuidRule(version)).toThrow(RangeError);
  });
});

describe('UrlRule', () => {
  it('por padrão aceita só http e https com host', () => {
    check(
      new UrlRule(),
      'invalid.url',
      ['https://example.com', 'http://localhost:3000/a?b=1#c', 'https://sub.example.com.br/caminho'],
      ['example.com', 'javascript:alert(1)', 'ftp://example.com', 'https://', 'https://exa mple.com',
        ' https://example.com', `https://example.com/${'a'.repeat(2048)}`, 'mailto:ana@example.com', 42],
    );
  });

  it('aceita outros protocolos quando configurado, com ou sem os dois pontos', () => {
    check(new UrlRule({ protocols: ['FTP:', 'sftp'] }), 'invalid.url', ['ftp://files.example.com', 'sftp://host'], [
      'https://example.com',
    ]);
  });

  it('exige ao menos um protocolo', () => {
    expect(() => new UrlRule({ protocols: [] })).toThrow(RangeError);
  });
});
