import React from 'react';
import { render } from '@testing-library/react-native';
import MapComponent from '../MapComponent';

// Mock react-native-maps
jest.mock('react-native-maps', () => {
  const React = require('react');
  const { View, Text } = require('react-native');

  return {
    __esModule: true,
    default: React.forwardRef(({ children, testID, ...props }, ref) => (
      <View testID={testID || 'map-view'} {...props} ref={ref}>
        {children}
      </View>
    )),
    Marker: ({ testID, title, ...props }) => (
      <View testID={testID || 'marker'} {...props}>
        <Text>{title}</Text>
      </View>
    ),
    Polyline: ({ testID, coordinates, ...props }) => (
      <View testID={testID || 'polyline'} {...props}>
        <Text>Route with {coordinates?.length || 0} points</Text>
      </View>
    ),
    PROVIDER_OPENSTREETMAP: 'openstreetmap',
  };
});

describe('MapComponent Route Visualization', () => {
  const mockStartLocation = {
    latitude: 37.7749,
    longitude: -122.4194,
  };

  const mockEndLocation = {
    latitude: 37.7849,
    longitude: -122.4094,
  };

  const mockRouteCoordinates = [
    { latitude: 37.7749, longitude: -122.4194 },
    { latitude: 37.7779, longitude: -122.4164 },
    { latitude: 37.7809, longitude: -122.4134 },
    { latitude: 37.7839, longitude: -122.4104 },
    { latitude: 37.7849, longitude: -122.4094 },
  ];

  const mockRegion = {
    latitude: 37.7749,
    longitude: -122.4194,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  };

  it('renders map with start and end markers', () => {
    const { getByTestId, getByText } = render(
      <MapComponent
        startLocation={mockStartLocation}
        endLocation={mockEndLocation}
        region={mockRegion}
        onRegionChange={jest.fn()}
      />
    );

    expect(getByTestId('map-view')).toBeTruthy();
    expect(getByText('Start Location')).toBeTruthy();
    expect(getByText('Destination')).toBeTruthy();
  });

  it('renders route polyline when route coordinates are provided', () => {
    const { getByTestId, getByText } = render(
      <MapComponent
        startLocation={mockStartLocation}
        endLocation={mockEndLocation}
        routeCoordinates={mockRouteCoordinates}
        region={mockRegion}
        onRegionChange={jest.fn()}
      />
    );

    expect(getByTestId('polyline')).toBeTruthy();
    expect(getByText('Route with 5 points')).toBeTruthy();
  });

  it('does not render polyline when route coordinates are empty', () => {
    const { queryByTestId } = render(
      <MapComponent
        startLocation={mockStartLocation}
        endLocation={mockEndLocation}
        routeCoordinates={[]}
        region={mockRegion}
        onRegionChange={jest.fn()}
      />
    );

    expect(queryByTestId('polyline')).toBeNull();
  });

  it('does not render polyline when route coordinates have only one point', () => {
    const { queryByTestId } = render(
      <MapComponent
        startLocation={mockStartLocation}
        endLocation={mockEndLocation}
        routeCoordinates={[{ latitude: 37.7749, longitude: -122.4194 }]}
        region={mockRegion}
        onRegionChange={jest.fn()}
      />
    );

    expect(queryByTestId('polyline')).toBeNull();
  });

  it('handles various coordinate sets correctly', () => {
    const longRouteCoordinates = Array.from({ length: 20 }, (_, i) => ({
      latitude: 37.7749 + i * 0.001,
      longitude: -122.4194 + i * 0.001,
    }));

    const { getByText } = render(
      <MapComponent
        startLocation={mockStartLocation}
        endLocation={mockEndLocation}
        routeCoordinates={longRouteCoordinates}
        region={mockRegion}
        onRegionChange={jest.fn()}
      />
    );

    expect(getByText('Route with 20 points')).toBeTruthy();
  });

  it('renders correctly without route coordinates', () => {
    const { getByTestId, queryByTestId } = render(
      <MapComponent
        startLocation={mockStartLocation}
        endLocation={mockEndLocation}
        region={mockRegion}
        onRegionChange={jest.fn()}
      />
    );

    expect(getByTestId('map-view')).toBeTruthy();
    expect(queryByTestId('polyline')).toBeNull();
  });

  it('handles missing start or end location gracefully', () => {
    const { getByTestId } = render(
      <MapComponent
        startLocation={null}
        endLocation={mockEndLocation}
        routeCoordinates={mockRouteCoordinates}
        region={mockRegion}
        onRegionChange={jest.fn()}
      />
    );

    expect(getByTestId('map-view')).toBeTruthy();
    expect(getByTestId('polyline')).toBeTruthy();
  });
});
