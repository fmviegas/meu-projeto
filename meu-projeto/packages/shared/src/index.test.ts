import { describe, expect, it } from '@jest/globals';
import { MODULE_NAME, moduleInfo } from './index';

describe('shared', () => {
  it('exposes the module name', () => {
    expect(MODULE_NAME).toBe('shared');
  });

  it('reports that the module is ready', () => {
    expect(moduleInfo()).toBe('shared module is ready');
  });
});
