import { Alert } from 'react-native';
import { formatNetworkError } from '../utils/networkUtils';

/**
 * Centralized error handling service
 */
class ErrorService {
  constructor() {
    this.errorHandlers = new Map();
    this.globalErrorHandler = null;
  }

  /**
   * Register an error handler for a specific error type
   * @param {string} errorType - Type of error to handle
   * @param {Function} handler - Handler function
   */
  registerHandler(errorType, handler) {
    this.errorHandlers.set(errorType, handler);
  }

  /**
   * Set a global error handler for unhandled errors
   * @param {Function} handler - Global error handler
   */
  setGlobalHandler(handler) {
    this.globalErrorHandler = handler;
  }

  /**
   * Handle an error with appropriate user feedback
   * @param {Error} error - The error to handle
   * @param {Object} context - Additional context about where the error occurred
   * @param {Object} options - Options for error handling
   */
  handleError(error, context = {}, options = {}) {
    console.error('🚨 Error Service handling error:', error);
    console.error('🚨 Error context:', context);

    const errorInfo = this.analyzeError(error, context);
    const handler = this.errorHandlers.get(errorInfo.type);

    if (handler) {
      try {
        handler(errorInfo, context, options);
      } catch (handlerError) {
        console.error('Error in error handler:', handlerError);
        this.showDefaultErrorDialog(errorInfo, options);
      }
    } else if (this.globalErrorHandler) {
      try {
        this.globalErrorHandler(errorInfo, context, options);
      } catch (handlerError) {
        console.error('Error in global error handler:', handlerError);
        this.showDefaultErrorDialog(errorInfo, options);
      }
    } else {
      this.showDefaultErrorDialog(errorInfo, options);
    }
  }

  /**
   * Analyze an error and categorize it
   * @param {Error} error - The error to analyze
   * @param {Object} context - Additional context
   * @returns {Object} Error information
   */
  analyzeError(error, context = {}) {
    const errorInfo = {
      originalError: error,
      type: 'UNKNOWN_ERROR',
      severity: 'medium',
      title: 'Error',
      message: 'An unexpected error occurred',
      canRetry: true,
      context,
    };

    if (!error) {
      return errorInfo;
    }

    // Network errors
    if (this.isNetworkError(error)) {
      const networkError = formatNetworkError(error);
      return {
        ...errorInfo,
        type: 'NETWORK_ERROR',
        severity: 'medium',
        title: networkError.title,
        message: networkError.message,
        canRetry: networkError.canRetry,
      };
    }

    // Location errors
    if (this.isLocationError(error)) {
      return {
        ...errorInfo,
        type: 'LOCATION_ERROR',
        severity: 'medium',
        ...this.formatLocationError(error),
      };
    }

    // Route calculation errors
    if (this.isRouteCalculationError(error)) {
      return {
        ...errorInfo,
        type: 'ROUTE_CALCULATION_ERROR',
        severity: 'medium',
        ...this.formatRouteCalculationError(error),
      };
    }

    // Permission errors
    if (this.isPermissionError(error)) {
      return {
        ...errorInfo,
        type: 'PERMISSION_ERROR',
        severity: 'high',
        ...this.formatPermissionError(error),
      };
    }

    // Validation errors
    if (this.isValidationError(error)) {
      return {
        ...errorInfo,
        type: 'VALIDATION_ERROR',
        severity: 'low',
        ...this.formatValidationError(error),
        canRetry: false,
      };
    }

    // Generic error with message
    if (error.message) {
      errorInfo.message = error.message;
    }

    return errorInfo;
  }

  /**
   * Check if error is network-related
   */
  isNetworkError(error) {
    const networkIndicators = [
      'NETWORK_ERROR',
      'TIMEOUT_ERROR',
      'fetch',
      'AbortError',
      'ERR_NETWORK',
      'ERR_INTERNET_DISCONNECTED',
    ];

    return networkIndicators.some(
      indicator =>
        error.code === indicator ||
        error.name === indicator ||
        error.message?.toLowerCase().includes(indicator.toLowerCase())
    );
  }

  /**
   * Check if error is location-related
   */
  isLocationError(error) {
    const locationIndicators = ['location', 'GPS', 'geocod', 'E_LOCATION'];

    return locationIndicators.some(
      indicator =>
        error.code?.includes(indicator) ||
        error.message?.toLowerCase().includes(indicator.toLowerCase())
    );
  }

  /**
   * Check if error is route calculation-related
   */
  isRouteCalculationError(error) {
    const routeIndicators = [
      'ROUTE_',
      'pathfind',
      'algorithm',
      'calculation',
      'path',
    ];

    return routeIndicators.some(
      indicator =>
        error.code?.includes(indicator) ||
        error.message?.toLowerCase().includes(indicator.toLowerCase())
    );
  }

  /**
   * Check if error is permission-related
   */
  isPermissionError(error) {
    const permissionIndicators = [
      'permission',
      'denied',
      'unauthorized',
      'forbidden',
    ];

    return permissionIndicators.some(indicator =>
      error.message?.toLowerCase().includes(indicator.toLowerCase())
    );
  }

  /**
   * Check if error is validation-related
   */
  isValidationError(error) {
    const validationIndicators = [
      'validation',
      'invalid',
      'required',
      'format',
    ];

    return validationIndicators.some(
      indicator =>
        error.code?.includes(indicator) ||
        error.message?.toLowerCase().includes(indicator.toLowerCase())
    );
  }

  /**
   * Format location error
   */
  formatLocationError(error) {
    if (error.message?.includes('timeout')) {
      return {
        title: 'Location Timeout',
        message:
          'Unable to get your location. Please try again or enter your location manually.',
      };
    }

    if (error.message?.includes('permission')) {
      return {
        title: 'Location Permission Required',
        message:
          'Please enable location permissions in your device settings to use GPS features.',
        canRetry: false,
      };
    }

    if (error.message?.includes('unavailable')) {
      return {
        title: 'Location Unavailable',
        message: 'Location services are not available on this device.',
        canRetry: false,
      };
    }

    return {
      title: 'Location Error',
      message:
        'Unable to determine your location. Please try again or enter manually.',
    };
  }

  /**
   * Format route calculation error
   */
  formatRouteCalculationError(error) {
    if (error.code === 'ROUTE_NOT_FOUND') {
      return {
        title: 'No Route Found',
        message:
          'Unable to find a route between these locations. Please try different locations.',
      };
    }

    if (error.code === 'INVALID_LOCATIONS') {
      return {
        title: 'Invalid Locations',
        message:
          'Please check that your locations are valid and different from each other.',
        canRetry: false,
      };
    }

    return {
      title: 'Route Calculation Failed',
      message:
        'Unable to calculate route. Please check your locations and try again.',
    };
  }

  /**
   * Format permission error
   */
  formatPermissionError(error) {
    return {
      title: 'Permission Required',
      message:
        'This feature requires additional permissions. Please check your device settings.',
      canRetry: false,
    };
  }

  /**
   * Format validation error
   */
  formatValidationError(error) {
    return {
      title: 'Invalid Input',
      message: error.message || 'Please check your input and try again.',
    };
  }

  /**
   * Show default error dialog
   */
  showDefaultErrorDialog(errorInfo, options = {}) {
    const {
      showRetry = errorInfo.canRetry,
      onRetry = null,
      onCancel = null,
    } = options;

    const buttons = [
      {
        text: 'OK',
        style: 'cancel',
        onPress: onCancel || null,
      },
    ];

    if (showRetry && onRetry) {
      buttons.push({
        text: 'Retry',
        onPress: onRetry,
      });
    }

    Alert.alert(errorInfo.title, errorInfo.message, buttons);
  }

  /**
   * Show error toast (for less critical errors)
   */
  showErrorToast(message, duration = 3000) {
    // For React Native, we'll use Alert for now
    // In a real app, you might use a toast library
    Alert.alert('Notice', message, [{ text: 'OK' }]);
  }

  /**
   * Handle API-specific errors (alias for handleError for backward compatibility)
   */
  handleApiError(error, message, context = {}) {
    const errorContext = {
      ...context,
      apiError: true,
      customMessage: message,
    };

    this.handleError(error, errorContext, { showRetry: true });
    return error; // Return the original error for compatibility
  }

  /**
   * Log error for debugging/analytics
   */
  logError(error, context = {}) {
    const errorLog = {
      timestamp: new Date().toISOString(),
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack,
        code: error.code,
      },
      context,
      userAgent: navigator?.userAgent,
    };

    console.error('📊 Error logged:', errorLog);

    // In a production app, you would send this to an error tracking service
    // Example: Sentry, Bugsnag, etc.
  }
}

// Create singleton instance
const errorService = new ErrorService();

// Register default handlers
errorService.registerHandler('NETWORK_ERROR', (errorInfo, context, options) => {
  errorService.showDefaultErrorDialog(errorInfo, {
    ...options,
    showRetry: true,
  });
});

errorService.registerHandler(
  'LOCATION_ERROR',
  (errorInfo, context, options) => {
    errorService.showDefaultErrorDialog(errorInfo, options);
  }
);

errorService.registerHandler(
  'ROUTE_CALCULATION_ERROR',
  (errorInfo, context, options) => {
    errorService.showDefaultErrorDialog(errorInfo, {
      ...options,
      showRetry: true,
    });
  }
);

errorService.registerHandler(
  'PERMISSION_ERROR',
  (errorInfo, context, options) => {
    Alert.alert(errorInfo.title, errorInfo.message, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Settings',
        onPress: () => {
          // In a real app, you would open device settings
          Alert.alert(
            'Settings',
            'Please open your device settings to enable permissions.'
          );
        },
      },
    ]);
  }
);

errorService.registerHandler(
  'VALIDATION_ERROR',
  (errorInfo, context, options) => {
    errorService.showErrorToast(errorInfo.message);
  }
);

export default errorService;
