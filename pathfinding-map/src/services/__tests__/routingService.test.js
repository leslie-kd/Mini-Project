/**
 * Tests for RoutingService - Real-world routing functionality
 */

import routingService from '../routingService';

// Mock fetch for API calls
global.fetch = jest.fn();

describe('RoutingService', () => {
  beforeEach(() => {
    fetch.mockClear();
  });

  describe('calculateRealWorldRoute', () => {
    const mockStartLocation = { latitude: 37.7749, longitude: -122.4194 };
    const mockEndLocation = { latitude: 34.0522, longitude: -118.2437 };

    it('should calculate route successfully with valid coordinates', async () => {
      const mockResponse = {
        features: [
          {
            geometry: {
              coordinates: [
                [-122.4194, 37.7749],
                [-122.0, 37.0],
                [-118.2437, 34.0522],
              ],
            },
            properties: {
              summary: {
                distance: 559000, // meters
                duration: 21600, // seconds
              },
              segments: [
                {
                  steps: [
                    {
                      instruction: 'Head south on US-101',
                      distance: 100000,
                      duration: 3600,
                      type: 'straight',
                      name: 'US-101',
                    },
                  ],
                },
              ],
            },
          },
        ],
      };

      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await routingService.calculateRealWorldRoute(
        mockStartLocation,
        mockEndLocation,
        'driving-car'
      );

      expect(result.success).toBe(true);
      expect(result.data.distance).toBe(559); // km
      expect(result.data.duration).toBe(360); // minutes
      expect(result.data.pathCoordinates).toHaveLength(3);
      expect(result.data.instructions).toHaveLength(1);
      expect(result.data.isRealWorldRoute).toBe(true);
    });

    it('should fallback to straight-line route on API failure', async () => {
      fetch.mockRejectedValueOnce(new Error('Network error'));

      const result = await routingService.calculateRealWorldRoute(
        mockStartLocation,
        mockEndLocation,
        'driving-car'
      );

      expect(result.success).toBe(true);
      expect(result.data.isFallback).toBe(true);
      expect(result.data.isRealWorldRoute).toBe(false);
      expect(result.data.pathCoordinates).toHaveLength(2);
    });

    it('should handle invalid API response', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ features: [] }),
      });

      const result = await routingService.calculateRealWorldRoute(
        mockStartLocation,
        mockEndLocation,
        'driving-car'
      );

      expect(result.success).toBe(true);
      expect(result.data.isFallback).toBe(true);
    });

    it('should handle API error response', async () => {
      fetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({ error: { message: 'Invalid coordinates' } }),
      });

      const result = await routingService.calculateRealWorldRoute(
        mockStartLocation,
        mockEndLocation,
        'driving-car'
      );

      expect(result.success).toBe(true);
      expect(result.data.isFallback).toBe(true);
    });
  });

  describe('calculateFallbackRoute', () => {
    it('should calculate straight-line route correctly', () => {
      const startLocation = { latitude: 37.7749, longitude: -122.4194 };
      const endLocation = { latitude: 34.0522, longitude: -118.2437 };

      const result = routingService.calculateFallbackRoute(
        startLocation,
        endLocation
      );

      expect(result.success).toBe(true);
      expect(result.data.pathCoordinates).toHaveLength(2);
      expect(result.data.distance).toBeGreaterThan(0);
      expect(result.data.duration).toBeGreaterThan(0);
      expect(result.data.isFallback).toBe(true);
      expect(result.data.isRealWorldRoute).toBe(false);
    });
  });

  describe('calculateHaversineDistance', () => {
    it('should calculate distance between San Francisco and Los Angeles correctly', () => {
      const distance = routingService.calculateHaversineDistance(
        37.7749,
        -122.4194, // San Francisco
        34.0522,
        -118.2437 // Los Angeles
      );

      // Expected distance is approximately 559 km
      expect(distance).toBeCloseTo(559, 0);
    });

    it('should return 0 for same coordinates', () => {
      const distance = routingService.calculateHaversineDistance(
        37.7749,
        -122.4194,
        37.7749,
        -122.4194
      );

      expect(distance).toBe(0);
    });
  });

  describe('getAvailableProfiles', () => {
    it('should return all available routing profiles', () => {
      const profiles = routingService.getAvailableProfiles();

      expect(profiles).toHaveLength(4);
      expect(profiles.map(p => p.id)).toEqual([
        'driving-car',
        'driving-hgv',
        'cycling-regular',
        'foot-walking',
      ]);

      profiles.forEach(profile => {
        expect(profile).toHaveProperty('id');
        expect(profile).toHaveProperty('name');
        expect(profile).toHaveProperty('description');
        expect(profile).toHaveProperty('icon');
      });
    });
  });

  describe('validateCoordinates', () => {
    it('should validate correct coordinates', () => {
      const startLocation = { latitude: 37.7749, longitude: -122.4194 };
      const endLocation = { latitude: 34.0522, longitude: -118.2437 };

      expect(() => {
        routingService.validateCoordinates(startLocation, endLocation);
      }).not.toThrow();
    });

    it('should throw error for invalid latitude', () => {
      const startLocation = { latitude: 91, longitude: -122.4194 };
      const endLocation = { latitude: 34.0522, longitude: -118.2437 };

      expect(() => {
        routingService.validateCoordinates(startLocation, endLocation);
      }).toThrow('Invalid start location coordinates');
    });

    it('should throw error for invalid longitude', () => {
      const startLocation = { latitude: 37.7749, longitude: -181 };
      const endLocation = { latitude: 34.0522, longitude: -118.2437 };

      expect(() => {
        routingService.validateCoordinates(startLocation, endLocation);
      }).toThrow('Invalid start location coordinates');
    });

    it('should throw error for same coordinates', () => {
      const startLocation = { latitude: 37.7749, longitude: -122.4194 };
      const endLocation = { latitude: 37.7749, longitude: -122.4194 };

      expect(() => {
        routingService.validateCoordinates(startLocation, endLocation);
      }).toThrow('Start and end locations cannot be the same');
    });

    it('should throw error for missing coordinates', () => {
      const startLocation = null;
      const endLocation = { latitude: 34.0522, longitude: -118.2437 };

      expect(() => {
        routingService.validateCoordinates(startLocation, endLocation);
      }).toThrow('Invalid start location coordinates');
    });
  });
});
