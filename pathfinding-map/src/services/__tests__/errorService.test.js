import { Alert } from 'react-native';
import errorService from '../errorService';
import { APIError } from '../apiService';

// Mock Alert
jest.mock('react-native', () => ({
  Alert: {
    alert: jest.fn(),
  },
}));

describe('ErrorService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Clear any registered handlers
    errorService.errorHandlers.clear();
    errorService.globalErrorHandler = null;
  });

  describe('analyzeError', () => {
    it('should categorize network errors correctly', () => {
      const networkError = new Error('Network request failed');
      networkError.code = 'NETWORK_ERROR';

      const result = errorService.analyzeError(networkError);

      expect(result.type).toBe('NETWORK_ERROR');
      expect(result.severity).toBe('medium');
      expect(result.canRetry).toBe(true);
    });

    it('should categorize location errors correctly', () => {
      const locationError = new Error('GPS location unavailable');

      const result = errorService.analyzeError(locationError);

      expect(result.type).toBe('LOCATION_ERROR');
      expect(result.severity).toBe('medium');
    });

    it('should categorize route calculation errors correctly', () => {
      const routeError = new APIError(
        'Route not found',
        'ROUTE_NOT_FOUND',
        404
      );

      const result = errorService.analyzeError(routeError);

      expect(result.type).toBe('ROUTE_CALCULATION_ERROR');
      expect(result.severity).toBe('medium');
    });

    it('should categorize permission errors correctly', () => {
      const permissionError = new Error('Permission denied');

      const result = errorService.analyzeError(permissionError);

      expect(result.type).toBe('PERMISSION_ERROR');
      expect(result.severity).toBe('high');
      expect(result.canRetry).toBe(false);
    });

    it('should categorize validation errors correctly', () => {
      const validationError = new Error('Invalid input format');

      const result = errorService.analyzeError(validationError);

      expect(result.type).toBe('VALIDATION_ERROR');
      expect(result.severity).toBe('low');
      expect(result.canRetry).toBe(false);
    });

    it('should handle unknown errors', () => {
      const unknownError = new Error('Something went wrong');

      const result = errorService.analyzeError(unknownError);

      expect(result.type).toBe('UNKNOWN_ERROR');
      expect(result.message).toBe('Something went wrong');
    });

    it('should handle null/undefined errors', () => {
      const result = errorService.analyzeError(null);

      expect(result.type).toBe('UNKNOWN_ERROR');
      expect(result.message).toBe('An unexpected error occurred');
    });
  });

  describe('handleError', () => {
    it('should use registered handler for specific error type', () => {
      const mockHandler = jest.fn();
      errorService.registerHandler('NETWORK_ERROR', mockHandler);

      const networkError = new Error('Network failed');
      networkError.code = 'NETWORK_ERROR';

      errorService.handleError(networkError);

      expect(mockHandler).toHaveBeenCalled();
      expect(Alert.alert).not.toHaveBeenCalled();
    });

    it('should use global handler when no specific handler exists', () => {
      const mockGlobalHandler = jest.fn();
      errorService.setGlobalHandler(mockGlobalHandler);

      const error = new Error('Some error');

      errorService.handleError(error);

      expect(mockGlobalHandler).toHaveBeenCalled();
      expect(Alert.alert).not.toHaveBeenCalled();
    });

    it('should show default dialog when no handlers are registered', () => {
      const error = new Error('Some error');

      errorService.handleError(error);

      expect(Alert.alert).toHaveBeenCalledWith('Error', 'Some error', [
        { text: 'OK', style: 'cancel', onPress: null },
      ]);
    });

    it('should handle errors in error handlers gracefully', () => {
      const faultyHandler = jest.fn(() => {
        throw new Error('Handler error');
      });
      errorService.registerHandler('NETWORK_ERROR', faultyHandler);

      const networkError = new Error('Network failed');
      networkError.code = 'NETWORK_ERROR';

      errorService.handleError(networkError);

      expect(faultyHandler).toHaveBeenCalled();
      expect(Alert.alert).toHaveBeenCalled(); // Should fall back to default
    });
  });

  describe('error type detection', () => {
    it('should detect network errors', () => {
      const networkErrors = [
        new Error('Network request failed'),
        { code: 'NETWORK_ERROR', message: 'Failed' },
        { name: 'AbortError', message: 'Aborted' },
        new Error('fetch failed'),
      ];

      networkErrors.forEach(error => {
        expect(errorService.isNetworkError(error)).toBe(true);
      });
    });

    it('should detect location errors', () => {
      const locationErrors = [
        new Error('Location service unavailable'),
        { code: 'E_LOCATION_TIMEOUT', message: 'Timeout' },
        new Error('GPS unavailable'),
        new Error('Geocoding failed'),
      ];

      locationErrors.forEach(error => {
        expect(errorService.isLocationError(error)).toBe(true);
      });
    });

    it('should detect route calculation errors', () => {
      const routeErrors = [
        { code: 'ROUTE_NOT_FOUND', message: 'No route' },
        new Error('Pathfinding algorithm failed'),
        new Error('Route calculation timeout'),
      ];

      routeErrors.forEach(error => {
        expect(errorService.isRouteCalculationError(error)).toBe(true);
      });
    });

    it('should detect permission errors', () => {
      const permissionErrors = [
        new Error('Permission denied'),
        new Error('Unauthorized access'),
        new Error('Forbidden operation'),
      ];

      permissionErrors.forEach(error => {
        expect(errorService.isPermissionError(error)).toBe(true);
      });
    });

    it('should detect validation errors', () => {
      const validationErrors = [
        new Error('Invalid input format'),
        { code: 'VALIDATION_ERROR', message: 'Required field' },
        new Error('Required field missing'),
      ];

      validationErrors.forEach(error => {
        expect(errorService.isValidationError(error)).toBe(true);
      });
    });
  });

  describe('error formatting', () => {
    it('should format location errors correctly', () => {
      const timeoutError = new Error('Location request timeout occurred');
      const result = errorService.formatLocationError(timeoutError);

      expect(result.title).toBe('Location Timeout');
      expect(result.message).toContain('Unable to get your location');
    });

    it('should format route calculation errors correctly', () => {
      const routeError = { code: 'ROUTE_NOT_FOUND', message: 'No route found' };
      const result = errorService.formatRouteCalculationError(routeError);

      expect(result.title).toBe('No Route Found');
      expect(result.message).toContain('Unable to find a route');
    });

    it('should format permission errors correctly', () => {
      const permissionError = new Error('Permission required');
      const result = errorService.formatPermissionError(permissionError);

      expect(result.title).toBe('Permission Required');
      expect(result.canRetry).toBe(false);
    });

    it('should format validation errors correctly', () => {
      const validationError = new Error('Invalid email format');
      const result = errorService.formatValidationError(validationError);

      expect(result.title).toBe('Invalid Input');
      expect(result.message).toBe('Invalid email format');
    });
  });

  describe('showDefaultErrorDialog', () => {
    it('should show alert with retry button when canRetry is true', () => {
      const errorInfo = {
        title: 'Test Error',
        message: 'Test message',
        canRetry: true,
      };
      const onRetry = jest.fn();

      errorService.showDefaultErrorDialog(errorInfo, { onRetry });

      expect(Alert.alert).toHaveBeenCalledWith('Test Error', 'Test message', [
        { text: 'OK', style: 'cancel', onPress: null },
        { text: 'Retry', onPress: onRetry },
      ]);
    });

    it('should show alert without retry button when canRetry is false', () => {
      const errorInfo = {
        title: 'Test Error',
        message: 'Test message',
        canRetry: false,
      };

      errorService.showDefaultErrorDialog(errorInfo);

      expect(Alert.alert).toHaveBeenCalledWith('Test Error', 'Test message', [
        { text: 'OK', style: 'cancel', onPress: null },
      ]);
    });
  });

  describe('logError', () => {
    it('should log error with context', () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      const error = new Error('Test error');
      const context = { screen: 'TestScreen' };

      errorService.logError(error, context);

      expect(consoleSpy).toHaveBeenCalledWith(
        '📊 Error logged:',
        expect.objectContaining({
          error: expect.objectContaining({
            name: 'Error',
            message: 'Test error',
          }),
          context,
        })
      );

      consoleSpy.mockRestore();
    });
  });
});
