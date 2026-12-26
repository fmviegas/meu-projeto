import type { ValidationRule } from './validation-rule.interface';

export class RequiredRule implements ValidationRule {
  validate(value: unknown): string | null {
    if (typeof value === 'string') return value.trim().length > 0 ? null : 'required';
    if (Array.isArray(value)) return value.length > 0 ? null : 'required';
    return value === null || value === undefined ? 'required' : null;
  }
}

const localAtom = /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+$/i;
const domainLabel = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;

export class EmailRule implements ValidationRule {
  validate(value: unknown): string | null {
    if (typeof value !== 'string' || value.length > 254) return 'invalid.email';
    const [local, domain, extra] = value.split('@');
    if (extra !== undefined || !domain || local.length > 64) {
      return 'invalid.email';
    }

    const labels = domain.split('.');
    const valid =
      local.split('.').every(part => localAtom.test(part)) &&
      labels.length >= 2 &&
      labels.every(label => domainLabel.test(label));
    return valid ? null : 'invalid.email';
  }
}
