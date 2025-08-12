import apiService from '../apiService';

/**
 * User Preferences Service for handling user preferences
 */
class PreferencesService {
  /**
   * Get user preferences
   */
  async getUserPreferences(userId) {
    try {
      if (!userId) {
        throw new Error('User ID is required');
      }

      console.log('📋 Getting user preferences for:', userId);

      const response = await apiService.get(`/preferences/${userId}`);

      if (!response.success) {
        throw new Error(
          response.error?.message || 'Failed to get user preferences'
        );
      }

      console.log('✅ User preferences retrieved:', response.data);

      return {
        success: true,
        data: response.data,
        message: response.message,
      };
    } catch (error) {
      console.error('❌ Get preferences error:', error);
      throw error;
    }
  }

  /**
   * Update user preferences
   */
  async updateUserPreferences(userId, preferences) {
    try {
      if (!userId) {
        throw new Error('User ID is required');
      }

      if (!preferences || Object.keys(preferences).length === 0) {
        throw new Error('At least one preference field must be provided');
      }

      console.log('📝 Updating user preferences:', { userId, preferences });

      const response = await apiService.put(
        `/preferences/${userId}`,
        preferences
      );

      if (!response.success) {
        throw new Error(
          response.error?.message || 'Failed to update user preferences'
        );
      }

      console.log('✅ User preferences updated:', response.data);

      return {
        success: true,
        data: response.data,
        message: response.message,
      };
    } catch (error) {
      console.error('❌ Update preferences error:', error);
      throw error;
    }
  }
}

// Create singleton instance
const preferencesService = new PreferencesService();

// Tests for Preferences Service
describe('PreferencesService', () => {
  beforeEach(() => {
    fetch.mockClear();
  });

  describe('getUserPreferences', () => {
    it('should get user preferences successfully', async () => {
      const mockResponse = {
        success: true,
        data: {
          userId: 'test-user',
          defaultAlgorithm: 'astar',
          locationPermissions: true,
          mapStyle: 'standard',
        },
        message: 'Retrieved preferences for user test-user',
      };

      fetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: {
          get: jest.fn().mockReturnValue('application/json'),
        },
        json: jest.fn().mockResolvedValue(mockResponse),
        text: jest.fn().mockResolvedValue(JSON.stringify(mockResponse)),
      });

      const result = await preferencesService.getUserPreferences('test-user');

      expect(fetch).toHaveBeenCalledWith(
        'http://localhost:3000/api/preferences/test-user',
        expect.objectContaining({
          method: 'GET',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
        })
      );

      expect(result.success).toBe(true);
      expect(result.data.userId).toBe('test-user');
      expect(result.data.defaultAlgorithm).toBe('astar');
    });

    it('should throw error for missing user ID', async () => {
      await expect(preferencesService.getUserPreferences(null)).rejects.toThrow(
        'User ID is required'
      );
    });
  });

  describe('updateUserPreferences', () => {
    it('should update user preferences successfully', async () => {
      const mockResponse = {
        success: true,
        data: {
          userId: 'test-user',
          defaultAlgorithm: 'dijkstra',
          locationPermissions: true,
          mapStyle: 'satellite',
        },
        message: 'Updated preferences for user test-user',
      };

      fetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: {
          get: jest.fn().mockReturnValue('application/json'),
        },
        json: jest.fn().mockResolvedValue(mockResponse),
        text: jest.fn().mockResolvedValue(JSON.stringify(mockResponse)),
      });

      const preferences = {
        defaultAlgorithm: 'dijkstra',
        mapStyle: 'satellite',
      };

      const result = await preferencesService.updateUserPreferences(
        'test-user',
        preferences
      );

      expect(fetch).toHaveBeenCalledWith(
        'http://localhost:3000/api/preferences/test-user',
        expect.objectContaining({
          method: 'PUT',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
          body: JSON.stringify(preferences),
        })
      );

      expect(result.success).toBe(true);
      expect(result.data.defaultAlgorithm).toBe('dijkstra');
      expect(result.data.mapStyle).toBe('satellite');
    });

    it('should throw error for missing user ID', async () => {
      await expect(
        preferencesService.updateUserPreferences(null, {
          defaultAlgorithm: 'astar',
        })
      ).rejects.toThrow('User ID is required');
    });

    it('should throw error for empty preferences', async () => {
      await expect(
        preferencesService.updateUserPreferences('test-user', {})
      ).rejects.toThrow('At least one preference field must be provided');
    });
  });
});

export default preferencesService;
