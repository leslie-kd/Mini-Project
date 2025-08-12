import * as Location from 'expo-location';

/**
 * Location service for handling GPS, permissions, and geocoding
 */
class LocationService {
  constructor() {
    this.permissionStatus = null;
  }

  /**
   * Request location permissions from the user
   * @returns {Promise<{granted: boolean, status: string}>}
   */
  async requestPermissions() {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      this.permissionStatus = status;

      return {
        granted: status === 'granted',
        status: status,
      };
    } catch (error) {
      throw new Error(`Permission request failed: ${error.message}`);
    }
  }

  /**
   * Check current permission status
   * @returns {Promise<{granted: boolean, status: string}>}
   */
  async checkPermissions() {
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      this.permissionStatus = status;

      return {
        granted: status === 'granted',
        status: status,
      };
    } catch (error) {
      throw new Error(`Permission check failed: ${error.message}`);
    }
  }

  /**
   * Get current GPS location
   * @param {Object} options - Location options
   * @returns {Promise<{latitude: number, longitude: number, accuracy: number}>}
   */
  async getCurrentLocation(options = {}) {
    try {
      // Check permissions first
      const permissionResult = await this.checkPermissions();
      if (!permissionResult.granted) {
        throw new Error('Location permissions not granted');
      }

      const defaultOptions = {
        accuracy: Location.Accuracy.High,
        timeout: 15000,
        maximumAge: 10000,
        ...options,
      };

      const location = await Location.getCurrentPositionAsync(defaultOptions);

      return {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        accuracy: location.coords.accuracy,
        timestamp: location.timestamp,
      };
    } catch (error) {
      if (error.code === 'E_LOCATION_TIMEOUT') {
        throw new Error('Location request timed out. Please try again.');
      } else if (error.code === 'E_LOCATION_UNAVAILABLE') {
        throw new Error('Location services are not available on this device.');
      } else if (error.message === 'Location permissions not granted') {
        throw error; // Re-throw the original error
      } else if (error.message.includes('permissions')) {
        throw new Error(
          'Location permissions are required to get current location.'
        );
      } else {
        throw new Error(`Failed to get current location: ${error.message}`);
      }
    }
  }

  /**
   * Convert address to coordinates (geocoding)
   * @param {string} address - Address to geocode
   * @returns {Promise<Array<{latitude: number, longitude: number, address: string}>>}
   */
  async geocodeAddress(address) {
    try {
      if (
        !address ||
        typeof address !== 'string' ||
        address.trim().length === 0
      ) {
        throw new Error('Invalid address provided');
      }

      const results = await Location.geocodeAsync(address.trim());

      if (!results || results.length === 0) {
        throw new Error('No results found for the provided address');
      }

      return results.map(result => ({
        latitude: result.latitude,
        longitude: result.longitude,
        address: address.trim(),
      }));
    } catch (error) {
      if (error.message.includes('No results found')) {
        throw error;
      } else {
        throw new Error(`Geocoding failed: ${error.message}`);
      }
    }
  }

  /**
   * Convert coordinates to address (reverse geocoding)
   * @param {number} latitude - Latitude coordinate
   * @param {number} longitude - Longitude coordinate
   * @returns {Promise<string>}
   */
  async reverseGeocode(latitude, longitude) {
    try {
      if (!this.isValidCoordinate(latitude, longitude)) {
        throw new Error('Invalid coordinates provided');
      }

      const results = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });

      if (!results || results.length === 0) {
        throw new Error('No address found for the provided coordinates');
      }

      const result = results[0];
      const addressParts = [
        result.streetNumber,
        result.street,
        result.city,
        result.region,
        result.postalCode,
        result.country,
      ].filter(part => part && part.trim().length > 0);

      return addressParts.join(', ');
    } catch (error) {
      if (
        error.message.includes('No address found') ||
        error.message.includes('Invalid coordinates')
      ) {
        throw error;
      } else {
        throw new Error(`Reverse geocoding failed: ${error.message}`);
      }
    }
  }

  /**
   * Validate coordinate values
   * @param {number} latitude - Latitude to validate
   * @param {number} longitude - Longitude to validate
   * @returns {boolean}
   */
  isValidCoordinate(latitude, longitude) {
    return (
      typeof latitude === 'number' &&
      typeof longitude === 'number' &&
      !isNaN(latitude) &&
      !isNaN(longitude) &&
      latitude >= -90 &&
      latitude <= 90 &&
      longitude >= -180 &&
      longitude <= 180
    );
  }

  /**
   * Format coordinates for display
   * @param {number} latitude - Latitude coordinate
   * @param {number} longitude - Longitude coordinate
   * @param {number} precision - Decimal places (default: 6)
   * @returns {string}
   */
  formatCoordinates(latitude, longitude, precision = 6) {
    if (!this.isValidCoordinate(latitude, longitude)) {
      throw new Error('Invalid coordinates provided');
    }

    const lat = parseFloat(latitude).toFixed(precision);
    const lng = parseFloat(longitude).toFixed(precision);

    return `${lat}, ${lng}`;
  }

  /**
   * Calculate distance between two coordinates using Haversine formula
   * @param {Object} coord1 - First coordinate {latitude, longitude}
   * @param {Object} coord2 - Second coordinate {latitude, longitude}
   * @returns {number} Distance in kilometers
   */
  calculateDistance(coord1, coord2) {
    if (
      !this.isValidCoordinate(coord1.latitude, coord1.longitude) ||
      !this.isValidCoordinate(coord2.latitude, coord2.longitude)
    ) {
      throw new Error('Invalid coordinates provided');
    }

    const R = 6371; // Earth's radius in kilometers
    const dLat = this.toRadians(coord2.latitude - coord1.latitude);
    const dLon = this.toRadians(coord2.longitude - coord1.longitude);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(coord1.latitude)) *
        Math.cos(this.toRadians(coord2.latitude)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;

    return parseFloat(distance.toFixed(2));
  }

  /**
   * Convert degrees to radians
   * @param {number} degrees - Degrees to convert
   * @returns {number} Radians
   */
  toRadians(degrees) {
    return degrees * (Math.PI / 180);
  }

  /**
   * Get location suggestions for autocomplete
   * @param {string} query - Search query for location suggestions
   * @param {Object} options - Options for the search
   * @returns {Promise<Array<{address: string, latitude: number, longitude: number}>>}
   */
  async getLocationSuggestions(query, options = {}) {
    try {
      if (!query || typeof query !== 'string' || query.trim().length < 2) {
        return [];
      }

      const trimmedQuery = query.trim();
      const maxResults = options.maxResults || 5;

      // Use geocoding to get suggestions
      const results = await Location.geocodeAsync(trimmedQuery);

      if (!results || results.length === 0) {
        return [];
      }

      // Limit results and format for autocomplete
      const suggestions = results.slice(0, maxResults).map(result => ({
        address: trimmedQuery,
        latitude: result.latitude,
        longitude: result.longitude,
      }));

      return suggestions;
    } catch (error) {
      // Return empty array on error to not break autocomplete functionality
      console.warn('Location suggestions failed:', error.message);
      return [];
    }
  }

  /**
   * Parse location string into coordinates
   * @param {string} locationString - Location string in format "lat, lng"
   * @returns {Object|null} Parsed coordinates or null if invalid
   */
  parseLocationString(locationString) {
    if (!locationString || typeof locationString !== 'string') {
      return null;
    }

    const parts = locationString.split(',').map(part => part.trim());
    if (parts.length !== 2) {
      return null;
    }

    const latitude = parseFloat(parts[0]);
    const longitude = parseFloat(parts[1]);

    if (this.isValidCoordinate(latitude, longitude)) {
      return { latitude, longitude };
    }

    return null;
  }

  /**
   * Start watching position for continuous location tracking
   * @param {Function} onLocationUpdate - Callback for location updates
   * @param {Function} onError - Callback for errors
   * @param {Object} options - Watch options
   * @returns {Promise<Object>} Watch subscription object
   */
  async watchPosition(onLocationUpdate, onError, options = {}) {
    try {
      // Check permissions first
      const permissionResult = await this.checkPermissions();
      if (!permissionResult.granted) {
        throw new Error('Location permissions not granted');
      }

      const defaultOptions = {
        accuracy: Location.Accuracy.High,
        timeout: 15000,
        maximumAge: 5000,
        interval: 5000, // Update every 5 seconds
        distanceFilter: 10, // Only update if moved 10 meters
        ...options,
      };

      console.log('🔍 Starting location watch with options:', defaultOptions);

      const watchSubscription = await Location.watchPositionAsync(
        defaultOptions,
        location => {
          const locationData = {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            accuracy: location.coords.accuracy,
            altitude: location.coords.altitude,
            altitudeAccuracy: location.coords.altitudeAccuracy,
            heading: location.coords.heading,
            speed: location.coords.speed,
            timestamp: location.timestamp,
          };

          console.log('📍 Location update:', locationData);
          onLocationUpdate(locationData);
        }
      );

      return watchSubscription;
    } catch (error) {
      console.error('❌ Failed to start location watch:', error);
      if (onError) {
        onError(error);
      }
      throw error;
    }
  }

  /**
   * Clear location watch subscription
   * @param {Object} watchSubscription - Watch subscription to clear
   * @returns {Promise<void>}
   */
  async clearWatch(watchSubscription) {
    try {
      if (watchSubscription && watchSubscription.remove) {
        watchSubscription.remove();
        console.log('🛑 Location watch cleared');
      }
    } catch (error) {
      console.warn('Failed to clear location watch:', error);
    }
  }

  /**
   * Request background location permissions (for trip tracking)
   * @returns {Promise<{granted: boolean, status: string}>}
   */
  async requestBackgroundPermissions() {
    try {
      // First ensure we have foreground permissions
      const foregroundResult = await this.requestPermissions();
      if (!foregroundResult.granted) {
        return foregroundResult;
      }

      // Request background permissions
      const { status } = await Location.requestBackgroundPermissionsAsync();

      return {
        granted: status === 'granted',
        status: status,
      };
    } catch (error) {
      throw new Error(`Background permission request failed: ${error.message}`);
    }
  }

  /**
   * Check background location permissions
   * @returns {Promise<{granted: boolean, status: string}>}
   */
  async checkBackgroundPermissions() {
    try {
      const { status } = await Location.getBackgroundPermissionsAsync();

      return {
        granted: status === 'granted',
        status: status,
      };
    } catch (error) {
      throw new Error(`Background permission check failed: ${error.message}`);
    }
  }
}

// Create and export a singleton instance
const locationService = new LocationService();
export default locationService;
