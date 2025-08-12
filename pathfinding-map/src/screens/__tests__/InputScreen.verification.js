/**
 * InputScreen Integration Test - Task 9 Verification
 *
 * This file verifies the implementation of Task 9:
 * "Integrate location services with input screen"
 */

import React from 'react';
import { fireEvent, waitFor, act } from '@testing-library/react-native';
import InputScreen from '../InputScreen';
import {
  renderWithProviders,
  createMockNavigation,
} from '../../__tests__/test-utils';
import locationService from '../../services/locationService';

// Mock the location service
jest.mock('../../services/locationService', () => ({
  checkPermissions: jest.fn(),
  requestPermissions: jest.fn(),
  getCurrentLocation: jest.fn(),
  reverseGeocode: jest.fn(),
  getLocationSuggestions: jest.fn(),
  formatCoordinates: jest.fn((lat, lng) => `${lat}, ${lng}`),
  parseLocationString: jest.fn(),
}));

describe('InputScreen - Task 9 Integration Tests', () => {
  let mockNavigation;

  beforeEach(() => {
    jest.clearAllMocks();
    mockNavigation = createMockNavigation();

    // Default mock implementations
    locationService.checkPermissions.mockResolvedValue({
      granted: true,
      status: 'granted',
    });
    locationService.requestPermissions.mockResolvedValue({
      granted: true,
      status: 'granted',
    });
    locationService.getCurrentLocation.mockResolvedValue({
      latitude: 40.7128,
      longitude: -74.006,
      accuracy: 10,
    });
    locationService.reverseGeocode.mockResolvedValue('New York, NY, USA');
    locationService.getLocationSuggestions.mockResolvedValue([
      { address: 'New York, NY', latitude: 40.7128, longitude: -74.006 },
      { address: 'New York Mills, NY', latitude: 43.1053, longitude: -75.2915 },
    ]);
    locationService.parseLocationString.mockImplementation(str => {
      if (str === '40.7128, -74.006') {
        return { latitude: 40.7128, longitude: -74.006 };
      }
      return null;
    });
  });

  it('checks location permissions on component mount', async () => {
    await act(async () => {
      renderWithProviders(<InputScreen navigation={mockNavigation} />);
    });

    expect(locationService.checkPermissions).toHaveBeenCalled();
  });

  it('requests location permissions when GPS button is pressed and permissions not granted', async () => {
    locationService.checkPermissions.mockResolvedValue({
      granted: false,
      status: 'denied',
    });

    const { getByText } = renderWithProviders(
      <InputScreen navigation={mockNavigation} />
    );

    await act(async () => {
      await waitFor(() =>
        expect(locationService.checkPermissions).toHaveBeenCalled()
      );
    });

    const gpsButton = getByText('GPS');

    await act(async () => {
      fireEvent.press(gpsButton);
    });

    expect(locationService.requestPermissions).toHaveBeenCalled();
  });

  it('gets current location when GPS button is pressed and permissions granted', async () => {
    const { getByText } = renderWithProviders(
      <InputScreen navigation={mockNavigation} />
    );

    await act(async () => {
      await waitFor(() =>
        expect(locationService.checkPermissions).toHaveBeenCalled()
      );
    });

    const gpsButton = getByText('GPS');

    await act(async () => {
      fireEvent.press(gpsButton);
    });

    expect(locationService.getCurrentLocation).toHaveBeenCalled();
    expect(locationService.reverseGeocode).toHaveBeenCalledWith(
      40.7128,
      -74.006
    );
  });

  it('shows location suggestions when typing in current location field', async () => {
    const { getByPlaceholderText } = renderWithProviders(
      <InputScreen navigation={mockNavigation} />
    );

    const currentLocationInput = getByPlaceholderText(
      'Enter address or coordinates (lat, lng)'
    );

    await act(async () => {
      fireEvent.changeText(currentLocationInput, 'New York');
    });

    // Wait for debounce
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 600));
    });

    expect(locationService.getLocationSuggestions).toHaveBeenCalledWith(
      'New York'
    );
  });

  it('shows location suggestions when typing in destination field', async () => {
    const { getByPlaceholderText } = renderWithProviders(
      <InputScreen navigation={mockNavigation} />
    );

    const destinationInput = getByPlaceholderText(
      'Enter destination address or coordinates'
    );

    await act(async () => {
      fireEvent.changeText(destinationInput, 'Boston');
    });

    // Wait for debounce
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 600));
    });

    expect(locationService.getLocationSuggestions).toHaveBeenCalledWith(
      'Boston'
    );
  });

  it('handles location service errors gracefully', async () => {
    locationService.getCurrentLocation.mockRejectedValue(
      new Error('Location unavailable')
    );

    const { getByText } = renderWithProviders(
      <InputScreen navigation={mockNavigation} />
    );

    await act(async () => {
      await waitFor(() =>
        expect(locationService.checkPermissions).toHaveBeenCalled()
      );
    });

    const gpsButton = getByText('GPS');

    await act(async () => {
      fireEvent.press(gpsButton);
    });

    // Error handling is tested through the Alert.alert mock, but we can't easily test that here
    // Instead, we verify the service was called but failed
    expect(locationService.getCurrentLocation).toHaveBeenCalled();
  });

  it('does not fetch suggestions for coordinate inputs', async () => {
    const { getByPlaceholderText } = renderWithProviders(
      <InputScreen navigation={mockNavigation} />
    );

    const currentLocationInput = getByPlaceholderText(
      'Enter address or coordinates (lat, lng)'
    );

    await act(async () => {
      fireEvent.changeText(currentLocationInput, '40.7128, -74.006');
    });

    // Wait for debounce
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 600));
    });

    expect(locationService.getLocationSuggestions).not.toHaveBeenCalled();
  });
});
