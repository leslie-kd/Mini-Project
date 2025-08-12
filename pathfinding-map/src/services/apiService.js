import { Alert } from 'react-native';
import {
  retryNetworkRequest,
  shouldRetryRequest,
  checkNetworkStatus,
} from '../utils/networkUtils';
import errorService from './errorService';
import offlineModeService from './offlineMode';
import dynamicConfig from '../utils/dynamicConfig';

// API Configuration
const API_CONFIG = {
  timeout: 10000, // 10 seconds - reduced for better UX
  retryAttempts: 2, // Reduced to 2 attempts for faster fallback
  retryDelay: 1000, // 1 second
};

// Dynamic base URL - will be set by dynamicConfig
let DYNAMIC_BASE_URL = null;

/**
 * Custom error class for API errors
 */
class APIError extends Error {
  constructor(message, code, status, details) {
    super(message);
    this.name = 'APIError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

/**
 * Sleep utility for retry delays
 */
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Core API service class
 */
class APIService {
  constructor() {
    this.timeout = API_CONFIG.timeout;
    this.baseURL = null; // Will be set dynamically
  }

  /**
   * Get the current base URL (with dynamic discovery)
   */
  async getBaseURL() {
    if (!DYNAMIC_BASE_URL) {
      console.log('🔍 Discovering backend URL...');
      DYNAMIC_BASE_URL = await dynamicConfig.getAPIBaseURL();
      console.log('🎯 Using backend URL:', DYNAMIC_BASE_URL);
    }
    return DYNAMIC_BASE_URL;
  }

  /**
   * Clear cached URL and force rediscovery
   */
  clearCache() {
    DYNAMIC_BASE_URL = null;
    dynamicConfig.clearCache();
  }

  /**
   * Make HTTP request with enhanced error handling and retry logic
   */
  async makeRequest(endpoint, options = {}) {
    // Check if offline mode is enabled
    if (offlineModeService.isOffline()) {
      console.log('🔄 Using offline mode for request:', endpoint);
      return this.handleOfflineRequest(endpoint, options);
    }

    // Get dynamic base URL
    const baseURL = await this.getBaseURL();
    console.log('🌐 Making online request to:', `${baseURL}${endpoint}`);
    console.log('🔍 API Config:', {
      baseURL,
      dynamicDiscovery: true,
      timeout: this.timeout,
    });

    // Check network connectivity before making request
    try {
      const { isOnline } = await checkNetworkStatus();
      console.log(
        `📡 Network status check: ${isOnline ? 'Online' : 'Offline'}`
      );

      if (!isOnline) {
        console.log('📵 No network connection, switching to offline mode');
        offlineModeService.setOfflineMode(true);
        return this.handleOfflineRequest(endpoint, options);
      }
    } catch (error) {
      console.warn('⚠️ Network status check failed:', error.message);
      // Continue with the request anyway
    }

    const url = `${baseURL}${endpoint}`;
    const requestOptions = {
      timeout: this.timeout,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    // Use the enhanced retry mechanism
    return retryNetworkRequest(
      async () => {
        console.log(`🌐 API Request:`, {
          method: requestOptions.method || 'GET',
          url,
          body: requestOptions.body
            ? JSON.parse(requestOptions.body)
            : undefined,
        });

        console.log(`🔍 Debug info: Using dynamic URL ${baseURL}`);

        // Create AbortController for timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);

        let response;
        try {
          console.log(`🔄 Attempting fetch to: ${url}`);

          response = await fetch(url, {
            ...requestOptions,
            signal: controller.signal,
          });

          console.log(`✅ Fetch response received:`, {
            status: response.status,
            statusText: response.statusText,
            headers: Object.fromEntries(response.headers.entries()),
          });

          clearTimeout(timeoutId);
        } catch (error) {
          clearTimeout(timeoutId);
          console.error(`❌ Fetch error:`, error.message);

          // Try a direct ping to the server to diagnose connectivity
          try {
            console.log(`🔄 Trying direct ping to backend health endpoint...`);
            const pingUrl = process.env.EXPO_PUBLIC_BACKEND_URL + '/health';
            const pingResponse = await fetch(pingUrl, {
              method: 'GET',
              timeout: 5000,
            });
            console.log(`📡 Backend ping result:`, {
              reachable: pingResponse.ok,
              status: pingResponse.status,
            });
          } catch (pingError) {
            console.error(`❌ Backend ping failed:`, pingError.message);
            console.log(
              `⚠️ The backend server at ${process.env.EXPO_PUBLIC_BACKEND_URL} appears to be unreachable`
            );
          }

          // Re-throw the original error
          throw error;
        }

        // Parse response
        let responseData;
        const contentType = response.headers?.get?.('content-type');

        if (contentType && contentType.includes('application/json')) {
          responseData = await response.json();
        } else {
          const textResponse = await response.text();
          try {
            // Try to parse as JSON first
            responseData = JSON.parse(textResponse);
          } catch {
            // If not JSON, wrap in message object
            responseData = { message: textResponse };
          }
        }

        console.log(`📡 API Response (${response.status}):`, responseData);

        // Handle successful responses
        if (response.ok) {
          return responseData;
        }

        // Handle API error responses
        const error = new APIError(
          responseData.error?.message ||
            responseData.message ||
            'API request failed',
          responseData.error?.code || 'API_ERROR',
          response.status,
          responseData.error?.details || responseData
        );

        throw error;
      },
      {
        maxRetries: API_CONFIG.retryAttempts,
        baseDelay: API_CONFIG.retryDelay,
        shouldRetry: error => {
          // Don't retry client errors (4xx)
          if (error.status >= 400 && error.status < 500) {
            return false;
          }
          return shouldRetryRequest(error);
        },
      }
    );
  }

  /**
   * GET request
   */
  async get(endpoint, params = {}) {
    const queryString =
      Object.keys(params).length > 0
        ? '?' + new URLSearchParams(params).toString()
        : '';

    return this.makeRequest(`${endpoint}${queryString}`, {
      method: 'GET',
    });
  }

  /**
   * POST request
   */
  async post(endpoint, data = {}) {
    return this.makeRequest(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  /**
   * PUT request
   */
  async put(endpoint, data = {}) {
    return this.makeRequest(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  /**
   * DELETE request
   */
  async delete(endpoint) {
    return this.makeRequest(endpoint, {
      method: 'DELETE',
    });
  }

  /**
   * Handle requests in offline mode
   */
  async handleOfflineRequest(endpoint, options = {}) {
    const method = options.method || 'GET';
    const data = options.body ? JSON.parse(options.body) : {};

    console.log(`🔌 Offline mode: Handling ${method} request to ${endpoint}`);

    // Extract endpoint parts
    const parts = endpoint.split('/').filter(p => p);
    const resource = parts[0]; // 'routes', 'trips', 'preferences', etc.
    const action = parts[1]; // 'calculate', 'save', 'history', etc.
    const id = parts[2]; // Optional ID

    // Handle different endpoints
    try {
      // Routes endpoints
      if (resource === 'routes') {
        if (action === 'save' && method === 'POST') {
          // Save route in offline storage
          const success = offlineModeService.saveRoute(data);
          return {
            success,
            data: success ? data : null,
            message: success
              ? 'Route saved in offline mode'
              : 'Failed to save route',
          };
        }

        if (action === 'history' && method === 'GET') {
          // Get route history from offline storage
          const userId = options.params?.userId || data.userId;
          const routes = offlineModeService.getRouteHistory(userId);
          return {
            success: true,
            data: { routes, pagination: { totalCount: routes.length } },
            message: `Retrieved ${routes.length} routes from offline storage`,
          };
        }
      }

      // Trips endpoints
      if (resource === 'trips') {
        if (!action && method === 'POST') {
          // Create new trip in offline storage
          const success = offlineModeService.saveTrip(data);
          return {
            success,
            data: success ? data : null,
            message: success
              ? 'Trip created in offline mode'
              : 'Failed to create trip',
          };
        }

        if (id && action === 'complete' && method === 'PUT') {
          // Complete trip in offline storage
          const success = offlineModeService.updateTripStatus(
            id,
            'completed',
            data
          );
          return {
            success,
            data: success ? { tripId: id, status: 'completed', ...data } : null,
            message: success
              ? 'Trip completed in offline mode'
              : 'Failed to complete trip',
          };
        }

        if (id && action === 'cancel' && method === 'PUT') {
          // Cancel trip in offline storage
          const success = offlineModeService.updateTripStatus(id, 'cancelled');
          return {
            success,
            data: success ? { tripId: id, status: 'cancelled' } : null,
            message: success
              ? 'Trip cancelled in offline mode'
              : 'Failed to cancel trip',
          };
        }

        if (id && action === 'location' && method === 'PUT') {
          // Just acknowledge location updates in offline mode
          return {
            success: true,
            message: 'Location update acknowledged in offline mode',
          };
        }
      }

      // Preferences endpoints
      if (resource === 'preferences') {
        if (id && method === 'GET') {
          // Get user preferences from offline storage
          const preferences = offlineModeService.getPreferences(id) || {
            defaultAlgorithm: 'astar',
            darkMode: false,
            mapType: 'standard',
            routeColor: '#0066FF',
            routeWidth: 5,
            showTraffic: true,
            useMetricUnits: true,
          };

          return {
            success: true,
            data: preferences,
            message: 'Preferences retrieved from offline storage',
          };
        }

        if (id && method === 'PUT') {
          // Save user preferences in offline storage
          const success = offlineModeService.savePreferences(id, data);
          return {
            success,
            data: success ? data : null,
            message: success
              ? 'Preferences saved in offline mode'
              : 'Failed to save preferences',
          };
        }
      }

      // Default response for unhandled endpoints
      console.warn(`⚠️ Unhandled offline request: ${method} ${endpoint}`);
      return {
        success: true,
        data: null,
        message: 'Operation acknowledged in offline mode',
        offline: true,
      };
    } catch (error) {
      console.error('❌ Offline request error:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to process offline request',
      };
    }
  }
}

// Create singleton instance
const apiService = new APIService();

export default apiService;
export { APIError };
