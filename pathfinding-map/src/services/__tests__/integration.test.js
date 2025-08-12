import routeService from '../routeService';
import preferencesService from '../preferencesService';
import userUtils from '../../utils/userUtils';

// Mock the API service to simulate backend responses
jest.mock('../apiService', () => ({
  __esModule: true,
  default: {
    post: jest.fn(),
    get: jest.fn(),
    put: jest.fn(),
  },
  APIError: class APIError extends Error {
    constructor(message, code, status, details) {
      super(message);
      this.name = 'APIError';
      this.code = code;
      this.status = status;
      this.details = details;
    }
  },
}));

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

import apiService from '../apiService';
import AsyncStorage from '@react-native-async-storage/async-storage';

describe('Route Data Persistence Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    userUtils.currentUserId = null;
  });

  describe('User ID Management', () => {
    it('should generate and persist user ID', async () => {
      AsyncStorage.getItem.mockResolvedValue(null);
      AsyncStorage.setItem.mockResolvedValue();

      const userId = await userUtils.getUserId();

      expect(userId).toBeDefined();
      expect(typeof userId).toBe('string');
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        '@pathfinding_app_user_id',
        userId
      );
    });

    it('should retrieve existing user ID', async () => {
      const existingUserId = 'test_user_123';
      AsyncStorage.getItem.mockResolvedValue(existingUserId);

      const userId = await userUtils.getUserId();

      expect(userId).toBe(existingUserId);
      expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    });
  });

  describe('Route Saving', () => {
    it('should save route successfully', async () => {
      const mockRouteData = {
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
        algorithm: 'astar',
        pathCoordinates: [
          { latitude: 37.7749, longitude: -122.4194 },
          { latitude: 34.0522, longitude: -118.2437 },
        ],
        distance: 559.12,
        duration: 672,
      };

      apiService.post.mockResolvedValue({
        success: true,
        data: { id: 'route_123', ...mockRouteData },
        message: 'Route saved successfully',
      });

      const result = await routeService.saveRoute(mockRouteData, 'test_user');

      expect(result.success).toBe(true);
      expect(apiService.post).toHaveBeenCalledWith('/routes/save', {
        userId: 'test_user',
        ...mockRouteData,
      });
    });
  });

  describe('Route History', () => {
    it('should retrieve route history', async () => {
      const mockHistoryData = {
        routes: [
          {
            id: 'route_1',
            startLocation: { latitude: 37.7749, longitude: -122.4194 },
            endLocation: { latitude: 34.0522, longitude: -118.2437 },
            algorithm: 'astar',
            distance: 559.12,
            duration: 672,
            createdAt: '2024-01-01T00:00:00Z',
          },
        ],
        pagination: {
          totalCount: 1,
          totalPages: 1,
          currentPage: 1,
          limit: 10,
          hasNextPage: false,
          hasPrevPage: false,
        },
      };

      apiService.get.mockResolvedValue({
        success: true,
        data: mockHistoryData,
        message: 'Route history retrieved',
      });

      const result = await routeService.getRouteHistory('test_user');

      expect(result.success).toBe(true);
      expect(result.data.routes).toHaveLength(1);
      expect(apiService.get).toHaveBeenCalledWith('/routes/history', {
        userId: 'test_user',
        limit: '10',
        page: '1',
      });
    });
  });

  describe('User Preferences', () => {
    it('should save and retrieve user preferences', async () => {
      const mockPreferences = {
        userId: 'test_user',
        defaultAlgorithm: 'dijkstra',
        locationPermissions: true,
        mapStyle: 'standard',
      };

      // Mock getting preferences
      apiService.get.mockResolvedValue({
        success: true,
        data: mockPreferences,
        message: 'Preferences retrieved',
      });

      const getResult =
        await preferencesService.getUserPreferences('test_user');
      expect(getResult.success).toBe(true);
      expect(getResult.data.defaultAlgorithm).toBe('dijkstra');

      // Mock updating preferences
      apiService.put.mockResolvedValue({
        success: true,
        data: { ...mockPreferences, defaultAlgorithm: 'astar' },
        message: 'Preferences updated',
      });

      const updateResult = await preferencesService.updateUserPreferences(
        'test_user',
        {
          defaultAlgorithm: 'astar',
        }
      );

      expect(updateResult.success).toBe(true);
      expect(updateResult.data.defaultAlgorithm).toBe('astar');
      expect(apiService.put).toHaveBeenCalledWith('/preferences/test_user', {
        defaultAlgorithm: 'astar',
      });
    });
  });

  describe('End-to-End Workflow', () => {
    it('should handle complete route calculation and persistence workflow', async () => {
      // Mock user ID generation
      AsyncStorage.getItem.mockResolvedValue(null);
      AsyncStorage.setItem.mockResolvedValue();

      // Mock route calculation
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

      apiService.post
        .mockResolvedValueOnce({
          success: true,
          data: mockRouteData,
          message: 'Route calculated successfully',
        })
        .mockResolvedValueOnce({
          success: true,
          data: { id: 'route_123', ...mockRouteData },
          message: 'Route saved successfully',
        });

      // Get user ID
      const userId = await userUtils.getUserId();
      expect(userId).toBeDefined();

      // Calculate route
      const calculateResult = await routeService.calculateRoute(
        '37.7749, -122.4194',
        '34.0522, -118.2437',
        'astar',
        userId
      );

      expect(calculateResult.success).toBe(true);

      // Save route
      const saveResult = await routeService.saveRoute(
        calculateResult.data,
        userId
      );
      expect(saveResult.success).toBe(true);

      // Verify API calls
      expect(apiService.post).toHaveBeenCalledTimes(2);
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        '@pathfinding_app_user_id',
        userId
      );
    });
  });
});
