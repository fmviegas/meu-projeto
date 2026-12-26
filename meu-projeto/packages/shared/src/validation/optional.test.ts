import { describe, expect, it } from '@jest/globals';
import * as shared from '../index';
import {
  AgeRule,
  AnyOfRule,
  CustomRule,
  EachRule,
  EqualsRule,
  MaxDateRule,
  MinDateRule,
  RequiredIfRule,
  WhenRule,
  CepRule,
  CnpjRule,
  CpfRule,
  DateBrRule,
  DateRule,
  DateTimeRule,
  EmailRule,
  FutureDateRule,
  InRule,
  IntegerRule,
  isEmpty,
  MaxLengthRule,
  MaxRule,
  MinLengthRule,
  MinRule,
  PastDateRule,
  PatternRule,
  PersonNameRule,
  PhoneBrRule,
  PrecisionRule,
  RangeLengthRule,
  RangeRule,
  RequiredRule,
  StrongPasswordRule,
  UrlRule,
  UuidRule,
  type ValidationRule,
} from '../index';

const empties = [null, undefined, '', '   ', '\t\n'];

/** Uma instância de cada regra, exceto a RequiredRule. */
const optionalRules: Record<string, ValidationRule> = {
  EmailRule: new EmailRule(),
  MinLengthRule: new MinLengthRule(3),
  MaxLengthRule: new MaxLengthRule(3),
  RangeLengthRule: new RangeLengthRule(2, 3),
  IntegerRule: new IntegerRule(),
  MinRule: new MinRule(1),
  MaxRule: new MaxRule(1),
  RangeRule: new RangeRule(1, 2),
  PrecisionRule: new PrecisionRule(2),
  PatternRule: new PatternRule(/^x$/),
  PersonNameRule: new PersonNameRule({ fullName: true }),
  InRule: new InRule(['a']),
  UuidRule: new UuidRule(),
  UrlRule: new UrlRule(),
  StrongPasswordRule: new StrongPasswordRule(),
  CpfRule: new CpfRule(),
  CnpjRule: new CnpjRule(),
  CepRule: new CepRule(),
  PhoneBrRule: new PhoneBrRule(),
  DateRule: new DateRule(),
  DateBrRule: new DateBrRule(),
  DateTimeRule: new DateTimeRule(),
  AgeRule: new AgeRule(18, 60),
  PastDateRule: new PastDateRule(),
  FutureDateRule: new FutureDateRule(),
  MinDateRule: new MinDateRule('2026-01-01'),
  MaxDateRule: new MaxDateRule('2026-01-01'),
  EqualsRule: new EqualsRule('x'),
  CustomRule: new CustomRule(() => false, 'never'),
  AnyOfRule: new AnyOfRule([new CpfRule(), new CnpjRule()], 'invalid.document'),
  EachRule: new EachRule([new EmailRule()]),
  // WhenRule e RequiredIfRule repassam o valor às regras de dentro: vazio só falha se houver uma RequiredRule ativa.
  WhenRule: new WhenRule(true, [new EmailRule()]),
  RequiredIfRule: new RequiredIfRule(false),
};

describe('convenção de campo opcional', () => {
  it('isEmpty considera vazios null, undefined e texto em branco, e nada mais', () => {
    for (const value of empties) expect(isEmpty(value)).toBe(true);
    for (const value of [0, false, NaN, [], {}, 'a', ' a ']) expect(isEmpty(value)).toBe(false);
  });

  it.each(Object.entries(optionalRules))('%s aprova valores vazios', (_, rule) => {
    for (const value of empties) expect(rule.validate(value)).toBeNull();
  });

  it('só a RequiredRule reprova valores vazios', () => {
    const required = new RequiredRule();
    for (const value of empties) expect(required.validate(value)).toBe('required');
  });

  it('todas as regras exportadas estão nesta lista', () => {
    const exported = Object.keys(shared).filter(name => name.endsWith('Rule') && name !== 'RequiredRule');
    expect(exported.sort()).toEqual(Object.keys(optionalRules).sort());
  });
});
