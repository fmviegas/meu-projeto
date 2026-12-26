import { isEmpty } from './empty';
import type { ValidationRule } from './validation-rule.interface';

/** Texto que casa com a expressão regular. As flags `g` e `y` são ignoradas, porque guardam estado entre chamadas. */
export class PatternRule implements ValidationRule {
  private readonly pattern: RegExp;

  constructor(pattern: RegExp, private readonly code = 'invalid.format') {
    this.pattern = new RegExp(pattern.source, pattern.flags.replace(/[gy]/g, ''));
  }

  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
    return typeof value === 'string' && this.pattern.test(value) ? null : this.code;
  }
}

/** O valor tem de ser um dos permitidos (comparação com `===`, exceto NaN, que é igual a NaN). */
export class InRule implements ValidationRule {
  constructor(private readonly allowed: readonly unknown[], private readonly code = 'not.allowed') {
    if (allowed.length === 0) throw new RangeError('Expected at least one allowed value');
  }

  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
    return this.allowed.includes(value) ? null : this.code;
  }
}

/**
 * O valor tem de ser igual ao esperado, que costuma ser outro campo: confirmação de senha ou de
 * e-mail, `new EqualsRule(props.password)`. Comparação com `===`; dois Date são iguais quando
 * marcam o mesmo instante.
 */
export class EqualsRule implements ValidationRule {
  constructor(private readonly expected: unknown, private readonly code = 'not.match') {}

  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
    const { expected } = this;
    const same =
      value instanceof Date && expected instanceof Date
        ? value.getTime() === expected.getTime()
        : value === expected;
    return same ? null : this.code;
  }
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-([1-8])[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** UUID das versões 1 a 8 (RFC 9562), com hífens. Com `version`, só aquela versão. */
export class UuidRule implements ValidationRule {
  constructor(private readonly version?: number) {
    if (version !== undefined && !(Number.isInteger(version) && version >= 1 && version <= 8)) {
      throw new RangeError('Expected a UUID version from 1 to 8');
    }
  }

  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
    const match = typeof value === 'string' ? uuid.exec(value) : null;
    const valid = match !== null && (this.version === undefined || +match[1] === this.version);
    return valid ? null : 'invalid.uuid';
  }
}

export interface UrlRuleOptions {
  /** Protocolos aceitos, sem os dois pontos. Padrão: http e https. */
  readonly protocols?: readonly string[];
}

/** URL absoluta com um dos protocolos permitidos e um host. O padrão (http e https) bloqueia `javascript:`. */
export class UrlRule implements ValidationRule {
  private readonly protocols: readonly string[];

  constructor({ protocols = ['http', 'https'] }: UrlRuleOptions = {}) {
    if (protocols.length === 0) throw new RangeError('Expected at least one protocol');
    this.protocols = protocols.map(protocol => protocol.toLowerCase().replace(/:$/, ''));
  }

  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
    if (typeof value !== 'string' || value.length > 2048 || /\s/.test(value)) return 'invalid.url';

    let url: URL;
    try {
      url = new URL(value);
    } catch {
      return 'invalid.url';
    }
    const valid = this.protocols.includes(url.protocol.slice(0, -1)) && url.hostname !== '';
    return valid ? null : 'invalid.url';
  }
}
