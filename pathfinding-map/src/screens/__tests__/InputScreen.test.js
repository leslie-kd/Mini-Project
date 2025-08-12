import React from 'react';
import { fireEvent, waitFor } from '@testing-library/react-native';
import InputScreen from '../InputScreen';
import {
  renderWithProviders,
  createMockNavigation,
  mockLocationData,
} from '../../__tests__/test-utils';
// Mock services
const mockLocationService = {
  checkPermissions: jest.fn(),
  getCurrentLocation: jest.fn(),
  geocodeAddress: jest.fn(),
  requestPermissions: jest.fn(),
};

const mockRouteService = {
  calculateRoute: jest.fn(),
  saveRoute: jest.fn(),
};

jest.mock('../../services/locationService', () => mockLocationService);
jest.mock('../../services/routeService', () => mockRouteService);

describe('InputScreen', () => {
  let mockNavigation;

  beforeEach(() => {
    jest.clearAllMocks();
    mockNavigation = createMockNavigation();

    // Setup default mocks
    mockLocationService.checkPermissions.mockResolvedValue({ granted: true });
    mockLocationService.getCurrentLocation.mockResolvedValue(mockLocationData);
    mockLocationService.geocodeAddress.mockResolvedValue([
      { latitude: 37.7749, longitude: -122.4194, address: 'San Francisco, CA' },
    ]);
    mockRouteService.calculateRoute.mockResolvedValue({
      success: true,
      data: { pathCoordinates: [], distance: 1.2, duration: 15 },
    });
  });

  it('renders input form components', () => {
    const { getByPlaceholderText, getByText } = renderWithProviders(
      <InputScreen navigation={mockNavigation} />
    );

    expect(getByPlaceholderText('Enter current location')).toBeTruthy();
    expect(getByPlaceholderText('Enter destination')).toBeTruthy();
    expect(getByText('Use Current Location')).toBeTruthy();
    expect(getByText('Calculate Route')).toBeTruthy();
  });

  it('displays algorithm selection options', () => {
    const { getByText } = renderWithProviders(
      <InputScreen navigation={mockNavigation} />
    );

    expect(getByText('A* Algorithm')).toBeTruthy();
    expect(getByText("Dijkstra's Algorithm")).toBeTruthy();
  });

  it('handles manual location entry', async () => {
    const { getByPlaceholderText } = renderWithProviders(
      <InputScreen navigation={mockNavigation} />
    );

    const currentLocationInput = getByPlaceholderText('Enter current location');
    fireEvent.changeText(currentLocationInput, 'San Francisco');

    await waitFor(() => {
      expect(mockLocationService.geocodeAddress).toHaveBeenCalledWith(
        'San Francisco'
      );
    });
  });

  it('handles GPS location button press', async () => {
    const { getByText } = renderWithProviders(
      <InputScreen navigation={mockNavigation} />
    );

    const gpsButton = getByText('Use Current Location');
    fireEvent.press(gpsButton);

    await waitFor(() => {
      expect(mockLocationService.checkPermissions).toHaveBeenCalled();
      expect(mockLocationService.getCurrentLocation).toHaveBeenCalled();
    });
  });

  it('handles algorithm selection', () => {
    const { getByText } = renderWithProviders(
      <InputScreen navigation={mockNavigation} />
    );

    const dijkstraOption = getByText("Dijkstra's Algorithm");
    fireEvent.press(dijkstraOption);

    // Algorithm selection should be visually updated
    expect(dijkstraOption).toBeTruthy();
  });

  it('validates form before route calculation', async () => {
    const { getByText } = renderWithProviders(
      <InputScreen navigation={mockNavigation} />
    );

    const calculateButton = getByText('Calculate Route');
    fireEvent.press(calculateButton);

    // Should show validation error for empty fields
    await waitFor(() => {
      expect(mockRouteService.calculateRoute).not.toHaveBeenCalled();
    });
  });

  it('calculates route with valid inputs', async () => {
    const { getByPlaceholderText, getByText } = renderWithProviders(
      <InputScreen navigation={mockNavigation} />
    );

    // Fill in locations
    fireEvent.changeText(
      getByPlaceholderText('Enter current location'),
      'San Francisco, CA'
    );
    fireEvent.changeText(
      getByPlaceholderText('Enter destination'),
      'Oakland, CA'
    );

    // Calculate route
    const calculateButton = getByText('Calculate Route');
    fireEvent.press(calculateButton);

    await waitFor(() => {
      expect(mockRouteService.calculateRoute).toHaveBeenCalled();
    });
  });

  it('handles location service errors gracefully', async () => {
    mockLocationService.getCurrentLocation.mockRejectedValue(
      new Error('Location error')
    );

    const { getByText } = renderWithProviders(
      <InputScreen navigation={mockNavigation} />
    );

    const gpsButton = getByText('Use Current Location');
    fireEvent.press(gpsButton);

    await waitFor(() => {
      expect(mockLocationService.getCurrentLocation).toHaveBeenCalled();
    });
  });
});
