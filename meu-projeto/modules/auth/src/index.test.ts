import { describe, expect, it } from '@jest/globals';
import { MODULE_NAME, moduleInfo } from './index';

describe('auth', () => {
  it('exposes the module name', () => {
    expect(MODULE_NAME).toBe('auth');
  });

  it('reports that the module is ready', () => {
    expect(moduleInfo()).toBe('auth module is ready');
  });
});
