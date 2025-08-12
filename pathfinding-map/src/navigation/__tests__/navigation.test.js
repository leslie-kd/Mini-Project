import React from 'react';
import { InputScreen, RouteScreen } from '../../screens';

describe('Navigation Structure', () => {
  it('should have InputScreen component', () => {
    expect(InputScreen).toBeDefined();
    expect(typeof InputScreen).toBe('function');
  });

  it('should have RouteScreen component', () => {
    expect(RouteScreen).toBeDefined();
    expect(typeof RouteScreen).toBe('function');
  });

  it('should export screens from index', () => {
    const screens = require('../../screens');
    expect(screens.InputScreen).toBeDefined();
    expect(screens.RouteScreen).toBeDefined();
  });
});
