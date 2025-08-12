import apiService, { APIError } from './apiService';
import locationService from './locationService';
import routingService from './routingService';

/**
 * Route service for handling route calculation and management
 */
class RouteService {
  /**
   * Calculate route between two locations using specified algorithm
   */
  async calculateRoute(
    startLocation,
    endLocation,
    algorithm = 'astar',
    userId = 'anonymous'
  ) {
    try {
      // Validate inputs
      if (!startLocation || !endLocation) {
        throw new Error('Start location and destination are required');
      }

      // Parse locations to coordinates if they're strings
      const startCoords = await this.parseLocationToCoordinates(startLocation);
      const endCoords = await this.parseLocationToCoordinates(endLocation);

      // Validate coordinates
      if (
        !this.isValidCoordinate(startCoords) ||
        !this.isValidCoordinate(endCoords)
      ) {
        throw new Error('Invalid location coordinates');
      }

      // Check if locations are the same
      if (this.areCoordinatesEqual(startCoords, endCoords)) {
        throw new Error('Start and destination locations cannot be the same');
      }

      console.log('🚗 Calculating route:', {
        startCoords,
        endCoords,
        algorithm,
      });

      // Use real-world routing for driving profiles, fallback to backend for legacy algorithms
      if (this.isRealWorldRoutingProfile(algorithm)) {
        return await this.calculateRealWorldRoute(
          startCoords,
          endCoords,
          algorithm,
          startLocation,
          endLocation,
          userId
        );
      } else {
        return await this.calculateLegacyRoute(
          startCoords,
          endCoords,
          algorithm,
          startLocation,
          endLocation,
          userId
        );
      }
    } catch (error) {
      console.error('❌ Route calculation error:', error);

      // Re-throw APIError as-is
      if (error instanceof APIError) {
        throw error;
      }

      // Wrap other errors
      throw new APIError(
        error.message || 'Failed to calculate route',
        'ROUTE_CALCULATION_ERROR',
        500
      );
    }
  }

  /**
   * Calculate real-world route using external routing service
   */
  async calculateRealWorldRoute(
    startCoords,
    endCoords,
    profile,
    startLocation,
    endLocation,
    userId
  ) {
    try {
      const routingResult = await routingService.calculateRealWorldRoute(
        startCoords,
        endCoords,
        profile
      );

      if (!routingResult.success) {
        throw new Error(routingResult.error || 'Real-world routing failed');
      }

      const routeData = {
        startLocation: {
          latitude: startCoords.latitude,
          longitude: startCoords.longitude,
          address:
            typeof startLocation === 'string'
              ? startLocation
              : startLocation.address,
        },
        endLocation: {
          latitude: endCoords.latitude,
          longitude: endCoords.longitude,
          address:
            typeof endLocation === 'string' ? endLocation : endLocation.address,
        },
        algorithm: profile,
        pathCoordinates: routingResult.data.pathCoordinates,
        distance: routingResult.data.distance,
        duration: routingResult.data.duration,
        instructions: routingResult.data.instructions || [],
        isRealWorldRoute: routingResult.data.isRealWorldRoute,
        isFallback: routingResult.data.isFallback,
        visitedNodes: routingResult.data.pathCoordinates.length,
      };

      console.log('✅ Real-world route calculated successfully:', routeData);

      return {
        success: true,
        data: routeData,
        message: `Route calculated successfully using ${profile} routing`,
      };
    } catch (error) {
      console.error('❌ Real-world routing failed:', error);
      throw error;
    }
  }

  /**
   * Calculate route using legacy backend algorithms (A*, Dijkstra)
   */
  async calculateLegacyRoute(
    startCoords,
    endCoords,
    algorithm,
    startLocation,
    endLocation,
    userId
  ) {
    try {
      if (!['astar', 'dijkstra'].includes(algorithm)) {
        throw new Error('Algorithm must be either "astar" or "dijkstra"');
      }

      // Prepare request data
      const requestData = {
        startLocation: {
          latitude: startCoords.latitude,
          longitude: startCoords.longitude,
          address:
            typeof startLocation === 'string'
              ? startLocation
              : startLocation.address,
        },
        endLocation: {
          latitude: endCoords.latitude,
          longitude: endCoords.longitude,
          address:
            typeof endLocation === 'string' ? endLocation : endLocation.address,
        },
        algorithm,
        userId,
      };

      console.log('🧠 Using legacy algorithm:', requestData);

      // Make API request
      const response = await apiService.post('/routes/calculate', requestData);

      if (!response.success) {
        throw new APIError(
          response.error?.message || 'Route calculation failed',
          response.error?.code || 'CALCULATION_ERROR',
          response.status || 500,
          response.error?.details
        );
      }

      console.log('✅ Legacy route calculated successfully:', response.data);

      return {
        success: true,
        data: response.data,
        message: response.message,
      };
    } catch (error) {
      console.error('❌ Legacy route calculation failed:', error);
      throw error;
    }
  }

  /**
   * Check if algorithm is a real-world routing profile
   */
  isRealWorldRoutingProfile(algorithm) {
    // Consider all algorithms as real-world routing profiles
    // This ensures A* and Dijkstra both use real-world roads
    return true;
  }

  /**
   * Save calculated route to backend
   */
  async saveRoute(routeData, userId = 'anonymous') {
    try {
      if (!routeData) {
        throw new Error('Route data is required');
      }

      // Validate required fields
      const requiredFields = [
        'startLocation',
        'endLocation',
        'algorithm',
        'pathCoordinates',
        'distance',
        'duration',
      ];
      for (const field of requiredFields) {
        if (!routeData[field]) {
          throw new Error(`Missing required field: ${field}`);
        }
      }

      const requestData = {
        userId,
        ...routeData,
      };

      console.log('💾 Saving route:', requestData);

      const response = await apiService.post('/routes/save', requestData);

      if (!response.success) {
        throw new APIError(
          response.error?.message || 'Route save failed',
          response.error?.code || 'SAVE_ERROR',
          response.status || 500,
          response.error?.details
        );
      }

      console.log('✅ Route saved successfully:', response.data);

      return {
        success: true,
        data: response.data,
        message: response.message,
      };
    } catch (error) {
      console.error('❌ Route save error:', error);

      if (error instanceof APIError) {
        throw error;
      }

      throw new APIError(
        error.message || 'Failed to save route',
        'ROUTE_SAVE_ERROR',
        500
      );
    }
  }

  /**
   * Get route history for a user
   */
  async getRouteHistory(userId = 'anonymous', options = {}) {
    try {
      const { limit = 10, page = 1 } = options;

      const params = {
        userId,
        limit: limit.toString(),
        page: page.toString(),
      };

      console.log('📚 Getting route history:', params);

      const response = await apiService.get('/routes/history', params);

      if (!response.success) {
        throw new APIError(
          response.error?.message || 'Failed to get route history',
          response.error?.code || 'HISTORY_ERROR',
          response.status || 500,
          response.error?.details
        );
      }

      console.log('✅ Route history retrieved:', response.data);

      return {
        success: true,
        data: response.data,
        message: response.message,
      };
    } catch (error) {
      console.error('❌ Route history error:', error);

      if (error instanceof APIError) {
        throw error;
      }

      throw new APIError(
        error.message || 'Failed to get route history',
        'ROUTE_HISTORY_ERROR',
        500
      );
    }
  }

  /**
   * Parse location string or object to coordinates
   */
  async parseLocationToCoordinates(location) {
    if (
      typeof location === 'object' &&
      location.latitude &&
      location.longitude
    ) {
      return {
        latitude: parseFloat(location.latitude),
        longitude: parseFloat(location.longitude),
      };
    }

    if (typeof location === 'string') {
      // Try to parse as coordinates first
      const coords = locationService.parseLocationString(location);
      if (coords) {
        return coords;
      }

      // If not coordinates, try geocoding
      try {
        const geocoded = await locationService.geocodeAddress(location);
        if (geocoded && geocoded.length > 0) {
          return {
            latitude: geocoded[0].latitude,
            longitude: geocoded[0].longitude,
          };
        }
      } catch (error) {
        console.warn('Geocoding failed:', error.message);
      }
    }

    throw new Error('Unable to parse location to coordinates');
  }

  /**
   * Validate coordinate object
   */
  isValidCoordinate(coord) {
    return (
      coord &&
      typeof coord.latitude === 'number' &&
      typeof coord.longitude === 'number' &&
      coord.latitude >= -90 &&
      coord.latitude <= 90 &&
      coord.longitude >= -180 &&
      coord.longitude <= 180
    );
  }

  /**
   * Check if two coordinates are equal (within small tolerance)
   */
  areCoordinatesEqual(coord1, coord2, tolerance = 0.0001) {
    return (
      Math.abs(coord1.latitude - coord2.latitude) < tolerance &&
      Math.abs(coord1.longitude - coord2.longitude) < tolerance
    );
  }

  /**
   * Format route data for display
   */
  formatRouteData(routeData) {
    if (!routeData) return null;

    return {
      ...routeData,
      distance: `${routeData.distance.toFixed(2)} km`,
      duration: `${routeData.duration} min`,
      algorithm: routeData.algorithm.toUpperCase(),
    };
  }
}

// Create singleton instance
const routeService = new RouteService();

export default routeService;
