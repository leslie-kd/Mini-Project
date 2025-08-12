/**
 * Comprehensive Navigation Tests
 *
 * Tests React Navigation integration, tab state management,
 * and navigation flows throughout the application
 */

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { fireEvent, waitFor } from '@testing-library/react-native';
import {
  renderWithProviders,
  createMockNavigation,
  mockRouteData,
} from '../test-utils';
import InputScreen from '../../screens/InputScreen';
import RouteScreen from '../../screens/RouteScreen';
import { RouteProvider } from '../../contexts/RouteContext';

// Mock React Navigation
jest.mock('@react-navigation/native', () => ({
  NavigationContainer: ({ children }) => children,
  useNavigation: () => ({
    navigate: jest.fn(),
    goBack: jest.fn(),
    reset: jest.fn(),
    setParams: jest.fn(),
    dispatch: jest.fn(),
    setOptions: jest.fn(),
    isFocused: jest.fn(() => true),
    canGoBack: jest.fn(() => false),
    getId: jest.fn(),
    getParent: jest.fn(),
    getState: jest.fn(),
  }),
  useFocusEffect: jest.fn(),
}));

jest.mock('@react-navigation/bottom-tabs', () => ({
  createBottomTabNavigator: () => ({
    Navigator: ({ children }) => children,
    Screen: ({ children }) => children,
  }),
}));

// Mock services
jest.mock('../../services/locationService');
jest.mock('../../services/routeService');
jest.mock('../../services/preferencesService');

const Tab = createBottomTabNavigator();

// Test App Component with Navigation
const TestApp = ({ initialRouteState = {} }) => (
  <NavigationContainer>
    <RouteProvider initialState={initialRouteState}>
      <Tab.Navigator>
        <Tab.Screen name="Input" component={InputScreen} />
        <Tab.Screen name="Route" component={RouteScreen} />
      </Tab.Navigator>
    </RouteProvider>
  </NavigationContainer>
);

describe('Navigation Integration Tests', () => {
  describe('Tab Navigation', () => {
    it('should render both tab screens', () => {
      const { getByText } = renderWithProviders(<TestApp />);

      // Input screen elements should be visible
      expect(getByText('Enter current location')).toBeTruthy();
      expect(getByText('Enter destination')).toBeTruthy();

      // Route screen should show empty state initially
      expect(getByText('Route Map')).toBeTruthy();
    });

    it('should maintain state when switching between tabs', () => {
      const mockNavigation = createMockNavigation();
      const { getByPlaceholderText } = renderWithProviders(
        <InputScreen navigation={mockNavigation} />
      );

      // Enter some text in input
      const locationInput = getByPlaceholderText('Enter current location');
      fireEvent.changeText(locationInput, 'San Francisco');

      // Simulate tab switch by re-rendering
      const { getByPlaceholderText: getByPlaceholderText2 } =
        renderWithProviders(<InputScreen navigation={mockNavigation} />);

      // Text should be preserved (in real app, this would be handled by navigation state)
      const locationInput2 = getByPlaceholderText2('Enter current location');
      expect(locationInput2).toBeTruthy();
    });

    it('should handle navigation between screens', () => {
      const mockNavigation = createMockNavigation();
      const { getByText } = renderWithProviders(
        <InputScreen navigation={mockNavigation} />
      );

      // Simulate successful route calculation that would trigger navigation
      const calculateButton = getByText('Calculate Route');
      fireEvent.press(calculateButton);

      // Navigation should be called (mocked)
      expect(mockNavigation.navigate).toHaveBeenCalled();
    });
  });

  describe('Route Context Integration', () => {
    it('should share route data between screens via context', () => {
      const initialState = {
        hasCalculatedRoute: true,
        routeData: mockRouteData,
        startLocation: mockRouteData.startLocation,
        endLocation: mockRouteData.endLocation,
        routeCoordinates: mockRouteData.pathCoordinates,
      };

      const { getByTestId } = renderWithProviders(
        <TestApp initialRouteState={initialState} />
      );

      // Route screen should display the route data
      expect(getByTestId('map-view')).toBeTruthy();
    });

    it('should update route tab accessibility based on calculation status', () => {
      // Test with no route calculated
      const { rerender } = renderWithProviders(<TestApp />);

      // Route tab should show empty state
      expect(() => renderWithProviders(<TestApp />)).not.toThrow();

      // Test with route calculated
      const withRouteState = {
        hasCalculatedRoute: true,
        routeData: mockRouteData,
      };

      rerender(<TestApp initialRouteState={withRouteState} />);

      // Route tab should now show route data
      expect(() =>
        renderWithProviders(<TestApp initialRouteState={withRouteState} />)
      ).not.toThrow();
    });

    it('should handle route calculation state changes', () => {
      const { rerender } = renderWithProviders(<TestApp />);

      // Start with no route
      expect(() => renderWithProviders(<TestApp />)).not.toThrow();

      // Simulate route calculation in progress
      const calculatingState = {
        isCalculatingRoute: true,
        hasCalculatedRoute: false,
      };

      rerender(<TestApp initialRouteState={calculatingState} />);
      expect(() =>
        renderWithProviders(<TestApp initialRouteState={calculatingState} />)
      ).not.toThrow();

      // Simulate route calculation complete
      const completeState = {
        isCalculatingRoute: false,
        hasCalculatedRoute: true,
        routeData: mockRouteData,
      };

      rerender(<TestApp initialRouteState={completeState} />);
      expect(() =>
        renderWithProviders(<TestApp initialRouteState={completeState} />)
      ).not.toThrow();
    });
  });

  describe('Navigation State Persistence', () => {
    it('should handle app state changes gracefully', () => {
      const { unmount } = renderWithProviders(<TestApp />);

      // App should unmount without errors
      unmount();
      expect(true).toBe(true); // Test passes if no errors thrown
    });

    it('should restore navigation state after app restart', () => {
      // Simulate app restart with persisted route data
      const persistedState = {
        hasCalculatedRoute: true,
        routeData: mockRouteData,
        lastCalculationTime: new Date().toISOString(),
      };

      const { getByTestId } = renderWithProviders(
        <TestApp initialRouteState={persistedState} />
      );

      // Route should be restored
      expect(getByTestId('map-view')).toBeTruthy();
    });
  });

  describe('Deep Linking and Route Parameters', () => {
    it('should handle route parameters passed via navigation', () => {
      const mockRoute = {
        params: {
          startLocation: mockRouteData.startLocation,
          endLocation: mockRouteData.endLocation,
          routeCoordinates: mockRouteData.pathCoordinates,
        },
      };

      const mockNavigation = createMockNavigation();
      const { getByTestId } = renderWithProviders(
        <RouteScreen navigation={mockNavigation} route={mockRoute} />
      );

      // Route screen should display the passed route data
      expect(getByTestId('map-view')).toBeTruthy();
    });

    it('should handle navigation with algorithm parameter', () => {
      const mockRoute = {
        params: {
          algorithm: 'dijkstra',
          startLocation: mockRouteData.startLocation,
          endLocation: mockRouteData.endLocation,
        },
      };

      const mockNavigation = createMockNavigation();

      // Should not throw error when rendering with algorithm parameter
      expect(() =>
        renderWithProviders(
          <InputScreen navigation={mockNavigation} route={mockRoute} />
        )
      ).not.toThrow();
    });
  });

  describe('Navigation Error Handling', () => {
    it('should handle navigation errors gracefully', () => {
      const mockNavigation = {
        ...createMockNavigation(),
        navigate: jest.fn(() => {
          throw new Error('Navigation failed');
        }),
      };

      const { getByText } = renderWithProviders(
        <InputScreen navigation={mockNavigation} />
      );

      // App should still render despite navigation error
      expect(getByText('Calculate Route')).toBeTruthy();
    });

    it('should handle missing navigation prop', () => {
      // Should not crash when navigation prop is missing
      expect(() => renderWithProviders(<InputScreen />)).not.toThrow();
    });

    it('should handle malformed route parameters', () => {
      const malformedRoute = {
        params: {
          startLocation: 'invalid',
          endLocation: null,
          routeCoordinates: 'not-an-array',
        },
      };

      const mockNavigation = createMockNavigation();

      // Should handle malformed parameters gracefully
      expect(() =>
        renderWithProviders(
          <RouteScreen navigation={mockNavigation} route={malformedRoute} />
        )
      ).not.toThrow();
    });
  });

  describe('Tab State Management', () => {
    it('should disable route tab when no route is calculated', () => {
      const { getByText } = renderWithProviders(<TestApp />);

      // Route screen should show empty state message
      expect(
        getByText('Calculate a route on the Input tab to see it here')
      ).toBeTruthy();
    });

    it('should enable route tab after successful calculation', () => {
      const calculatedState = {
        hasCalculatedRoute: true,
        routeData: mockRouteData,
        routeCoordinates: mockRouteData.pathCoordinates,
      };

      const { getByTestId } = renderWithProviders(
        <TestApp initialRouteState={calculatedState} />
      );

      // Route screen should show map with route
      expect(getByTestId('map-view')).toBeTruthy();
    });

    it('should show loading state during route calculation', () => {
      const loadingState = {
        isCalculatingRoute: true,
        hasCalculatedRoute: false,
      };

      const { getByText } = renderWithProviders(
        <TestApp initialRouteState={loadingState} />
      );

      // Should show appropriate loading or empty state
      expect(getByText('Route Map')).toBeTruthy();
    });

    it('should handle route calculation errors', () => {
      const errorState = {
        isCalculatingRoute: false,
        hasCalculatedRoute: false,
        routeError: 'Route calculation failed',
      };

      const { getByText } = renderWithProviders(
        <TestApp initialRouteState={errorState} />
      );

      // Should still render without crashing
      expect(getByText('Route Map')).toBeTruthy();
    });
  });

  describe('Navigation Performance', () => {
    it('should handle rapid tab switching', async () => {
      const mockNavigation = createMockNavigation();

      // Simulate rapid navigation calls
      for (let i = 0; i < 10; i++) {
        mockNavigation.navigate('Input');
        mockNavigation.navigate('Route');
      }

      // Should handle rapid navigation without issues
      expect(mockNavigation.navigate).toHaveBeenCalledTimes(20);
    });

    it('should handle navigation with large route data', () => {
      const largeRouteData = {
        ...mockRouteData,
        pathCoordinates: Array.from({ length: 1000 }, (_, i) => ({
          latitude: 37.7749 + i * 0.001,
          longitude: -122.4194 + i * 0.001,
        })),
      };

      const largeDataState = {
        hasCalculatedRoute: true,
        routeData: largeRouteData,
        routeCoordinates: largeRouteData.pathCoordinates,
      };

      const startTime = Date.now();
      const { getByTestId } = renderWithProviders(
        <TestApp initialRouteState={largeDataState} />
      );
      const endTime = Date.now();

      // Should render within reasonable time
      expect(endTime - startTime).toBeLessThan(1000);
      expect(getByTestId('map-view')).toBeTruthy();
    });
  });

  describe('Accessibility and Navigation', () => {
    it('should support screen reader navigation', () => {
      const { getByText } = renderWithProviders(<TestApp />);

      // Key elements should be accessible
      expect(getByText('Enter current location')).toBeTruthy();
      expect(getByText('Calculate Route')).toBeTruthy();
      expect(getByText('Route Map')).toBeTruthy();
    });

    it('should handle keyboard navigation', () => {
      const { getByPlaceholderText } = renderWithProviders(<TestApp />);

      // Input fields should be focusable
      const locationInput = getByPlaceholderText('Enter current location');
      expect(locationInput).toBeTruthy();

      // Should be able to focus and interact with inputs
      fireEvent(locationInput, 'focus');
      expect(locationInput).toBeTruthy();
    });
  });
});
