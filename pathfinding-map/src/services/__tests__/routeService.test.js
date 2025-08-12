import routeService from '../routeService';
import apiService, { APIError } from '../apiService';
import locationService from '../locationService';

// Mock dependencies
jest.mock('../apiService');
jest.mock('../locationService');

describe('RouteService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    console.log = jest.fn();
    console.error = jest.fn();
    console.warn = jest.fn();
  });

  describe('calculateRoute', () => {
    const mockStartLocation = 'San Francisco, CA';
    const mockEndLocation = 'Los Angeles, CA';
    const mockStartCoords = { latitude: 37.7749, longitude: -122.4194 };
    const mockEndCoords = { latitude: 34.0522, longitude: -118.2437 };

    beforeEach(() => {
      // Mock location parsing
      locationService.parseLocationString
        .mockReturnValueOnce(null) // First call for start location (not coordinates)
        .mockReturnValueOnce(null); // Second call for end location (not coordinates)

      locationService.geocodeAddress
        .mockResolvedValueOnce([mockStartCoords]) // Geocode start location
        .mockResolvedValueOnce([mockEndCoords]); // Geocode end location
    });

    it('should calculate route successfully', async () => {
      const mockApiResponse = {
        success: true,
        data: {
          startLocation: { ...mockStartCoords, address: mockStartLocation },
          endLocation: { ...mockEndCoords, address: mockEndLocation },
          algorithm: 'astar',
          pathCoordinates: [mockStartCoords, mockEndCoords],
          distance: 559.12,
          duration: 672,
          visitedNodes: 150,
        },
        message: 'Route calculated successfully using astar algorithm',
      };

      apiService.post.mockResolvedValue(mockApiResponse);

      const result = await routeService.calculateRoute(
        mockStartLocation,
        mockEndLocation,
        'astar',
        'user123'
      );

      expect(apiService.post).toHaveBeenCalledWith('/routes/calculate', {
        startLocation: {
          latitude: mockStartCoords.latitude,
          longitude: mockStartCoords.longitude,
          address: mockStartLocation,
        },
        endLocation: {
          latitude: mockEndCoords.latitude,
          longitude: mockEndCoords.longitude,
          address: mockEndLocation,
        },
        algorithm: 'astar',
        userId: 'user123',
      });

      expect(result).toEqual({
        success: true,
        data: mockApiResponse.data,
        message: mockApiResponse.message,
      });
    });

    it('should handle coordinate objects as input', async () => {
      const startCoordObj = {
        latitude: 37.7749,
        longitude: -122.4194,
        address: 'SF',
      };
      const endCoordObj = {
        latitude: 34.0522,
        longitude: -118.2437,
        address: 'LA',
      };

      const mockApiResponse = {
        success: true,
        data: {
          startLocation: startCoordObj,
          endLocation: endCoordObj,
          algorithm: 'dijkstra',
          pathCoordinates: [startCoordObj, endCoordObj],
          distance: 559.12,
          duration: 672,
        },
        message: 'Route calculated successfully',
      };

      apiService.post.mockResolvedValue(mockApiResponse);

      const result = await routeService.calculateRoute(
        startCoordObj,
        endCoordObj,
        'dijkstra'
      );

      expect(result.success).toBe(true);
      expect(apiService.post).toHaveBeenCalledWith('/routes/calculate', {
        startLocation: {
          latitude: startCoordObj.latitude,
          longitude: startCoordObj.longitude,
          address: startCoordObj.address,
        },
        endLocation: {
          latitude: endCoordObj.latitude,
          longitude: endCoordObj.longitude,
          address: endCoordObj.address,
        },
        algorithm: 'dijkstra',
        userId: 'anonymous',
      });
    });

    it('should handle coordinate strings as input', async () => {
      const startCoordString = '37.7749, -122.4194';
      const endCoordString = '34.0522, -118.2437';

      locationService.parseLocationString
        .mockReturnValueOnce(mockStartCoords)
        .mockReturnValueOnce(mockEndCoords);

      const mockApiResponse = {
        success: true,
        data: {
          startLocation: mockStartCoords,
          endLocation: mockEndCoords,
          algorithm: 'astar',
          pathCoordinates: [mockStartCoords, mockEndCoords],
          distance: 559.12,
          duration: 672,
        },
        message: 'Route calculated successfully',
      };

      apiService.post.mockResolvedValue(mockApiResponse);

      const result = await routeService.calculateRoute(
        startCoordString,
        endCoordString
      );

      expect(result.success).toBe(true);
      expect(locationService.parseLocationString).toHaveBeenCalledWith(
        startCoordString
      );
      expect(locationService.parseLocationString).toHaveBeenCalledWith(
        endCoordString
      );
    });

    it('should throw error for missing locations', async () => {
      await expect(
        routeService.calculateRoute(null, mockEndLocation)
      ).rejects.toThrow('Start location and destination are required');

      await expect(
        routeService.calculateRoute(mockStartLocation, null)
      ).rejects.toThrow('Start location and destination are required');
    });

    it('should throw error for invalid algorithm', async () => {
      await expect(
        routeService.calculateRoute(
          mockStartLocation,
          mockEndLocation,
          'invalid'
        )
      ).rejects.toThrow('Algorithm must be either "astar" or "dijkstra"');
    });

    it('should throw error for same locations', async () => {
      const sameLocation = 'San Francisco, CA';

      locationService.parseLocationString.mockReturnValue(null);
      locationService.geocodeAddress.mockResolvedValue([mockStartCoords]);

      await expect(
        routeService.calculateRoute(sameLocation, sameLocation)
      ).rejects.toThrow('Start and destination locations cannot be the same');
    });

    it('should handle API errors', async () => {
      const apiError = new APIError('Route not found', 'ROUTE_NOT_FOUND', 404);
      apiService.post.mockRejectedValue(apiError);

      await expect(
        routeService.calculateRoute(mockStartLocation, mockEndLocation)
      ).rejects.toThrow(APIError);
    });

    it('should handle geocoding failures', async () => {
      // Clear previous mocks
      jest.clearAllMocks();

      // Mock parsing to return null (not coordinates)
      locationService.parseLocationString
        .mockReturnValueOnce(null) // First call for start location
        .mockReturnValueOnce(null); // Second call for end location

      // Mock geocoding to fail
      locationService.geocodeAddress
        .mockRejectedValueOnce(new Error('Geocoding failed')) // Start location fails
        .mockRejectedValueOnce(new Error('Geocoding failed')); // End location fails

      await expect(
        routeService.calculateRoute(mockStartLocation, mockEndLocation)
      ).rejects.toThrow('Unable to parse location to coordinates');
    });
  });

  describe('saveRoute', () => {
    const mockRouteData = {
      startLocation: { latitude: 37.7749, longitude: -122.4194 },
      endLocation: { latitude: 34.0522, longitude: -118.2437 },
      algorithm: 'astar',
      pathCoordinates: [
        { latitude: 37.7749, longitude: -122.4194 },
        { latitude: 34.0522, longitude: -118.2437 },
      ],
      distance: 559.12,
      duration: 672,
    };

    it('should save route successfully', async () => {
      const mockApiResponse = {
        success: true,
        data: { ...mockRouteData, _id: 'route123' },
        message: 'Route saved successfully',
      };

      apiService.post.mockResolvedValue(mockApiResponse);

      const result = await routeService.saveRoute(mockRouteData, 'user123');

      expect(apiService.post).toHaveBeenCalledWith('/routes/save', {
        userId: 'user123',
        ...mockRouteData,
      });

      expect(result).toEqual({
        success: true,
        data: mockApiResponse.data,
        message: mockApiResponse.message,
      });
    });

    it('should throw error for missing route data', async () => {
      await expect(routeService.saveRoute(null)).rejects.toThrow(
        'Route data is required'
      );
    });

    it('should throw error for missing required fields', async () => {
      const incompleteRouteData = {
        startLocation: mockRouteData.startLocation,
        // Missing other required fields
      };

      await expect(routeService.saveRoute(incompleteRouteData)).rejects.toThrow(
        'Missing required field:'
      );
    });

    it('should handle API errors', async () => {
      const apiError = new APIError('Save failed', 'SAVE_ERROR', 500);
      apiService.post.mockRejectedValue(apiError);

      await expect(routeService.saveRoute(mockRouteData)).rejects.toThrow(
        APIError
      );
    });
  });

  describe('getRouteHistory', () => {
    it('should get route history successfully', async () => {
      const mockApiResponse = {
        success: true,
        data: {
          routes: [
            { _id: 'route1', algorithm: 'astar', distance: 100 },
            { _id: 'route2', algorithm: 'dijkstra', distance: 200 },
          ],
          pagination: {
            totalCount: 2,
            totalPages: 1,
            currentPage: 1,
            limit: 10,
          },
        },
        message: 'Retrieved 2 routes for user user123',
      };

      apiService.get.mockResolvedValue(mockApiResponse);

      const result = await routeService.getRouteHistory('user123', {
        limit: 10,
        page: 1,
      });

      expect(apiService.get).toHaveBeenCalledWith('/routes/history', {
        userId: 'user123',
        limit: '10',
        page: '1',
      });

      expect(result).toEqual({
        success: true,
        data: mockApiResponse.data,
        message: mockApiResponse.message,
      });
    });

    it('should use default parameters', async () => {
      const mockApiResponse = {
        success: true,
        data: { routes: [], pagination: {} },
        message: 'No routes found',
      };

      apiService.get.mockResolvedValue(mockApiResponse);

      await routeService.getRouteHistory();

      expect(apiService.get).toHaveBeenCalledWith('/routes/history', {
        userId: 'anonymous',
        limit: '10',
        page: '1',
      });
    });

    it('should handle API errors', async () => {
      const apiError = new APIError('History error', 'HISTORY_ERROR', 500);
      apiService.get.mockRejectedValue(apiError);

      await expect(routeService.getRouteHistory('user123')).rejects.toThrow(
        APIError
      );
    });
  });

  describe('utility methods', () => {
    describe('isValidCoordinate', () => {
      it('should validate correct coordinates', () => {
        expect(
          routeService.isValidCoordinate({
            latitude: 37.7749,
            longitude: -122.4194,
          })
        ).toBe(true);
        expect(
          routeService.isValidCoordinate({ latitude: 0, longitude: 0 })
        ).toBe(true);
        expect(
          routeService.isValidCoordinate({ latitude: 90, longitude: 180 })
        ).toBe(true);
        expect(
          routeService.isValidCoordinate({ latitude: -90, longitude: -180 })
        ).toBe(true);
      });

      it('should reject invalid coordinates', () => {
        expect(routeService.isValidCoordinate(null)).toBe(false);
        expect(routeService.isValidCoordinate({})).toBe(false);
        expect(
          routeService.isValidCoordinate({ latitude: 91, longitude: 0 })
        ).toBe(false);
        expect(
          routeService.isValidCoordinate({ latitude: 0, longitude: 181 })
        ).toBe(false);
        expect(
          routeService.isValidCoordinate({ latitude: 'invalid', longitude: 0 })
        ).toBe(false);
      });
    });

    describe('areCoordinatesEqual', () => {
      it('should detect equal coordinates', () => {
        const coord1 = { latitude: 37.7749, longitude: -122.4194 };
        const coord2 = { latitude: 37.7749, longitude: -122.4194 };

        expect(routeService.areCoordinatesEqual(coord1, coord2)).toBe(true);
      });

      it('should detect different coordinates', () => {
        const coord1 = { latitude: 37.7749, longitude: -122.4194 };
        const coord2 = { latitude: 34.0522, longitude: -118.2437 };

        expect(routeService.areCoordinatesEqual(coord1, coord2)).toBe(false);
      });

      it('should handle tolerance', () => {
        const coord1 = { latitude: 37.7749, longitude: -122.4194 };
        const coord2 = { latitude: 37.775, longitude: -122.4195 };

        expect(routeService.areCoordinatesEqual(coord1, coord2, 0.001)).toBe(
          true
        );
        expect(routeService.areCoordinatesEqual(coord1, coord2, 0.00001)).toBe(
          false
        );
      });
    });

    describe('formatRouteData', () => {
      it('should format route data correctly', () => {
        const routeData = {
          distance: 559.123456,
          duration: 672,
          algorithm: 'astar',
          other: 'data',
        };

        const formatted = routeService.formatRouteData(routeData);

        expect(formatted).toEqual({
          distance: '559.12 km',
          duration: '672 min',
          algorithm: 'ASTAR',
          other: 'data',
        });
      });

      it('should handle null input', () => {
        expect(routeService.formatRouteData(null)).toBe(null);
      });
    });
  });
});
