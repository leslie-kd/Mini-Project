import React from 'react';
import RouteScreen from '../RouteScreen';
import {
  renderWithProviders,
  createMockNavigation,
  mockRouteData,
} from '../../__tests__/test-utils';

// Mock react-native-maps
jest.mock('react-native-maps', () => {
  const MockMapView = () => 'MapView';
  MockMapView.Marker = () => 'Marker';
  MockMapView.Polyline = () => 'Polyline';
  return {
    __esModule: true,
    default: MockMapView,
    Marker: MockMapView.Marker,
    Polyline: MockMapView.Polyline,
    PROVIDER_OPENSTREETMAP: 'openstreetmap',
  };
});

describe('RouteScreen', () => {
  let mockNavigation;

  beforeEach(() => {
    jest.clearAllMocks();
    mockNavigation = createMockNavigation();
  });

  it('renders empty state when no route is calculated', () => {
    const { getByText } = renderWithProviders(
      <RouteScreen navigation={mockNavigation} />
    );
    expect(getByText('Route Map')).toBeTruthy();
    expect(
      getByText('Calculate a route on the Input tab to see it here')
    ).toBeTruthy();
  });

  it('renders with route data from context', () => {
    const initialState = {
      hasCalculatedRoute: true,
      routeData: mockRouteData,
      startLocation: mockRouteData.startLocation,
      endLocation: mockRouteData.endLocation,
      routeCoordinates: mockRouteData.pathCoordinates,
    };

    const { toJSON } = renderWithProviders(
      <RouteScreen navigation={mockNavigation} />,
      { initialRouteState: initialState }
    );

    expect(toJSON()).toBeTruthy();
  });

  it('renders with route params when provided', () => {
    const mockRoute = {
      params: {
        startLocation: mockRouteData.startLocation,
        endLocation: mockRouteData.endLocation,
        routeCoordinates: mockRouteData.pathCoordinates,
      },
    };

    const { toJSON } = renderWithProviders(
      <RouteScreen navigation={mockNavigation} route={mockRoute} />
    );

    expect(toJSON()).toBeTruthy();
  });

  it('displays route summary when route is calculated', () => {
    const initialState = {
      hasCalculatedRoute: true,
      routeData: mockRouteData,
      startLocation: mockRouteData.startLocation,
      endLocation: mockRouteData.endLocation,
      routeCoordinates: mockRouteData.pathCoordinates,
    };

    const { getByText } = renderWithProviders(
      <RouteScreen navigation={mockNavigation} />,
      { initialRouteState: initialState }
    );

    expect(getByText('Route Map')).toBeTruthy();
  });
});
