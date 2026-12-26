import { isEmpty } from './empty';
import type { ValidationRule } from './validation-rule.interface';

/** Rejeita sequências de um caractere só (000.000.000-00), que passam no cálculo dos dígitos. */
const repeated = /^(.)\1*$/;

/** Dígito verificador módulo 11: resto menor que 2 vira 0; os outros, 11 menos o resto. */
function mod11(values: readonly number[], weights: readonly number[]): number {
  const rest = values.reduce((sum, value, i) => sum + value * weights[i], 0) % 11;
  return rest < 2 ? 0 : 11 - rest;
}

const cpfFormat = /^(?:\d{3}\.\d{3}\.\d{3}-\d{2}|\d{11})$/;

/** CPF com os dígitos verificadores corretos, com máscara (529.982.247-25) ou sem (52998224725). */
export class CpfRule implements ValidationRule {
  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
    if (typeof value !== 'string' || !cpfFormat.test(value)) return 'invalid.cpf';

    const digits = value.replace(/\D/g, '');
    if (repeated.test(digits)) return 'invalid.cpf';
    const numbers = [...digits].map(Number);
    const first = mod11(numbers.slice(0, 9), [10, 9, 8, 7, 6, 5, 4, 3, 2]);
    const second = mod11(numbers.slice(0, 10), [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
    return numbers[9] === first && numbers[10] === second ? null : 'invalid.cpf';
  }
}

const cnpjFormat = /^(?:[0-9A-Z]{2}\.[0-9A-Z]{3}\.[0-9A-Z]{3}\/[0-9A-Z]{4}-\d{2}|[0-9A-Z]{12}\d{2})$/;
const cnpjFirstWeights = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
const cnpjSecondWeights = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

/**
 * CNPJ numérico ou alfanumérico (emitido pela Receita desde julho de 2026), com os dígitos
 * verificadores corretos, com máscara (12.ABC.345/01DE-35) ou sem. Letras minúsculas são
 * aceitas e tratadas como maiúsculas. No cálculo, cada caractere vale o código ASCII menos 48,
 * então os dígitos valem o próprio número e as letras vão de A = 17 a Z = 42.
 */
export class CnpjRule implements ValidationRule {
  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
    if (typeof value !== 'string') return 'invalid.cnpj';
    const upper = value.toUpperCase();
    if (!cnpjFormat.test(upper)) return 'invalid.cnpj';

    const chars = upper.replace(/[./-]/g, '');
    if (repeated.test(chars)) return 'invalid.cnpj';
    const values = [...chars].map(char => char.charCodeAt(0) - 48);
    const first = mod11(values.slice(0, 12), cnpjFirstWeights);
    const second = mod11(values.slice(0, 13), cnpjSecondWeights);
    return values[12] === first && values[13] === second ? null : 'invalid.cnpj';
  }
}

const cepFormat = /^\d{5}-?\d{3}$/;

/** CEP com ou sem hífen (01310-100 ou 01310100). Valida só o formato, não se o CEP existe. */
export class CepRule implements ValidationRule {
  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
    const valid = typeof value === 'string' && cepFormat.test(value) && value.replace('-', '') !== '00000000';
    return valid ? null : 'invalid.cep';
  }
}

/** DDDs em uso no Brasil (Anatel). */
const ddds = new Set([
  11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 24, 27, 28, 31, 32, 33, 34, 35, 37, 38,
  41, 42, 43, 44, 45, 46, 47, 48, 49, 51, 53, 54, 55, 61, 62, 63, 64, 65, 66, 67, 68, 69,
  71, 73, 74, 75, 77, 79, 81, 82, 83, 84, 85, 86, 87, 88, 89, 91, 92, 93, 94, 95, 96, 97, 98, 99,
]);

const phoneFormat = /^(?:\+55 ?)?(?:\((\d{2})\) ?|(\d{2}) ?)(\d{4,5})[- ]?(\d{4})$/;

/**
 * Telefone brasileiro, fixo ou celular, com DDD válido e `+55` opcional.
 * Aceita (11) 91234-5678, 11912345678, +55 11 91234-5678, (11) 3123-4567...
 * Celular tem 9 dígitos começando por 9; fixo tem 8 dígitos começando por 2 a 5.
 */
export class PhoneBrRule implements ValidationRule {
  validate(value: unknown): string | null {
    if (isEmpty(value)) return null;
    const match = typeof value === 'string' ? phoneFormat.exec(value) : null;
    if (!match) return 'invalid.phone';

    const ddd = Number(match[1] ?? match[2]);
    const number = match[3] + match[4];
    const mobile = number.length === 9 && number.startsWith('9');
    const landline = number.length === 8 && /^[2-5]/.test(number);
    return ddds.has(ddd) && (mobile || landline) ? null : 'invalid.phone';
  }
}
