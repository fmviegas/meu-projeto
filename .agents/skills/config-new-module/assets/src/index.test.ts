import { describe, expect, it } from '@jest/globals';
import { MODULE_NAME, moduleInfo } from './index';

describe('__MODULE_NAME__', () => {
  it('exposes the module name', () => {
    expect(MODULE_NAME).toBe('__MODULE_NAME__');
  });

  it('reports that the module is ready', () => {
    expect(moduleInfo()).toBe('__MODULE_NAME__ module is ready');
  });
});
