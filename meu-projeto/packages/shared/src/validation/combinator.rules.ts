import { RequiredRule } from './basic.rules';
import { isEmpty } from './empty';
import type { ValidationRule } from './validation-rule.interface';

type Rules = readonly ValidationRule[];

function checkRules(rules: Rules): void {
  if (rules.length === 0) throw new RangeError('Expected at least one rule');
}

/** Código da primeira regra que falhar, ou null se todas passarem. */
function firstFailure(rules: Rules, value: unknown): string | null {
  for (const rule of rules) {
    const code = rule.validate(value);
    if (code !== null) return code;
  }
  return null;
}

/**
 * Regra a partir de uma função, sem precisar de uma classe:
 * `new CustomRule(value => value % 2 === 0, 'not.even')`. A função só recebe valores não vazios.
 */
export class CustomRule<T = unknown> implements ValidationRule {
  constructor(private readonly passes: (value: T) => boolean, private readonly code: string) {
    if (code === '') throw new RangeError('Expected an error code');
  }

  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
    return this.passes(value as T) ? null : this.code;
  }
}

/**
 * Passa se pelo menos uma das regras passar. Se nenhuma passar, devolve `code`, e não o código
 * de cada regra: `new AnyOfRule([new CpfRule(), new CnpjRule()], 'invalid.document')`.
 */
export class AnyOfRule implements ValidationRule {
  constructor(private readonly rules: Rules, private readonly code: string) {
    checkRules(rules);
  }

  validate(value: unknown): string | null {
    return this.rules.some(rule => rule.validate(value) === null) ? null : this.code;
  }
}

/**
 * Aplica as regras a cada item de uma lista: `new EachRule([new RequiredRule(), new EmailRule()])`.
 * Devolve o código da primeira falha encontrada, sem o índice do item, para que o código sirva de
 * chave de tradução. Um valor que não é lista recebe `invalid.array`. Para exigir itens, use a
 * RequiredRule no campo: ela reprova a lista vazia.
 */
export class EachRule implements ValidationRule {
  constructor(private readonly rules: Rules) {
    checkRules(rules);
  }

  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
    if (!Array.isArray(value)) return 'invalid.array';
    for (const item of value) {
      const code = firstFailure(this.rules, item);
      if (code !== null) return code;
    }
    return null;
  }
}

type Condition = boolean | (() => boolean);

/**
 * Só aplica as regras quando a condição for verdadeira. A condição costuma depender de outro
 * campo: `new WhenRule(() => props.type === 'company', [new RequiredRule(), new CnpjRule()])`.
 * Devolve o código da primeira regra que falhar. Ao contrário das outras regras, não aprova o
 * valor vazio por conta própria, para que uma RequiredRule dentro dela funcione.
 */
export class WhenRule implements ValidationRule {
  constructor(private readonly condition: Condition, private readonly rules: Rules) {
    checkRules(rules);
  }

  validate(value: unknown): string | null {
    const active = typeof this.condition === 'function' ? this.condition() : this.condition;
    return active ? firstFailure(this.rules, value) : null;
  }
}

/** Obrigatório só quando a condição for verdadeira. Atalho para `new WhenRule(condição, [new RequiredRule()])`. */
export class RequiredIfRule extends WhenRule {
  constructor(condition: Condition) {
    super(condition, [new RequiredRule()]);
  }
}
