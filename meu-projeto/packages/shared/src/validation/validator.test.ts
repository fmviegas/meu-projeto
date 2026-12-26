import { describe, expect, it } from '@jest/globals';
import {
  DateRule,
  DomainError,
  EmailRule,
  MaxLengthRule,
  MinLengthRule,
  RequiredRule,
  ValidationError,
  ValidationException,
  Validator,
  type ValidationField,
  type ValidationRule,
} from '../index';

function catchValidation(fields: readonly ValidationField[]): ValidationException {
  try {
    Validator.validate(fields);
  } catch (exception) {
    if (exception instanceof ValidationException) return exception;
    throw exception;
  }
  throw new Error('Validator.validate não lançou ValidationException');
}

function expectCodes(fields: readonly ValidationField[], expected: string[]): ValidationException {
  const exception = catchValidation(fields);
  expect(exception).toBeInstanceOf(DomainError);
  expect(exception.statusCode).toBe(422);
  expect(exception.errors.every(error => error instanceof ValidationError)).toBe(true);
  expect(exception.errors.map(error => error.fullCode)).toEqual(expected);
  return exception;
}

describe('Validator', () => {
  it('usa o código retornado pela regra para cada valor', () => {
    const slug: ValidationRule = {
      validate(value) {
        if (typeof value !== 'string') return 'invalid.type';
        return value.includes(' ') ? 'invalid.slug' : null;
      },
    };

    expectCodes(
      [
        { fieldCode: 'product.slug', value: 'novo produto', rules: [slug] },
        { fieldCode: 'category.slug', value: 42, rules: [slug] },
        { fieldCode: 'brand.slug', value: 'nova-marca', rules: [slug] },
      ],
      ['product.slug.invalid.slug', 'category.slug.invalid.type'],
    );
  });

  it('avalia um campo isolado sem acumular erros entre chamadas', () => {
    const email: ValidationField = {
      fieldCode: 'user.email',
      value: 'ana',
      rules: [new RequiredRule(), new MinLengthRule(6), new EmailRule()],
    };

    const exception = expectCodes([email], ['user.email.min.length', 'user.email.invalid.email']);
    expect(exception.errors[1].fieldCode).toBe('user.email');
    expect(exception.errors[1].errorCode).toBe('invalid.email');

    expect(Validator.validate([{ ...email, value: 'ana@example.com' }])).toBeUndefined();
    expectCodes([email], ['user.email.min.length', 'user.email.invalid.email']);
  });

  it('num campo vazio, só a RequiredRule falha; sem ela, o campo é opcional', () => {
    const rules = [new EmailRule(), new MinLengthRule(6)];

    expectCodes([{ fieldCode: 'user.email', value: '', rules: [new RequiredRule(), ...rules] }], ['user.email.required']);
    expect(Validator.validate([{ fieldCode: 'user.email', value: '', rules }])).toBeUndefined();
    expect(Validator.validate([{ fieldCode: 'user.email', value: null, rules }])).toBeUndefined();
    expectCodes([{ fieldCode: 'user.email', value: 'ana', rules }], ['user.email.invalid.email', 'user.email.min.length']);
  });

  it('termina sem retorno quando não há campos ou regras', () => {
    expect(Validator.validate()).toBeUndefined();
    expect(Validator.validate([])).toBeUndefined();
    expect(Validator.validate([{ fieldCode: 'user.id', value: null, rules: [] }])).toBeUndefined();
  });

  it('lança uma única exceção com as falhas de sete atributos, na ordem declarada', () => {
    const required = new RequiredRule();

    expectCodes(
      [
        { fieldCode: 'user.id', value: null, rules: [required] },
        { fieldCode: 'user.name', value: 'Al', rules: [required, new MinLengthRule(3)] },
        { fieldCode: 'user.email', value: 'ana', rules: [required, new MinLengthRule(6), new EmailRule()] },
        { fieldCode: 'user.description', value: 'Texto longo', rules: [new MaxLengthRule(5)] },
        { fieldCode: 'user.active', value: false, rules: [required] },
        { fieldCode: 'user.birthDate', value: '2024-02-29', rules: [new DateRule()] },
        { fieldCode: 'user.city', value: ' ', rules: [required, new MinLengthRule(2)] },
      ],
      [
        'user.id.required',
        'user.name.min.length',
        'user.email.min.length',
        'user.email.invalid.email',
        'user.description.max.length',
        'user.city.required',
      ],
    );
  });

  it('avalia cada regra uma vez, mesmo depois de uma falha', () => {
    const calls: unknown[] = [];
    const spy: ValidationRule = {
      validate(value) {
        calls.push(value);
        return null;
      },
    };
    const id: ValidationField = { fieldCode: 'user.id', value: null, rules: [new RequiredRule(), spy] };

    expectCodes([id], ['user.id.required']);
    expect(
      Validator.validate([{ ...id, value: 0 }, { fieldCode: 'user.active', value: false, rules: [spy] }]),
    ).toBeUndefined();
    expect(calls).toEqual([null, 0, false]);
  });

  it('não trata como erro uma regra que lança exceção: a exceção sobe como está', () => {
    const broken: ValidationRule = {
      validate() {
        throw new TypeError('regra quebrada');
      },
    };

    expect(() => Validator.validate([{ fieldCode: 'x', value: 1, rules: [broken] }])).toThrow(TypeError);
  });
});
