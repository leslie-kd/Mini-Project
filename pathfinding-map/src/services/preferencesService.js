import apiService from './apiService';

/**
 * User Preferences Service for handling user preferences
 */
class PreferencesService {
  /**
   * Get user preferences
   */
  // Default preferences when backend is unavailable
  defaultPreferences = {
    defaultAlgorithm: 'astar',
    darkMode: false,
    useMetricUnits: true,
    showTraffic: true,
    routeColor: '#0066FF',
    routeWidth: 5,
    mapType: 'standard',
  };

  async getUserPreferences(userId) {
    try {
      if (!userId) {
        throw new Error('User ID is required');
      }

      console.log('📋 Getting user preferences for:', userId);

      try {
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
        console.warn(
          '⚠️ Failed to load preferences, using defaults:',
          error.message
        );

        // Return default preferences when backend is unavailable
        return {
          success: true,
          data: this.defaultPreferences,
          message: 'Using default preferences due to backend unavailability',
          isDefault: true,
        };
      }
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

      try {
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
        console.warn('⚠️ Failed to save algorithm preference:', error.message);

        // Return the preferences that were attempted to be saved
        // This allows the app to continue functioning with the user's chosen preferences
        // even if they couldn't be saved to the backend
        return {
          success: true,
          data: { ...this.defaultPreferences, ...preferences },
          message: 'Preferences updated locally but not saved to server',
          isLocal: true,
        };
      }
    } catch (error) {
      console.error('❌ Update preferences error:', error);
      throw error;
    }
  }
}

// Create singleton instance
const preferencesService = new PreferencesService();

export default preferencesService;
