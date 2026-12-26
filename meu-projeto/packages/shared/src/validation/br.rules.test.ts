import { describe, expect, it } from '@jest/globals';
import { CepRule, CnpjRule, CpfRule, PhoneBrRule, type ValidationRule } from '../index';

function check(rule: ValidationRule, code: string, valid: unknown[], invalid: unknown[]): void {
  for (const value of valid) expect([value, rule.validate(value)]).toEqual([value, null]);
  for (const value of invalid) expect([value, rule.validate(value)]).toEqual([value, code]);
}

describe('CpfRule', () => {
  it('aceita CPFs com dígitos corretos, com ou sem máscara', () => {
    check(new CpfRule(), 'invalid.cpf', ['529.982.247-25', '52998224725', '111.444.777-35'], [
      '529.982.247-24', // segundo dígito errado
      '529.982.247-35', // primeiro dígito errado
      '111.111.111-11', // sequência repetida
      '00000000000',
      '529.982.24725', // máscara incompleta
      '529982247-25',
      '5299822472',
      '529.982.247-251',
      52998224725,
    ]);
  });
});

describe('CnpjRule', () => {
  it('aceita CNPJs numéricos com dígitos corretos, com ou sem máscara', () => {
    check(new CnpjRule(), 'invalid.cnpj', ['11.222.333/0001-81', '11222333000181'], [
      '11.222.333/0001-82',
      '11.222.333/0001-91',
      '00.000.000/0000-00',
      '11.222.333/000181',
      '1122233300018',
      11222333000181,
    ]);
  });

  it('aceita o CNPJ alfanumérico, inclusive em letras minúsculas', () => {
    check(new CnpjRule(), 'invalid.cnpj', ['12.ABC.345/01DE-35', '12ABC34501DE35', '12.abc.345/01de-35'], [
      '12.ABC.345/01DE-36',
      '12.ABC.345/01DE-3A', // os dígitos verificadores são sempre números
      'AA.AAA.AAA/AAAA-00',
      '12.AB#.345/01DE-35',
    ]);
  });
});

describe('CepRule', () => {
  it('aceita 8 dígitos com ou sem hífen', () => {
    check(new CepRule(), 'invalid.cep', ['01310-100', '01310100'], [
      '01310-10', '013101000', '01.310-100', '00000-000', '00000000', 1310100,
    ]);
  });
});

describe('PhoneBrRule', () => {
  it('aceita celulares e fixos com DDD válido, em vários formatos', () => {
    check(
      new PhoneBrRule(),
      'invalid.phone',
      ['(11) 91234-5678', '11912345678', '+55 11 91234-5678', '+5511912345678', '(21)3123-4567',
        '2131234567', '55 3123 4567', '+55 (48) 99999-0000'],
      [
        '(10) 91234-5678', // DDD inexistente
        '(23) 91234-5678',
        '(11) 81234-5678', // celular sem o 9 na frente
        '(11) 6123-4567', // fixo começando por 6
        '(11) 1234-567',
        '11 9123-45678',
        '+1 11 91234-5678',
        '5511912345678', // código do país só com +
        11912345678,
      ],
    );
  });
});
