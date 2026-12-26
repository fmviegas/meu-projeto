export const MODULE_NAME = 'auth';

export function moduleInfo(): string {
  return `${MODULE_NAME} module is ready`;
}

export * from './user';
