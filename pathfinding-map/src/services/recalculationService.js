/**
 * Route Recalculation Service
 */
import routeService from './routeService';
import trafficService from './trafficService';

class RecalculationService {
  /**
   * Recalculate route from current location to destination
   * @param {Object} currentLocation - Current user location
   * @param {Object} destination - Destination location
   * @param {String} algorithm - Routing algorithm to use
   * @returns {Object} New route data
   */
  async recalculateRoute(currentLocation, destination, algorithm = 'astar') {
    try {
      console.log('🔄 Recalculating route...');
      console.log('📍 From:', currentLocation);
      console.log('📍 To:', destination);
      console.log('🧠 Algorithm:', algorithm);

      // Calculate new route
      const result = await routeService.calculateRoute(
        currentLocation,
        destination,
        algorithm
      );

      if (!result.success) {
        throw new Error(result.message || 'Route calculation failed');
      }

      // Get traffic data for the new route
      const trafficData = await trafficService.getTrafficForRoute(
        result.data.pathCoordinates
      );

      // Adjust ETA based on traffic conditions
      if (trafficData.hasTraffic) {
        result.data.duration *= trafficData.trafficFactor;
        result.data.trafficInfo = trafficData;
      }

      console.log('✅ Route recalculated successfully');
      return {
        success: true,
        data: result.data,
        message: 'Route recalculated successfully',
      };
    } catch (error) {
      console.error('❌ Route recalculation error:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to recalculate route',
      };
    }
  }

  /**
   * Check if route recalculation is needed
   * @param {Object} currentLocation - Current user location
   * @param {Array} routeCoordinates - Current route coordinates
   * @param {Number} deviationThreshold - Threshold distance in km to trigger recalculation
   * @returns {Boolean} Whether recalculation is needed
   */
  isRecalculationNeeded(
    currentLocation,
    routeCoordinates,
    deviationThreshold = 0.1
  ) {
    if (!currentLocation || !routeCoordinates || routeCoordinates.length < 2) {
      return false;
    }

    // Find closest point on route
    let closestDistance = Infinity;
    for (const point of routeCoordinates) {
      const distance = this.calculateDistance(
        currentLocation.latitude,
        currentLocation.longitude,
        point.latitude,
        point.longitude
      );

      if (distance < closestDistance) {
        closestDistance = distance;
      }
    }

    // If closest point is further than threshold, recalculation is needed
    return closestDistance > deviationThreshold;
  }

  /**
   * Calculate distance between two coordinates
   */
  calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }
}

// Create singleton instance
const recalculationService = new RecalculationService();

export default recalculationService;
