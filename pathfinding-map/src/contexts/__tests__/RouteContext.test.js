import React from 'react';
import { render, act } from '@testing-library/react-native';
import { RouteProvider, useRoute } from '../RouteContext';

// Test component to access context
const TestComponent = () => {
  const context = useRoute();
  return null;
};

// Test component with context values displayed
const ContextDisplayComponent = ({ onContextChange }) => {
  const context = useRoute();

  React.useEffect(() => {
    onContextChange(context);
  }, [context, onContextChange]);

  return null;
};

describe('RouteContext', () => {
  describe('RouteProvider', () => {
    it('should provide initial context values', () => {
      let contextValue;

      render(
        <RouteProvider>
          <ContextDisplayComponent
            onContextChange={ctx => {
              contextValue = ctx;
            }}
          />
        </RouteProvider>
      );

      expect(contextValue).toBeDefined();
      expect(contextValue.hasCalculatedRoute).toBe(false);
      expect(contextValue.isCalculatingRoute).toBe(false);
      expect(contextValue.routeData).toBe(null);
      expect(contextValue.startLocation).toBe(null);
      expect(contextValue.endLocation).toBe(null);
      expect(contextValue.routeCoordinates).toBe(null);
      expect(contextValue.routeError).toBe(null);
      expect(contextValue.isRouteTabAccessible).toBe(false);
    });

    it('should provide context methods', () => {
      let contextValue;

      render(
        <RouteProvider>
          <ContextDisplayComponent
            onContextChange={ctx => {
              contextValue = ctx;
            }}
          />
        </RouteProvider>
      );

      expect(typeof contextValue.setRoute).toBe('function');
      expect(typeof contextValue.clearRoute).toBe('function');
      expect(typeof contextValue.setCalculationStatus).toBe('function');
      expect(typeof contextValue.setCalculationError).toBe('function');
      expect(typeof contextValue.getRouteSummary).toBe('function');
    });
  });

  describe('useRoute hook', () => {
    it('should throw error when used outside provider', () => {
      // Suppress console.error for this test
      const consoleSpy = jest
        .spyOn(console, 'error')
        .mockImplementation(() => {});

      expect(() => {
        render(<TestComponent />);
      }).toThrow('useRoute must be used within a RouteProvider');

      consoleSpy.mockRestore();
    });
  });

  describe('Route state management', () => {
    it('should update state when setRoute is called', () => {
      let contextValue;

      const { rerender } = render(
        <RouteProvider>
          <ContextDisplayComponent
            onContextChange={ctx => {
              contextValue = ctx;
            }}
          />
        </RouteProvider>
      );

      const mockRouteData = {
        routeData: {
          algorithm: 'astar',
          distance: 10.5,
          duration: 15,
        },
        startLocation: {
          latitude: 40.7128,
          longitude: -74.006,
          address: 'New York, NY',
        },
        endLocation: {
          latitude: 34.0522,
          longitude: -118.2437,
          address: 'Los Angeles, CA',
        },
        routeCoordinates: [
          { latitude: 40.7128, longitude: -74.006 },
          { latitude: 34.0522, longitude: -118.2437 },
        ],
      };

      act(() => {
        contextValue.setRoute(mockRouteData);
      });

      rerender(
        <RouteProvider>
          <ContextDisplayComponent
            onContextChange={ctx => {
              contextValue = ctx;
            }}
          />
        </RouteProvider>
      );

      expect(contextValue.hasCalculatedRoute).toBe(true);
      expect(contextValue.routeData).toEqual(mockRouteData.routeData);
      expect(contextValue.startLocation).toEqual(mockRouteData.startLocation);
      expect(contextValue.endLocation).toEqual(mockRouteData.endLocation);
      expect(contextValue.routeCoordinates).toEqual(
        mockRouteData.routeCoordinates
      );
      expect(contextValue.isRouteTabAccessible).toBe(true);
      expect(contextValue.routeError).toBe(null);
    });

    it('should update calculation status', () => {
      let contextValue;

      const { rerender } = render(
        <RouteProvider>
          <ContextDisplayComponent
            onContextChange={ctx => {
              contextValue = ctx;
            }}
          />
        </RouteProvider>
      );

      act(() => {
        contextValue.setCalculationStatus(true);
      });

      rerender(
        <RouteProvider>
          <ContextDisplayComponent
            onContextChange={ctx => {
              contextValue = ctx;
            }}
          />
        </RouteProvider>
      );

      expect(contextValue.isCalculatingRoute).toBe(true);
      expect(contextValue.isRouteTabAccessible).toBe(false); // Should be false when calculating
      expect(contextValue.routeError).toBe(null);
    });

    it('should handle calculation errors', () => {
      let contextValue;

      const { rerender } = render(
        <RouteProvider>
          <ContextDisplayComponent
            onContextChange={ctx => {
              contextValue = ctx;
            }}
          />
        </RouteProvider>
      );

      const errorMessage = 'Route calculation failed';

      act(() => {
        contextValue.setCalculationError(errorMessage);
      });

      rerender(
        <RouteProvider>
          <ContextDisplayComponent
            onContextChange={ctx => {
              contextValue = ctx;
            }}
          />
        </RouteProvider>
      );

      expect(contextValue.routeError).toBe(errorMessage);
      expect(contextValue.isCalculatingRoute).toBe(false);
    });

    it('should clear route data', () => {
      let contextValue;

      const { rerender } = render(
        <RouteProvider>
          <ContextDisplayComponent
            onContextChange={ctx => {
              contextValue = ctx;
            }}
          />
        </RouteProvider>
      );

      // First set some route data
      const mockRouteData = {
        routeData: { algorithm: 'astar', distance: 10.5, duration: 15 },
        startLocation: { latitude: 40.7128, longitude: -74.006 },
        endLocation: { latitude: 34.0522, longitude: -118.2437 },
        routeCoordinates: [{ latitude: 40.7128, longitude: -74.006 }],
      };

      act(() => {
        contextValue.setRoute(mockRouteData);
      });

      rerender(
        <RouteProvider>
          <ContextDisplayComponent
            onContextChange={ctx => {
              contextValue = ctx;
            }}
          />
        </RouteProvider>
      );

      expect(contextValue.hasCalculatedRoute).toBe(true);

      // Now clear the route
      act(() => {
        contextValue.clearRoute();
      });

      rerender(
        <RouteProvider>
          <ContextDisplayComponent
            onContextChange={ctx => {
              contextValue = ctx;
            }}
          />
        </RouteProvider>
      );

      expect(contextValue.hasCalculatedRoute).toBe(false);
      expect(contextValue.routeData).toBe(null);
      expect(contextValue.startLocation).toBe(null);
      expect(contextValue.endLocation).toBe(null);
      expect(contextValue.routeCoordinates).toBe(null);
      expect(contextValue.routeError).toBe(null);
      expect(contextValue.isRouteTabAccessible).toBe(false);
    });

    it('should provide route summary', () => {
      let contextValue;

      const { rerender } = render(
        <RouteProvider>
          <ContextDisplayComponent
            onContextChange={ctx => {
              contextValue = ctx;
            }}
          />
        </RouteProvider>
      );

      // Initially should return null
      expect(contextValue.getRouteSummary()).toBe(null);

      // Set route data
      const mockRouteData = {
        routeData: {
          algorithm: 'dijkstra',
          distance: 25.3,
          duration: 30,
        },
        startLocation: { latitude: 40.7128, longitude: -74.006 },
        endLocation: { latitude: 34.0522, longitude: -118.2437 },
        routeCoordinates: [
          { latitude: 40.7128, longitude: -74.006 },
          { latitude: 39.0, longitude: -76.0 },
          { latitude: 34.0522, longitude: -118.2437 },
        ],
      };

      act(() => {
        contextValue.setRoute(mockRouteData);
      });

      rerender(
        <RouteProvider>
          <ContextDisplayComponent
            onContextChange={ctx => {
              contextValue = ctx;
            }}
          />
        </RouteProvider>
      );

      const summary = contextValue.getRouteSummary();
      expect(summary).toBeDefined();
      expect(summary.algorithm).toBe('dijkstra');
      expect(summary.distance).toBe(25.3);
      expect(summary.duration).toBe(30);
      expect(summary.pointCount).toBe(3);
      expect(summary.calculatedAt).toBeDefined();
    });
  });

  describe('Route tab accessibility', () => {
    it('should be accessible when route is calculated and not calculating', () => {
      let contextValue;

      const { rerender } = render(
        <RouteProvider>
          <ContextDisplayComponent
            onContextChange={ctx => {
              contextValue = ctx;
            }}
          />
        </RouteProvider>
      );

      const mockRouteData = {
        routeData: { algorithm: 'astar', distance: 10.5, duration: 15 },
        startLocation: { latitude: 40.7128, longitude: -74.006 },
        endLocation: { latitude: 34.0522, longitude: -118.2437 },
        routeCoordinates: [{ latitude: 40.7128, longitude: -74.006 }],
      };

      act(() => {
        contextValue.setRoute(mockRouteData);
      });

      rerender(
        <RouteProvider>
          <ContextDisplayComponent
            onContextChange={ctx => {
              contextValue = ctx;
            }}
          />
        </RouteProvider>
      );

      expect(contextValue.isRouteTabAccessible).toBe(true);
    });

    it('should not be accessible when calculating', () => {
      let contextValue;

      const { rerender } = render(
        <RouteProvider>
          <ContextDisplayComponent
            onContextChange={ctx => {
              contextValue = ctx;
            }}
          />
        </RouteProvider>
      );

      act(() => {
        contextValue.setCalculationStatus(true);
      });

      rerender(
        <RouteProvider>
          <ContextDisplayComponent
            onContextChange={ctx => {
              contextValue = ctx;
            }}
          />
        </RouteProvider>
      );

      expect(contextValue.isRouteTabAccessible).toBe(false);
    });

    it('should not be accessible when no route is calculated', () => {
      let contextValue;

      render(
        <RouteProvider>
          <ContextDisplayComponent
            onContextChange={ctx => {
              contextValue = ctx;
            }}
          />
        </RouteProvider>
      );

      expect(contextValue.isRouteTabAccessible).toBe(false);
    });
  });
});
