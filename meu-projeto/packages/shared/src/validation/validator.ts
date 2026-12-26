import { ValidationError, ValidationException } from '../error';
import type { ValidationRule } from './validation-rule.interface';

export interface ValidationField {
  readonly fieldCode: string;
  readonly value: unknown;
  readonly rules: readonly ValidationRule[];
}

export class Validator {
  /** @throws ValidationException com todas as falhas, na ordem dos campos e das regras. */
  static validate(fields: readonly ValidationField[] = []): void {
    const errors: ValidationError[] = [];
    for (const { fieldCode, value, rules } of fields) {
      for (const rule of rules) {
        const code = rule.validate(value);
        if (code !== null) {
          errors.push(new ValidationError(fieldCode, code));
        }
      }
    }

    if (errors.length > 0) {
      throw new ValidationException(errors);
    }
  }
}
