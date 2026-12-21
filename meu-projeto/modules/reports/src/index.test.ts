import { describe, expect, it } from '@jest/globals';
import { MODULE_NAME, moduleInfo } from './index';

describe('reports', () => {
  it('exposes the module name', () => {
    expect(MODULE_NAME).toBe('reports');
  });

  it('reports that the module is ready', () => {
    expect(moduleInfo()).toBe('reports module is ready');
  });
});
