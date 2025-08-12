/**
 * Integration tests for real-world routing and trip management
 */

import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { RouteProvider } from '../contexts/RouteContext';
import { TripProvider } from '../contexts/TripContext';
import InputScreen from '../screens/InputScreen';
import RouteScreen from '../screens/RouteScreen';
import routingService from '../services/routingService';

// Mock dependencies
jest.mock('../services/routingService');
jest.mock('../services/locationService', () => ({
  checkPermissions: jest.fn().mockResolvedValue({ granted: true }),
  requestPermissions: jest.fn().mockResolvedValue({ granted: true }),
  getCurrentLocation: jest.fn().mockResolvedValue({
    latitude: 37.7749,
    longitude: -122.4194,
    accuracy: 10,
  }),
  watchPosition: jest.fn().mockResolvedValue({ remove: jest.fn() }),
  clearWatch: jest.fn().mockResolvedValue(),
  parseLocationString: jest.fn(),
  geocodeAddress: jest.fn(),
  getLocationSuggestions: jest.fn().mockResolvedValue([]),
}));

jest.mock('../services/apiService', () => ({
  post: jest.fn(),
  get: jest.fn(),
}));

jest.mock('../services/preferencesService', () => ({
  getUserPreferences: jest.fn().mockResolvedValue({ success: true, data: {} }),
  updateUserPreferences: jest.fn().mockResolvedValue({ success: true }),
}));

jest.mock('../utils/userUtils', () => ({
  getUserId: jest.fn().mockResolvedValue('test-user-123'),
}));

// Mock Alert
jest.spyOn(Alert, 'alert').mockImplementation(() => {});

// Mock navigation
const mockNavigation = {
  navigate: jest.fn(),
};

describe('Real-World Routing Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Setup default routing service mock
    routingService.getAvailableProfiles.mockReturnValue([
      {
        id: 'driving-car',
        name: 'Driving (Car)',
        description: 'Car routing',
        icon: '🚗',
      },
      {
        id: 'cycling-regular',
        name: 'Cycling',
        description: 'Bike routing',
        icon: '🚴',
      },
    ]);
  });

  const renderWithProviders = component => {
    return render(
      <RouteProvider>
        <TripProvider>{component}</TripProvider>
      </RouteProvider>
    );
  };

  describe('Route Calculation with Real-World Routing', () => {
    it('should calculate real-world route successfully', async () => {
      const mockRouteResult = {
        success: true,
        data: {
          startLocation: {
            latitude: 37.7749,
            longitude: -122.4194,
            address: 'San Francisco',
          },
          endLocation: {
            latitude: 34.0522,
            longitude: -118.2437,
            address: 'Los Angeles',
          },
          algorithm: 'driving-car',
          pathCoordinates: [
            { latitude: 37.7749, longitude: -122.4194 },
            { latitude: 36.0, longitude: -120.0 },
            { latitude: 34.0522, longitude: -118.2437 },
          ],
          distance: 559,
          duration: 360,
          instructions: [
            {
              instruction: 'Head south on US-101',
              distance: 100000,
              duration: 3600,
            },
          ],
          isRealWorldRoute: true,
        },
      };

      // Mock the route service to return real-world route
      const mockCalculateRoute = jest.fn().mockResolvedValue(mockRouteResult);
      require('../services/routeService').default.calculateRoute =
        mockCalculateRoute;

      const { getByTestId, getByText } = renderWithProviders(
        <InputScreen navigation={mockNavigation} />
      );

      // Fill in locations
      const currentLocationInput =
        getByTestId('current-location-input') ||
        getByText('Enter address or coordinates (lat, lng)').parent.parent;
      const destinationInput =
        getByTestId('destination-input') ||
        getByText('Enter destination address or coordinates').parent.parent;

      await act(async () => {
        fireEvent.changeText(currentLocationInput, 'San Francisco, CA');
        fireEvent.changeText(destinationInput, 'Los Angeles, CA');
      });

      // Select driving-car algorithm
      const drivingCarOption = getByText('Driving (Car)');
      await act(async () => {
        fireEvent.press(drivingCarOption);
      });

      // Calculate route
      const calculateButton = getByText('Calculate Route');
      await act(async () => {
        fireEvent.press(calculateButton);
      });

      await waitFor(() => {
        expect(mockCalculateRoute).toHaveBeenCalledWith(
          expect.any(String),
          expect.any(String),
          'driving-car',
          'test-user-123'
        );
      });

      // Verify navigation to route screen
      expect(mockNavigation.navigate).toHaveBeenCalledWith('Route');
    });

    it('should handle routing service errors gracefully', async () => {
      const mockCalculateRoute = jest
        .fn()
        .mockRejectedValue(new Error('Network error'));
      require('../services/routeService').default.calculateRoute =
        mockCalculateRoute;

      const { getByTestId, getByText } = renderWithProviders(
        <InputScreen navigation={mockNavigation} />
      );

      // Fill in locations and calculate route
      const currentLocationInput = getByText(
        'Enter address or coordinates (lat, lng)'
      ).parent.parent;
      const destinationInput = getByText(
        'Enter destination address or coordinates'
      ).parent.parent;

      await act(async () => {
        fireEvent.changeText(currentLocationInput, 'San Francisco, CA');
        fireEvent.changeText(destinationInput, 'Los Angeles, CA');
      });

      const calculateButton = getByText('Calculate Route');
      await act(async () => {
        fireEvent.press(calculateButton);
      });

      await waitFor(() => {
        expect(mockCalculateRoute).toHaveBeenCalled();
      });

      // Should show error handling (via errorService)
      // The exact implementation depends on how errors are displayed
    });
  });

  describe('Trip Management Integration', () => {
    it('should start and manage trip successfully', async () => {
      const mockRouteData = {
        startLocation: { latitude: 37.7749, longitude: -122.4194 },
        endLocation: { latitude: 34.0522, longitude: -118.2437 },
        pathCoordinates: [
          { latitude: 37.7749, longitude: -122.4194 },
          { latitude: 34.0522, longitude: -118.2437 },
        ],
        distance: 559,
        duration: 360,
        algorithm: 'driving-car',
      };

      const { getByText, queryByText } = renderWithProviders(<RouteScreen />);

      // Initially should show empty state
      expect(getByText('No Route Calculated')).toBeTruthy();

      // Simulate having a calculated route by updating context
      // This would normally be done through the InputScreen -> RouteScreen flow
      // For testing, we'll need to mock the context state

      // The actual implementation would involve:
      // 1. Route calculation in InputScreen
      // 2. Context update with route data
      // 3. RouteScreen showing trip controls
      // 4. Start trip functionality
      // 5. Location tracking and progress updates
    });

    it('should handle trip state transitions correctly', async () => {
      // Test trip state transitions:
      // NOT_STARTED -> IN_PROGRESS -> PAUSED -> IN_PROGRESS -> COMPLETED
      // This test would verify:
      // 1. Initial state is NOT_STARTED
      // 2. Start trip changes to IN_PROGRESS
      // 3. Pause trip changes to PAUSED
      // 4. Resume trip changes back to IN_PROGRESS
      // 5. End trip changes to COMPLETED
      // Implementation would involve mocking the TripContext
      // and testing state transitions through UI interactions
    });
  });

  describe('Location Tracking Integration', () => {
    it('should track location during active trip', async () => {
      // Test location tracking functionality:
      // 1. Start trip
      // 2. Mock location updates
      // 3. Verify progress calculations
      // 4. Verify UI updates with current location
      // This would test the integration between:
      // - TripContext location tracking
      // - LocationService continuous tracking
      // - MapComponent current location display
      // - Progress calculation and UI updates
    });

    it('should calculate trip progress correctly', async () => {
      // Test progress calculation:
      // 1. Mock route with known coordinates
      // 2. Mock location updates along the route
      // 3. Verify distance traveled calculations
      // 4. Verify progress percentage calculations
      // 5. Verify ETA calculations
    });
  });

  describe('Algorithm Selection Integration', () => {
    it('should show all available routing profiles', async () => {
      const { getByText } = renderWithProviders(
        <InputScreen navigation={mockNavigation} />
      );

      // Should show real-world routing options
      expect(getByText('Driving (Car)')).toBeTruthy();
      expect(getByText('Cycling')).toBeTruthy();

      // Should also show legacy algorithms
      expect(getByText('A* Algorithm')).toBeTruthy();
      expect(getByText("Dijkstra's Algorithm")).toBeTruthy();
    });

    it('should use correct routing method based on selection', async () => {
      const mockCalculateRoute = jest.fn().mockResolvedValue({
        success: true,
        data: { algorithm: 'driving-car' },
      });
      require('../services/routeService').default.calculateRoute =
        mockCalculateRoute;

      const { getByText } = renderWithProviders(
        <InputScreen navigation={mockNavigation} />
      );

      // Select driving-car and verify it's used
      const drivingOption = getByText('Driving (Car)');
      await act(async () => {
        fireEvent.press(drivingOption);
      });

      // Fill locations and calculate
      const currentLocationInput = getByText(
        'Enter address or coordinates (lat, lng)'
      ).parent.parent;
      const destinationInput = getByText(
        'Enter destination address or coordinates'
      ).parent.parent;

      await act(async () => {
        fireEvent.changeText(currentLocationInput, 'San Francisco, CA');
        fireEvent.changeText(destinationInput, 'Los Angeles, CA');
      });

      const calculateButton = getByText('Calculate Route');
      await act(async () => {
        fireEvent.press(calculateButton);
      });

      await waitFor(() => {
        expect(mockCalculateRoute).toHaveBeenCalledWith(
          expect.any(String),
          expect.any(String),
          'driving-car',
          expect.any(String)
        );
      });
    });
  });
});
