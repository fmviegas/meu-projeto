import { describe, expect, it } from '@jest/globals';
import {
  AnyOfRule,
  CnpjRule,
  CpfRule,
  CustomRule,
  DateRule,
  EachRule,
  EmailRule,
  Entity,
  EqualsRule,
  InRule,
  MaxDateRule,
  MinDateRule,
  MinLengthRule,
  RequiredIfRule,
  RequiredRule,
  StrongPasswordRule,
  ValidationException,
  Validator,
  WhenRule,
  type EntityProps,
  type ValidationRule,
} from '../index';

function check(rule: ValidationRule, code: string, valid: unknown[], invalid: unknown[]): void {
  for (const value of valid) expect([value, rule.validate(value)]).toEqual([value, null]);
  for (const value of invalid) expect([value, rule.validate(value)]).toEqual([value, code]);
}

describe('CustomRule', () => {
  it('usa a função e o código informados', () => {
    check(new CustomRule<number>(value => value % 2 === 0, 'not.even'), 'not.even', [0, 2, -4], [1, 3]);
  });

  it('não chama a função para valores vazios', () => {
    const calls: unknown[] = [];
    const rule = new CustomRule(value => calls.push(value) > 0, 'x');
    rule.validate(null);
    rule.validate('');
    rule.validate('a');
    expect(calls).toEqual(['a']);
  });

  it('exige um código de erro', () => {
    expect(() => new CustomRule(() => true, '')).toThrow(RangeError);
  });
});

describe('AnyOfRule', () => {
  const document = new AnyOfRule([new CpfRule(), new CnpjRule()], 'invalid.document');

  it('passa se uma das regras passar e, se nenhuma passar, devolve o próprio código', () => {
    check(document, 'invalid.document', ['529.982.247-25', '11.222.333/0001-81', '12ABC34501DE35'], [
      '529.982.247-24',
      '11.222.333/0001-82',
      'abc',
    ]);
  });

  it('exige ao menos uma regra', () => {
    expect(() => new AnyOfRule([], 'x')).toThrow(RangeError);
  });
});

describe('EachRule', () => {
  const emails = new EachRule([new RequiredRule(), new EmailRule()]);

  it('aplica as regras a cada item e devolve a primeira falha', () => {
    check(emails, 'invalid.email', [[], ['ana@example.com', 'bia@example.org']], [['ana@example.com', 'bia']]);
    expect(emails.validate(['ana@example.com', '', 'bia'])).toBe('required');
  });

  it('rejeita o que não é lista', () => {
    expect(emails.validate('ana@example.com')).toBe('invalid.array');
    expect(emails.validate({ 0: 'ana@example.com' })).toBe('invalid.array');
  });

  it('exige ao menos uma regra', () => {
    expect(() => new EachRule([])).toThrow(RangeError);
  });
});

describe('WhenRule e RequiredIfRule', () => {
  it('aplicam as regras só quando a condição é verdadeira', () => {
    const cnpj = [new RequiredRule(), new CnpjRule()];

    expect(new WhenRule(true, cnpj).validate('')).toBe('required');
    expect(new WhenRule(true, cnpj).validate('123')).toBe('invalid.cnpj');
    expect(new WhenRule(true, cnpj).validate('11.222.333/0001-81')).toBeNull();
    expect(new WhenRule(false, cnpj).validate('123')).toBeNull();
  });

  it('avaliam a condição a cada validação', () => {
    let company = false;
    const rule = new RequiredIfRule(() => company);

    expect(rule.validate('')).toBeNull();
    company = true;
    expect(rule.validate('')).toBe('required');
    expect(rule.validate('valor')).toBeNull();
  });

  it('exigem ao menos uma regra', () => {
    expect(() => new WhenRule(true, [])).toThrow(RangeError);
  });
});

describe('EqualsRule', () => {
  it('compara com ===, e Date pelo instante', () => {
    check(new EqualsRule('Senha#123'), 'not.match', ['Senha#123'], ['senha#123', 'Senha#1234', 123]);
    check(new EqualsRule(1), 'not.match', [1], ['1', 2]);
    check(new EqualsRule(new Date(0)), 'not.match', [new Date(0)], [new Date(1), 0]);
    check(new EqualsRule('a', 'email.not.match'), 'email.not.match', ['a'], ['b']);
  });

  it('com o esperado vazio, só passa outro valor vazio', () => {
    expect(new EqualsRule(undefined).validate('Senha#123')).toBe('not.match');
    expect(new EqualsRule(undefined).validate('')).toBeNull();
  });
});

describe('MinDateRule e MaxDateRule', () => {
  it('incluem o limite e aceitam Date, AAAA-MM-DD e ISO 8601 no valor e no limite', () => {
    check(new MinDateRule('2026-12-25'), 'date.min', ['2026-12-25', '2027-01-01', '2026-12-25T00:00:00Z', new Date(Date.UTC(2026, 11, 26))], [
      '2026-12-24',
      '2026-12-24T23:59:59Z',
      '2026-12-25T00:00:00+01:00', // 24/12 às 23:00 UTC
    ]);
    check(new MaxDateRule(new Date(Date.UTC(2026, 11, 25))), 'date.max', ['2026-12-25', '2026-01-01'], ['2026-12-26', '2026-12-25T00:00:01Z']);
  });

  it('devolvem invalid.date quando o valor não é uma data', () => {
    expect(new MinDateRule('2026-01-01').validate('31/12/2026')).toBe('invalid.date');
    expect(new MaxDateRule('2026-01-01').validate(new Date(NaN))).toBe('invalid.date');
  });

  it('passam quando o limite está vazio ou não é uma data, para não quebrar a validação', () => {
    for (const limit of [undefined, null, '', 'ontem', new Date(NaN)]) {
      expect(new MinDateRule(limit).validate('2026-12-25')).toBeNull();
      expect(new MaxDateRule(limit).validate('2026-12-25')).toBeNull();
    }
  });
});

/** Cenário completo: uma entidade cujas regras dependem de outros campos. */
interface AccountProps extends EntityProps {
  readonly type: 'person' | 'company';
  readonly document: string;
  readonly companyName?: string;
  readonly emails: string[];
  readonly password: string;
  readonly passwordConfirmation: string;
  readonly trialStart?: string;
  readonly trialEnd?: string;
}

class Account extends Entity<AccountProps> {
  constructor(props: AccountProps) {
    super(props);
  }

  protected validate(): void {
    const p = this.props;
    const company = p.type === 'company';
    Validator.validate([
      { fieldCode: 'account.type', value: p.type, rules: [new RequiredRule(), new InRule(['person', 'company'])] },
      {
        fieldCode: 'account.document',
        value: p.document,
        rules: [
          new RequiredRule(),
          new WhenRule(!company, [new CpfRule()]),
          new WhenRule(company, [new CnpjRule()]),
        ],
      },
      { fieldCode: 'account.companyName', value: p.companyName, rules: [new RequiredIfRule(company), new MinLengthRule(2)] },
      { fieldCode: 'account.emails', value: p.emails, rules: [new RequiredRule(), new EachRule([new RequiredRule(), new EmailRule()])] },
      { fieldCode: 'account.password', value: p.password, rules: [new RequiredRule(), new StrongPasswordRule()] },
      { fieldCode: 'account.passwordConfirmation', value: p.passwordConfirmation, rules: [new RequiredRule(), new EqualsRule(p.password)] },
      { fieldCode: 'account.trialStart', value: p.trialStart, rules: [new DateRule()] },
      { fieldCode: 'account.trialEnd', value: p.trialEnd, rules: [new DateRule(), new MinDateRule(p.trialStart)] },
    ]);
  }
}

function codes(props: AccountProps): string[] {
  try {
    new Account(props);
  } catch (exception) {
    if (exception instanceof ValidationException) return exception.errors.map(error => error.fullCode);
    throw exception;
  }
  return [];
}

describe('regras entre campos numa entidade', () => {
  const person: AccountProps = {
    type: 'person',
    document: '529.982.247-25',
    emails: ['ana@example.com'],
    password: 'Senha#123',
    passwordConfirmation: 'Senha#123',
    trialStart: '2026-12-01',
    trialEnd: '2026-12-31',
  };

  it('aceita uma pessoa e uma empresa válidas', () => {
    expect(codes(person)).toEqual([]);
    expect(codes({ ...person, type: 'company', document: '12.ABC.345/01DE-35', companyName: 'Acme' })).toEqual([]);
  });

  it('o documento e a razão social dependem do tipo', () => {
    expect(codes({ ...person, type: 'company' })).toEqual(['account.document.invalid.cnpj', 'account.companyName.required']);
    expect(codes({ ...person, document: '11.222.333/0001-81' })).toEqual(['account.document.invalid.cpf']);
  });

  it('acusa a confirmação de senha diferente, o e-mail inválido da lista e o fim antes do início', () => {
    expect(
      codes({ ...person, passwordConfirmation: 'Senha#124', emails: ['ana@example.com', 'bia'], trialEnd: '2026-11-30' }),
    ).toEqual(['account.emails.invalid.email', 'account.passwordConfirmation.not.match', 'account.trialEnd.date.min']);
  });

  it('com o início inválido, só o início é acusado', () => {
    expect(codes({ ...person, trialStart: '2026-02-30' })).toEqual(['account.trialStart.invalid.date']);
  });
});
