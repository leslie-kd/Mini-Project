/**
 * Offline Mode Service
 * Manages offline functionality when backend is unavailable
 */

class OfflineModeService {
  constructor() {
    this.isOfflineMode = false;
    this.offlineData = {
      routes: [],
      trips: [],
      preferences: {},
    };
  }

  /**
   * Enable or disable offline mode
   */
  setOfflineMode(enabled) {
    this.isOfflineMode = enabled;
    console.log(`🌐 Offline mode ${enabled ? 'enabled' : 'disabled'}`);
    return this.isOfflineMode;
  }

  /**
   * Check if offline mode is enabled
   */
  isOffline() {
    return this.isOfflineMode;
  }

  /**
   * Save route data locally in offline mode
   */
  saveRoute(routeData) {
    if (!routeData) return false;

    try {
      // Generate ID if not present
      const routeId = routeData.id || `offline_route_${Date.now()}`;
      routeData.id = routeId;

      // Add to local storage
      this.offlineData.routes.push({
        ...routeData,
        savedAt: new Date().toISOString(),
        isOffline: true,
      });

      console.log('💾 Route saved in offline mode:', routeId);
      return true;
    } catch (error) {
      console.error('❌ Failed to save route in offline mode:', error);
      return false;
    }
  }

  /**
   * Save trip data locally in offline mode
   */
  saveTrip(tripData) {
    if (!tripData) return false;

    try {
      // Generate ID if not present
      const tripId = tripData.tripId || `offline_trip_${Date.now()}`;
      tripData.tripId = tripId;

      // Add to local storage
      this.offlineData.trips.push({
        ...tripData,
        savedAt: new Date().toISOString(),
        isOffline: true,
      });

      console.log('💾 Trip saved in offline mode:', tripId);
      return true;
    } catch (error) {
      console.error('❌ Failed to save trip in offline mode:', error);
      return false;
    }
  }

  /**
   * Update trip status locally in offline mode
   */
  updateTripStatus(tripId, status, data = {}) {
    if (!tripId) return false;

    try {
      const tripIndex = this.offlineData.trips.findIndex(
        t => t.tripId === tripId
      );
      if (tripIndex === -1) return false;

      this.offlineData.trips[tripIndex] = {
        ...this.offlineData.trips[tripIndex],
        ...data,
        status,
        updatedAt: new Date().toISOString(),
      };

      console.log(`💾 Trip ${status} in offline mode:`, tripId);
      return true;
    } catch (error) {
      console.error(`❌ Failed to update trip status in offline mode:`, error);
      return false;
    }
  }

  /**
   * Save user preferences locally in offline mode
   */
  savePreferences(userId, preferences) {
    if (!userId || !preferences) return false;

    try {
      this.offlineData.preferences[userId] = {
        ...preferences,
        updatedAt: new Date().toISOString(),
      };

      console.log('💾 Preferences saved in offline mode for user:', userId);
      return true;
    } catch (error) {
      console.error('❌ Failed to save preferences in offline mode:', error);
      return false;
    }
  }

  /**
   * Get user preferences from offline storage
   */
  getPreferences(userId) {
    if (!userId) return null;
    return this.offlineData.preferences[userId] || null;
  }

  /**
   * Get route history from offline storage
   */
  getRouteHistory(userId, limit = 10) {
    if (!userId) return [];

    return this.offlineData.routes
      .filter(route => route.userId === userId)
      .sort((a, b) => new Date(b.savedAt) - new Date(a.savedAt))
      .slice(0, limit);
  }

  /**
   * Get trip history from offline storage
   */
  getTripHistory(userId, limit = 10) {
    if (!userId) return [];

    return this.offlineData.trips
      .filter(trip => trip.userId === userId)
      .sort((a, b) => new Date(b.savedAt) - new Date(a.savedAt))
      .slice(0, limit);
  }

  /**
   * Clear all offline data
   */
  clearOfflineData() {
    this.offlineData = {
      routes: [],
      trips: [],
      preferences: {},
    };
    console.log('🧹 Offline data cleared');
    return true;
  }
}

// Create singleton instance
const offlineModeService = new OfflineModeService();

// Start in online mode since backend is running
offlineModeService.setOfflineMode(false);

export default offlineModeService;
