/**
 * Tests for enhanced RouteService - Real-world routing integration
 */

import routeService from '../routeService';
import routingService from '../routingService';
import apiService from '../apiService';

// Mock dependencies
jest.mock('../routingService');
jest.mock('../apiService');
jest.mock('../locationService', () => ({
  parseLocationString: jest.fn(),
  geocodeAddress: jest.fn(),
}));

describe('Enhanced RouteService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('calculateRoute', () => {
    const mockStartLocation = { latitude: 37.7749, longitude: -122.4194 };
    const mockEndLocation = { latitude: 34.0522, longitude: -118.2437 };

    it('should use real-world routing for driving profiles', async () => {
      const mockRoutingResult = {
        success: true,
        data: {
          pathCoordinates: [mockStartLocation, mockEndLocation],
          distance: 559,
          duration: 360,
          instructions: [{ instruction: 'Head south', distance: 559000 }],
          isRealWorldRoute: true,
        },
      };

      routingService.calculateRealWorldRoute.mockResolvedValue(
        mockRoutingResult
      );

      const result = await routeService.calculateRoute(
        mockStartLocation,
        mockEndLocation,
        'driving-car'
      );

      expect(routingService.calculateRealWorldRoute).toHaveBeenCalledWith(
        mockStartLocation,
        mockEndLocation,
        'driving-car'
      );
      expect(result.success).toBe(true);
      expect(result.data.isRealWorldRoute).toBe(true);
      expect(result.data.algorithm).toBe('driving-car');
    });

    it('should use legacy backend for A* and Dijkstra algorithms', async () => {
      const mockApiResponse = {
        success: true,
        data: {
          startLocation: mockStartLocation,
          endLocation: mockEndLocation,
          algorithm: 'astar',
          pathCoordinates: [mockStartLocation, mockEndLocation],
          distance: 559,
          duration: 360,
        },
      };

      apiService.post.mockResolvedValue(mockApiResponse);

      const result = await routeService.calculateRoute(
        mockStartLocation,
        mockEndLocation,
        'astar'
      );

      expect(apiService.post).toHaveBeenCalledWith(
        '/routes/calculate',
        expect.objectContaining({
          algorithm: 'astar',
        })
      );
      expect(result.success).toBe(true);
      expect(result.data.algorithm).toBe('astar');
    });

    it('should handle string locations by parsing coordinates', async () => {
      const mockRoutingResult = {
        success: true,
        data: {
          pathCoordinates: [mockStartLocation, mockEndLocation],
          distance: 559,
          duration: 360,
          isRealWorldRoute: true,
        },
      };

      routingService.calculateRealWorldRoute.mockResolvedValue(
        mockRoutingResult
      );

      const result = await routeService.calculateRoute(
        '37.7749, -122.4194',
        '34.0522, -118.2437',
        'driving-car'
      );

      expect(result.success).toBe(true);
    });

    it('should validate coordinates before routing', async () => {
      await expect(
        routeService.calculateRoute(
          { latitude: 91, longitude: -122.4194 }, // Invalid latitude
          mockEndLocation,
          'driving-car'
        )
      ).rejects.toThrow('Invalid location coordinates');
    });

    it('should reject same start and end locations', async () => {
      await expect(
        routeService.calculateRoute(
          mockStartLocation,
          mockStartLocation,
          'driving-car'
        )
      ).rejects.toThrow('Start and destination locations cannot be the same');
    });
  });

  describe('isRealWorldRoutingProfile', () => {
    it('should identify real-world routing profiles correctly', () => {
      expect(routeService.isRealWorldRoutingProfile('driving-car')).toBe(true);
      expect(routeService.isRealWorldRoutingProfile('driving-hgv')).toBe(true);
      expect(routeService.isRealWorldRoutingProfile('cycling-regular')).toBe(
        true
      );
      expect(routeService.isRealWorldRoutingProfile('foot-walking')).toBe(true);

      expect(routeService.isRealWorldRoutingProfile('astar')).toBe(false);
      expect(routeService.isRealWorldRoutingProfile('dijkstra')).toBe(false);
      expect(routeService.isRealWorldRoutingProfile('unknown')).toBe(false);
    });
  });

  describe('calculateRealWorldRoute', () => {
    const mockStartCoords = { latitude: 37.7749, longitude: -122.4194 };
    const mockEndCoords = { latitude: 34.0522, longitude: -118.2437 };

    it('should format real-world routing result correctly', async () => {
      const mockRoutingResult = {
        success: true,
        data: {
          pathCoordinates: [mockStartCoords, mockEndCoords],
          distance: 559,
          duration: 360,
          instructions: [{ instruction: 'Head south', distance: 559000 }],
          isRealWorldRoute: true,
        },
      };

      routingService.calculateRealWorldRoute.mockResolvedValue(
        mockRoutingResult
      );

      const result = await routeService.calculateRealWorldRoute(
        mockStartCoords,
        mockEndCoords,
        'driving-car',
        'San Francisco, CA',
        'Los Angeles, CA',
        'user123'
      );

      expect(result.success).toBe(true);
      expect(result.data).toMatchObject({
        startLocation: {
          latitude: mockStartCoords.latitude,
          longitude: mockStartCoords.longitude,
          address: 'San Francisco, CA',
        },
        endLocation: {
          latitude: mockEndCoords.latitude,
          longitude: mockEndCoords.longitude,
          address: 'Los Angeles, CA',
        },
        algorithm: 'driving-car',
        pathCoordinates: [mockStartCoords, mockEndCoords],
        distance: 559,
        duration: 360,
        instructions: [{ instruction: 'Head south', distance: 559000 }],
        isRealWorldRoute: true,
      });
    });

    it('should handle routing service failures', async () => {
      routingService.calculateRealWorldRoute.mockResolvedValue({
        success: false,
        error: 'Network error',
      });

      await expect(
        routeService.calculateRealWorldRoute(
          mockStartCoords,
          mockEndCoords,
          'driving-car',
          'San Francisco, CA',
          'Los Angeles, CA',
          'user123'
        )
      ).rejects.toThrow('Network error');
    });
  });

  describe('calculateLegacyRoute', () => {
    const mockStartCoords = { latitude: 37.7749, longitude: -122.4194 };
    const mockEndCoords = { latitude: 34.0522, longitude: -118.2437 };

    it('should call backend API for legacy algorithms', async () => {
      const mockApiResponse = {
        success: true,
        data: {
          startLocation: mockStartCoords,
          endLocation: mockEndCoords,
          algorithm: 'astar',
          pathCoordinates: [mockStartCoords, mockEndCoords],
          distance: 559,
          duration: 360,
        },
        message: 'Route calculated successfully',
      };

      apiService.post.mockResolvedValue(mockApiResponse);

      const result = await routeService.calculateLegacyRoute(
        mockStartCoords,
        mockEndCoords,
        'astar',
        'San Francisco, CA',
        'Los Angeles, CA',
        'user123'
      );

      expect(apiService.post).toHaveBeenCalledWith('/routes/calculate', {
        startLocation: {
          latitude: mockStartCoords.latitude,
          longitude: mockStartCoords.longitude,
          address: 'San Francisco, CA',
        },
        endLocation: {
          latitude: mockEndCoords.latitude,
          longitude: mockEndCoords.longitude,
          address: 'Los Angeles, CA',
        },
        algorithm: 'astar',
        userId: 'user123',
      });

      expect(result.success).toBe(true);
      expect(result.data.algorithm).toBe('astar');
    });

    it('should reject invalid legacy algorithms', async () => {
      await expect(
        routeService.calculateLegacyRoute(
          mockStartCoords,
          mockEndCoords,
          'invalid-algorithm',
          'San Francisco, CA',
          'Los Angeles, CA',
          'user123'
        )
      ).rejects.toThrow('Algorithm must be either "astar" or "dijkstra"');
    });

    it('should handle API errors', async () => {
      apiService.post.mockResolvedValue({
        success: false,
        error: { message: 'Calculation failed', code: 'CALC_ERROR' },
        status: 500,
      });

      await expect(
        routeService.calculateLegacyRoute(
          mockStartCoords,
          mockEndCoords,
          'astar',
          'San Francisco, CA',
          'Los Angeles, CA',
          'user123'
        )
      ).rejects.toThrow('Calculation failed');
    });
  });
});
