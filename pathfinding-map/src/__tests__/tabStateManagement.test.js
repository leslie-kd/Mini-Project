import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { View, Text, TouchableOpacity } from 'react-native';
import { RouteProvider, useRoute } from '../contexts/RouteContext';

// Mock components
const MockInputScreen = () => {
  const { setRoute, setCalculationStatus } = useRoute();

  const handleCalculateRoute = () => {
    setCalculationStatus(true);

    // Simulate route calculation
    setTimeout(() => {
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

      setRoute(mockRouteData);
      setCalculationStatus(false);
    }, 100);
  };

  return (
    <TouchableOpacity testID="calculate-route" onPress={handleCalculateRoute}>
      <Text>Calculate Route</Text>
    </TouchableOpacity>
  );
};

const MockRouteScreen = () => {
  const { hasCalculatedRoute, isCalculatingRoute, routeError } = useRoute();

  if (isCalculatingRoute) {
    return <Text testID="loading-state">Calculating Route...</Text>;
  }

  if (routeError) {
    return <Text testID="error-state">Route Calculation Failed</Text>;
  }

  if (hasCalculatedRoute) {
    return <Text testID="route-display">Route Map with Data</Text>;
  }

  return <Text testID="empty-state">No Route Calculated</Text>;
};

// Mock tab state indicator
const MockTabStateIndicator = () => {
  const { isRouteTabAccessible, isCalculatingRoute } = useRoute();

  if (isCalculatingRoute) {
    return (
      <View testID="route-tab-calculating" style={{ opacity: 0.6 }}>
        <Text>Route Tab: Loading...</Text>
      </View>
    );
  }

  if (!isRouteTabAccessible) {
    return (
      <View testID="route-tab-disabled" style={{ opacity: 0.3 }}>
        <Text>Route Tab: Disabled</Text>
      </View>
    );
  }

  return (
    <TouchableOpacity testID="route-tab-enabled">
      <Text>Route Tab: Enabled</Text>
    </TouchableOpacity>
  );
};

// Combined test component
const TestApp = () => {
  return (
    <RouteProvider>
      <View>
        <MockInputScreen />
        <MockRouteScreen />
        <MockTabStateIndicator />
      </View>
    </RouteProvider>
  );
};

describe('Tab State Management', () => {
  it('should show disabled route tab initially', () => {
    const { getByTestId } = render(<TestApp />);

    expect(getByTestId('route-tab-disabled')).toBeTruthy();
    expect(getByTestId('empty-state')).toBeTruthy();
  });

  it('should show loading state during route calculation', async () => {
    const { getByTestId } = render(<TestApp />);

    // Start route calculation
    fireEvent.press(getByTestId('calculate-route'));

    // Should show loading state
    await waitFor(() => {
      expect(getByTestId('route-tab-calculating')).toBeTruthy();
      expect(getByTestId('loading-state')).toBeTruthy();
    });
  });

  it('should enable route tab after successful calculation', async () => {
    const { getByTestId } = render(<TestApp />);

    // Start route calculation
    fireEvent.press(getByTestId('calculate-route'));

    // Wait for calculation to complete
    await waitFor(
      () => {
        expect(getByTestId('route-tab-enabled')).toBeTruthy();
        expect(getByTestId('route-display')).toBeTruthy();
      },
      { timeout: 200 }
    );
  });

  it('should preserve route data when switching between states', async () => {
    const { getByTestId } = render(<TestApp />);

    // Calculate route
    fireEvent.press(getByTestId('calculate-route'));

    // Wait for calculation to complete
    await waitFor(
      () => {
        expect(getByTestId('route-tab-enabled')).toBeTruthy();
      },
      { timeout: 200 }
    );

    // Should still show route data
    expect(getByTestId('route-display')).toBeTruthy();
  });
});

describe('Route Screen States', () => {
  const RouteScreenWrapper = ({ routeState }) => {
    const TestRouteScreen = () => {
      const context = useRoute();

      // Override context values for testing
      React.useEffect(() => {
        if (routeState.hasCalculatedRoute) {
          context.setRoute(routeState.routeData);
        }
        if (routeState.isCalculatingRoute) {
          context.setCalculationStatus(true);
        }
        if (routeState.routeError) {
          context.setCalculationError(routeState.routeError);
        }
      }, [context]);

      return <MockRouteScreen />;
    };

    return (
      <RouteProvider>
        <TestRouteScreen />
      </RouteProvider>
    );
  };

  it('should show empty state when no route is calculated', () => {
    const { getByTestId } = render(
      <RouteScreenWrapper routeState={{ hasCalculatedRoute: false }} />
    );

    expect(getByTestId('empty-state')).toBeTruthy();
  });

  it('should show loading state during calculation', () => {
    const { getByTestId } = render(
      <RouteScreenWrapper routeState={{ isCalculatingRoute: true }} />
    );

    expect(getByTestId('loading-state')).toBeTruthy();
  });

  it('should show error state on calculation failure', () => {
    const { getByTestId } = render(
      <RouteScreenWrapper routeState={{ routeError: 'Calculation failed' }} />
    );

    expect(getByTestId('error-state')).toBeTruthy();
  });

  it('should show route display when route is calculated', () => {
    const mockRouteData = {
      routeData: { algorithm: 'astar', distance: 10.5, duration: 15 },
      startLocation: { latitude: 40.7128, longitude: -74.006 },
      endLocation: { latitude: 34.0522, longitude: -118.2437 },
      routeCoordinates: [{ latitude: 40.7128, longitude: -74.006 }],
    };

    const { getByTestId } = render(
      <RouteScreenWrapper
        routeState={{
          hasCalculatedRoute: true,
          routeData: mockRouteData,
        }}
      />
    );

    expect(getByTestId('route-display')).toBeTruthy();
  });
});
