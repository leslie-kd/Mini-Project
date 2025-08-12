import {
  sampleRoutes,
  validateRouteCoordinates,
  calculateBoundingBox,
  calculateRouteCenter,
  calculateRouteRegion,
} from '../routeVisualizationDemo';

describe('Route Visualization Demo Utilities', () => {
  describe('validateRouteCoordinates', () => {
    it('validates correct coordinate arrays', () => {
      const validCoordinates = [
        { latitude: 37.7749, longitude: -122.4194 },
        { latitude: 37.7849, longitude: -122.4094 },
      ];
      expect(validateRouteCoordinates(validCoordinates)).toBe(true);
    });

    it('rejects invalid coordinate arrays', () => {
      expect(validateRouteCoordinates([])).toBe(false);
      expect(validateRouteCoordinates([{ latitude: 37.7749 }])).toBe(false);
      expect(
        validateRouteCoordinates([{ latitude: 91, longitude: -122.4194 }])
      ).toBe(false);
      expect(
        validateRouteCoordinates([{ latitude: 37.7749, longitude: 181 }])
      ).toBe(false);
    });

    it('rejects single coordinate arrays', () => {
      const singleCoordinate = [{ latitude: 37.7749, longitude: -122.4194 }];
      expect(validateRouteCoordinates(singleCoordinate)).toBe(false);
    });
  });

  describe('calculateBoundingBox', () => {
    it('calculates bounding box correctly', () => {
      const coordinates = [
        { latitude: 37.7749, longitude: -122.4194 },
        { latitude: 37.7849, longitude: -122.4094 },
        { latitude: 37.7649, longitude: -122.4294 },
      ];

      const boundingBox = calculateBoundingBox(coordinates);
      expect(boundingBox).toEqual({
        minLatitude: 37.7649,
        maxLatitude: 37.7849,
        minLongitude: -122.4294,
        maxLongitude: -122.4094,
      });
    });

    it('handles empty coordinates', () => {
      expect(calculateBoundingBox([])).toBeNull();
      expect(calculateBoundingBox(null)).toBeNull();
    });
  });

  describe('calculateRouteCenter', () => {
    it('calculates center point correctly', () => {
      const coordinates = [
        { latitude: 37.7749, longitude: -122.4194 },
        { latitude: 37.7849, longitude: -122.4094 },
      ];

      const center = calculateRouteCenter(coordinates);
      expect(center).toEqual({
        latitude: 37.7799,
        longitude: -122.4144,
      });
    });

    it('handles empty coordinates', () => {
      expect(calculateRouteCenter([])).toBeNull();
      expect(calculateRouteCenter(null)).toBeNull();
    });
  });

  describe('calculateRouteRegion', () => {
    it('calculates region with appropriate deltas', () => {
      const coordinates = [
        { latitude: 37.7749, longitude: -122.4194 },
        { latitude: 37.7849, longitude: -122.4094 },
      ];

      const region = calculateRouteRegion(coordinates);
      expect(region.latitude).toBeCloseTo(37.7799);
      expect(region.longitude).toBeCloseTo(-122.4144);
      expect(region.latitudeDelta).toBeCloseTo(0.012); // (0.01 * 1.2)
      expect(region.longitudeDelta).toBeCloseTo(0.012); // (0.01 * 1.2)
    });

    it('applies minimum zoom level', () => {
      const coordinates = [
        { latitude: 37.7749, longitude: -122.4194 },
        { latitude: 37.775, longitude: -122.4195 }, // Very close points
      ];

      const region = calculateRouteRegion(coordinates);
      expect(region.latitudeDelta).toBe(0.01); // Minimum delta
      expect(region.longitudeDelta).toBe(0.01); // Minimum delta
    });
  });

  describe('sampleRoutes', () => {
    it('contains valid sample routes', () => {
      Object.keys(sampleRoutes).forEach(routeKey => {
        const route = sampleRoutes[routeKey];
        expect(route.startLocation).toBeDefined();
        expect(route.endLocation).toBeDefined();
        expect(route.routeCoordinates).toBeDefined();
        expect(validateRouteCoordinates(route.routeCoordinates)).toBe(true);
      });
    });

    it('has expected sample route types', () => {
      expect(sampleRoutes.shortStraight).toBeDefined();
      expect(sampleRoutes.curvedRoute).toBeDefined();
      expect(sampleRoutes.longRoute).toBeDefined();
      expect(sampleRoutes.zigzagRoute).toBeDefined();
      expect(sampleRoutes.crossCountry).toBeDefined();
    });

    it('has routes with different complexities', () => {
      expect(sampleRoutes.shortStraight.routeCoordinates.length).toBe(3);
      expect(sampleRoutes.curvedRoute.routeCoordinates.length).toBe(8);
      expect(sampleRoutes.longRoute.routeCoordinates.length).toBe(15);
      expect(sampleRoutes.zigzagRoute.routeCoordinates.length).toBe(11);
      expect(sampleRoutes.crossCountry.routeCoordinates.length).toBe(8);
    });
  });
});
