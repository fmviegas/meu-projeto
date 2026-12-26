import { isEmpty } from './empty';
import type { ValidationRule } from './validation-rule.interface';

export interface PersonNameOptions {
  /** Exige nome e sobrenome. Padrão: false, porque há pessoas com um nome só. */
  readonly fullName?: boolean;
}

// Letras de qualquer alfabeto, com hífen ou apóstrofo no meio e ponto no fim (Jr.).
const part = "\\p{L}[\\p{L}\\p{M}]*(?:['’-]\\p{L}[\\p{L}\\p{M}]*)*\\.?";
const anyName = new RegExp(`^${part}(?: ${part})*$`, 'u');
const fullName = new RegExp(`^${part}(?: ${part})+$`, 'u');

/**
 * Nome de pessoa: letras (com acentos), hífen, apóstrofo e abreviações com ponto. Rejeita números,
 * símbolos e espaços sobrando (no começo, no fim ou repetidos).
 */
export class PersonNameRule implements ValidationRule {
  private readonly pattern: RegExp;

  constructor(options: PersonNameOptions = {}) {
    this.pattern = options.fullName ? fullName : anyName;
  }

  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
    return typeof value === 'string' && this.pattern.test(value) ? null : 'invalid.name';
  }
}
