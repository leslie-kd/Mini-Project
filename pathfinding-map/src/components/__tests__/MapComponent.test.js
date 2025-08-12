import React from 'react';
import { render } from '@testing-library/react-native';
import MapComponent from '../MapComponent';

// Mock react-native-maps
jest.mock('react-native-maps', () => {
  const MockMapView = () => 'MapView';
  MockMapView.Marker = () => 'Marker';
  return {
    __esModule: true,
    default: MockMapView,
    Marker: MockMapView.Marker,
    PROVIDER_OPENSTREETMAP: 'openstreetmap',
  };
});

describe('MapComponent', () => {
  const mockProps = {
    startLocation: { latitude: 37.78825, longitude: -122.4324 },
    endLocation: { latitude: 37.79825, longitude: -122.4424 },
    region: {
      latitude: 37.78825,
      longitude: -122.4324,
      latitudeDelta: 0.0922,
      longitudeDelta: 0.0421,
    },
    onRegionChange: jest.fn(),
  };

  it('renders correctly with start and end locations', () => {
    const { toJSON } = render(<MapComponent {...mockProps} />);
    expect(toJSON()).toBeTruthy();
  });

  it('renders correctly without locations', () => {
    const { toJSON } = render(
      <MapComponent
        startLocation={null}
        endLocation={null}
        region={mockProps.region}
        onRegionChange={mockProps.onRegionChange}
      />
    );
    expect(toJSON()).toBeTruthy();
  });
});
