/**
 * Trip Service for managing trip data and analytics
 */

import apiService from './apiService';
import errorService from './errorService';

class TripService {
  constructor() {
    this.baseUrl = '/trips';
  }

  /**
   * Create a new trip
   * @param {Object} tripData - Trip data including tripId, userId, routeId, startTime, plannedRoute
   * @returns {Promise<Object>} API response
   */
  async createTrip(tripData) {
    try {
      console.log('🚀 Creating trip:', tripData.tripId);

      const response = await apiService.post(this.baseUrl, tripData);

      if (response.success) {
        console.log('✅ Trip created successfully:', response.data.tripId);
        return response;
      } else {
        throw new Error(response.message || 'Failed to create trip');
      }
    } catch (error) {
      console.error('❌ Trip creation error:', error);
      const handledError = errorService.handleApiError(
        error,
        'Failed to create trip'
      );
      throw handledError;
    }
  }

  /**
   * Add location point to active trip
   * @param {string} tripId - Trip ID
   * @param {Object} locationData - Location data with latitude, longitude, timestamp, accuracy, speed
   * @returns {Promise<Object>} API response
   */
  async addLocationToTrip(tripId, locationData) {
    try {
      const response = await apiService.put(
        `${this.baseUrl}/${tripId}/location`,
        locationData
      );

      if (response.success) {
        return response;
      } else {
        throw new Error(response.message || 'Failed to add location to trip');
      }
    } catch (error) {
      console.error('❌ Add location error:', error);
      const handledError = errorService.handleApiError(
        error,
        'Failed to add location to trip'
      );
      throw handledError;
    }
  }

  /**
   * Add pause interval to trip
   * @param {string} tripId - Trip ID
   * @param {Object} pauseData - Pause data with startTime and endTime
   * @returns {Promise<Object>} API response
   */
  async addPauseInterval(tripId, pauseData) {
    try {
      console.log('⏸️ Adding pause interval to trip:', tripId);

      const response = await apiService.put(
        `${this.baseUrl}/${tripId}/pause`,
        pauseData
      );

      if (response.success) {
        console.log('✅ Pause interval added successfully');
        return response;
      } else {
        throw new Error(response.message || 'Failed to add pause interval');
      }
    } catch (error) {
      console.error('❌ Add pause interval error:', error);
      const handledError = errorService.handleApiError(
        error,
        'Failed to add pause interval'
      );
      throw handledError;
    }
  }

  /**
   * Complete a trip
   * @param {string} tripId - Trip ID
   * @param {string} endTime - End time ISO string
   * @returns {Promise<Object>} API response with completed trip and analytics
   */
  async completeTrip(tripId, endTime) {
    try {
      console.log('🏁 Completing trip:', tripId);

      const response = await apiService.put(
        `${this.baseUrl}/${tripId}/complete`,
        {
          endTime,
        }
      );

      if (response.success) {
        console.log(
          '✅ Trip completed successfully with analytics:',
          response.data.analytics
        );
        return response;
      } else {
        throw new Error(response.message || 'Failed to complete trip');
      }
    } catch (error) {
      console.error('❌ Complete trip error:', error);
      const handledError = errorService.handleApiError(
        error,
        'Failed to complete trip'
      );
      throw handledError;
    }
  }

  /**
   * Cancel a trip
   * @param {string} tripId - Trip ID
   * @returns {Promise<Object>} API response
   */
  async cancelTrip(tripId) {
    try {
      console.log('❌ Cancelling trip:', tripId);

      const response = await apiService.put(`${this.baseUrl}/${tripId}/cancel`);

      if (response.success) {
        console.log('✅ Trip cancelled successfully');
        return response;
      } else {
        throw new Error(response.message || 'Failed to cancel trip');
      }
    } catch (error) {
      console.error('❌ Cancel trip error:', error);
      const handledError = errorService.handleApiError(
        error,
        'Failed to cancel trip'
      );
      throw handledError;
    }
  }

  /**
   * Get trips for a user
   * @param {string} userId - User ID
   * @param {Object} options - Query options (status, limit, page)
   * @returns {Promise<Object>} API response with trips and pagination
   */
  async getUserTrips(userId, options = {}) {
    try {
      console.log('📋 Fetching trips for user:', userId);

      const queryParams = new URLSearchParams();
      if (options.status) queryParams.append('status', options.status);
      if (options.limit) queryParams.append('limit', options.limit.toString());
      if (options.page) queryParams.append('page', options.page.toString());

      const url = `${this.baseUrl}/user/${userId}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
      const response = await apiService.get(url);

      if (response.success) {
        console.log(
          '✅ Fetched trips successfully:',
          response.data.trips.length,
          'trips'
        );
        return response;
      } else {
        throw new Error(response.message || 'Failed to fetch trips');
      }
    } catch (error) {
      console.error('❌ Fetch trips error:', error);
      const handledError = errorService.handleApiError(
        error,
        'Failed to fetch trips'
      );
      throw handledError;
    }
  }

  /**
   * Get specific trip by ID
   * @param {string} tripId - Trip ID
   * @returns {Promise<Object>} API response with trip data
   */
  async getTrip(tripId) {
    try {
      console.log('📋 Fetching trip:', tripId);

      const response = await apiService.get(`${this.baseUrl}/${tripId}`);

      if (response.success) {
        console.log('✅ Fetched trip successfully');
        return response;
      } else {
        throw new Error(response.message || 'Failed to fetch trip');
      }
    } catch (error) {
      console.error('❌ Fetch trip error:', error);
      const handledError = errorService.handleApiError(
        error,
        'Failed to fetch trip'
      );
      throw handledError;
    }
  }

  /**
   * Get trips for a specific route
   * @param {string} routeId - Route ID
   * @param {number} limit - Maximum number of trips to return
   * @returns {Promise<Object>} API response with trips
   */
  async getRouteTrips(routeId, limit = 10) {
    try {
      console.log('📋 Fetching trips for route:', routeId);

      const response = await apiService.get(
        `${this.baseUrl}/route/${routeId}?limit=${limit}`
      );

      if (response.success) {
        console.log(
          '✅ Fetched route trips successfully:',
          response.data.length,
          'trips'
        );
        return response;
      } else {
        throw new Error(response.message || 'Failed to fetch route trips');
      }
    } catch (error) {
      console.error('❌ Fetch route trips error:', error);
      const handledError = errorService.handleApiError(
        error,
        'Failed to fetch route trips'
      );
      throw handledError;
    }
  }

  /**
   * Get trip analytics summary for user
   * @param {string} userId - User ID
   * @returns {Promise<Object>} API response with analytics summary
   */
  async getUserAnalytics(userId) {
    try {
      console.log('📊 Fetching trip analytics for user:', userId);

      const response = await apiService.get(
        `${this.baseUrl}/user/${userId}/analytics`
      );

      if (response.success) {
        console.log('✅ Fetched analytics successfully:', response.data);
        return response;
      } else {
        throw new Error(response.message || 'Failed to fetch trip analytics');
      }
    } catch (error) {
      console.error('❌ Fetch analytics error:', error);
      const handledError = errorService.handleApiError(
        error,
        'Failed to fetch trip analytics'
      );
      throw handledError;
    }
  }

  /**
   * Format trip duration for display
   * @param {number} minutes - Duration in minutes
   * @returns {string} Formatted duration string
   */
  formatDuration(minutes) {
    if (minutes < 60) {
      return `${Math.round(minutes)}m`;
    } else if (minutes < 1440) {
      // Less than 24 hours
      const hours = Math.floor(minutes / 60);
      const mins = Math.round(minutes % 60);
      return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
    } else {
      const days = Math.floor(minutes / 1440);
      const hours = Math.floor((minutes % 1440) / 60);
      return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
    }
  }

  /**
   * Format distance for display
   * @param {number} kilometers - Distance in kilometers
   * @returns {string} Formatted distance string
   */
  formatDistance(kilometers) {
    if (kilometers < 1) {
      return `${Math.round(kilometers * 1000)}m`;
    } else if (kilometers < 10) {
      return `${kilometers.toFixed(2)}km`;
    } else {
      return `${Math.round(kilometers)}km`;
    }
  }

  /**
   * Format speed for display
   * @param {number} kmh - Speed in km/h
   * @returns {string} Formatted speed string
   */
  formatSpeed(kmh) {
    return `${kmh.toFixed(1)} km/h`;
  }

  /**
   * Calculate trip efficiency compared to planned route
   * @param {Object} trip - Trip object with analytics and plannedRoute
   * @returns {Object} Efficiency metrics
   */
  calculateTripEfficiency(trip) {
    if (!trip.analytics || !trip.plannedRoute) {
      return {
        distanceEfficiency: 0,
        timeEfficiency: 0,
        routeAdherence: 0,
      };
    }

    const { analytics, plannedRoute } = trip;

    // Distance efficiency (lower is better for actual vs planned)
    const distanceEfficiency =
      plannedRoute.distance > 0
        ? Math.max(
            0,
            100 -
              ((analytics.actualDistance - plannedRoute.distance) /
                plannedRoute.distance) *
                100
          )
        : 0;

    // Time efficiency (lower is better for actual vs planned)
    const timeEfficiency =
      plannedRoute.duration > 0
        ? Math.max(
            0,
            100 -
              ((analytics.actualDuration - plannedRoute.duration) /
                plannedRoute.duration) *
                100
          )
        : 0;

    // Route adherence (lower deviation is better)
    const routeAdherence = Math.max(0, 100 - analytics.routeDeviation / 100); // Assuming deviation in meters

    return {
      distanceEfficiency: Math.round(distanceEfficiency),
      timeEfficiency: Math.round(timeEfficiency),
      routeAdherence: Math.round(routeAdherence),
    };
  }

  /**
   * Get trip status display info
   * @param {string} status - Trip status
   * @returns {Object} Status display info with color and icon
   */
  getTripStatusInfo(status) {
    switch (status) {
      case 'completed':
        return {
          label: 'Completed',
          color: '#28a745',
          icon: 'checkmark-circle',
          backgroundColor: '#d4edda',
        };
      case 'cancelled':
        return {
          label: 'Cancelled',
          color: '#dc3545',
          icon: 'close-circle',
          backgroundColor: '#f8d7da',
        };
      case 'in_progress':
        return {
          label: 'In Progress',
          color: '#007AFF',
          icon: 'play-circle',
          backgroundColor: '#cce7ff',
        };
      default:
        return {
          label: 'Unknown',
          color: '#666',
          icon: 'help-circle',
          backgroundColor: '#f8f9fa',
        };
    }
  }
}

export default new TripService();
