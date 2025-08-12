import {
  checkNetworkConnectivity,
  checkNetworkStatus,
  retryNetworkRequest,
  shouldRetryRequest,
  formatNetworkError,
  NetworkMonitor,
} from '../networkUtils';

// Mock fetch
global.fetch = jest.fn();

describe('NetworkUtils', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.clearAllTimers();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('checkNetworkConnectivity', () => {
    it('should return true when network is available', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
      });

      const result = await checkNetworkConnectivity();

      expect(result).toBe(true);
      expect(fetch).toHaveBeenCalledWith(
        'https://httpbin.org/status/200',
        expect.objectContaining({
          method: 'HEAD',
          cache: 'no-cache',
        })
      );
    });

    it('should return false when network is unavailable', async () => {
      fetch.mockRejectedValueOnce(new Error('Network error'));

      const result = await checkNetworkConnectivity();

      expect(result).toBe(false);
    });

    it('should return false when response is not ok', async () => {
      fetch.mockResolvedValueOnce({
        ok: false,
      });

      const result = await checkNetworkConnectivity();

      expect(result).toBe(false);
    });

    it('should handle timeout', async () => {
      fetch.mockImplementationOnce(
        () =>
          new Promise(resolve => {
            setTimeout(() => resolve({ ok: true }), 10000);
          })
      );

      const resultPromise = checkNetworkConnectivity();

      // Fast-forward time to trigger timeout
      jest.advanceTimersByTime(5000);

      const result = await resultPromise;
      expect(result).toBe(false);
    }, 10000);
  });

  describe('checkNetworkStatus', () => {
    it('should return online status with latency', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
      });

      const result = await checkNetworkStatus();

      expect(result.isOnline).toBe(true);
      expect(typeof result.latency).toBe('number');
      expect(result.latency).toBeGreaterThanOrEqual(0);
    });

    it('should try multiple endpoints if first fails', async () => {
      fetch
        .mockRejectedValueOnce(new Error('First endpoint failed'))
        .mockResolvedValueOnce({
          ok: true,
        });

      const result = await checkNetworkStatus();

      expect(result.isOnline).toBe(true);
      expect(fetch).toHaveBeenCalledTimes(2);
    });

    it('should return offline when all endpoints fail', async () => {
      fetch.mockRejectedValue(new Error('All endpoints failed'));

      const result = await checkNetworkStatus();

      expect(result.isOnline).toBe(false);
      expect(result.latency).toBe(null);
      expect(fetch).toHaveBeenCalledTimes(3); // Should try all 3 endpoints
    });
  });

  describe('retryNetworkRequest', () => {
    it('should succeed on first attempt', async () => {
      const mockRequest = jest.fn().mockResolvedValue('success');

      const result = await retryNetworkRequest(mockRequest);

      expect(result).toBe('success');
      expect(mockRequest).toHaveBeenCalledTimes(1);
    });

    it('should retry on failure and eventually succeed', async () => {
      const mockRequest = jest
        .fn()
        .mockRejectedValueOnce(new Error('First attempt failed'))
        .mockRejectedValueOnce(new Error('Second attempt failed'))
        .mockResolvedValueOnce('success');

      const resultPromise = retryNetworkRequest(mockRequest, {
        maxRetries: 3,
        baseDelay: 100,
      });

      // Advance timers to handle delays
      jest.advanceTimersByTime(1000);

      const result = await resultPromise;

      expect(result).toBe('success');
      expect(mockRequest).toHaveBeenCalledTimes(3);
    }, 10000);

    it('should fail after max retries', async () => {
      const mockRequest = jest
        .fn()
        .mockRejectedValue(new Error('Always fails'));

      const resultPromise = retryNetworkRequest(mockRequest, {
        maxRetries: 2,
        baseDelay: 100,
      });

      // Advance timers to handle delays
      jest.advanceTimersByTime(1000);

      await expect(resultPromise).rejects.toThrow('Always fails');
      expect(mockRequest).toHaveBeenCalledTimes(2);
    }, 10000);

    it('should not retry when shouldRetry returns false', async () => {
      const mockRequest = jest
        .fn()
        .mockRejectedValue(new Error('Client error'));

      const resultPromise = retryNetworkRequest(mockRequest, {
        maxRetries: 3,
        shouldRetry: () => false,
      });

      await expect(resultPromise).rejects.toThrow('Client error');
      expect(mockRequest).toHaveBeenCalledTimes(1);
    });

    it('should use exponential backoff', async () => {
      const mockRequest = jest
        .fn()
        .mockRejectedValueOnce(new Error('First fail'))
        .mockRejectedValueOnce(new Error('Second fail'))
        .mockResolvedValueOnce('success');

      const startTime = Date.now();
      jest.spyOn(Date, 'now').mockImplementation(() => startTime);

      const resultPromise = retryNetworkRequest(mockRequest, {
        maxRetries: 3,
        baseDelay: 100,
        backoffFactor: 2,
      });

      // Advance timers to simulate delays
      jest.advanceTimersByTime(100); // First delay
      jest.advanceTimersByTime(200); // Second delay (100 * 2)

      const result = await resultPromise;

      expect(result).toBe('success');
      expect(mockRequest).toHaveBeenCalledTimes(3);
    }, 10000);
  });

  describe('shouldRetryRequest', () => {
    it('should not retry client errors (4xx)', () => {
      const clientError = { status: 400, message: 'Bad request' };
      expect(shouldRetryRequest(clientError)).toBe(false);

      const notFoundError = { status: 404, message: 'Not found' };
      expect(shouldRetryRequest(notFoundError)).toBe(false);
    });

    it('should retry network errors', () => {
      const networkError = { name: 'NETWORK_ERROR', message: 'Network failed' };
      expect(shouldRetryRequest(networkError)).toBe(true);

      const timeoutError = { code: 'TIMEOUT_ERROR', message: 'Timeout' };
      expect(shouldRetryRequest(timeoutError)).toBe(true);

      const abortError = { name: 'AbortError', message: 'Aborted' };
      expect(shouldRetryRequest(abortError)).toBe(true);
    });

    it('should retry server errors (5xx)', () => {
      const serverError = { status: 500, message: 'Internal server error' };
      expect(shouldRetryRequest(serverError)).toBe(true);

      const serviceError = { status: 503, message: 'Service unavailable' };
      expect(shouldRetryRequest(serviceError)).toBe(true);
    });
  });

  describe('formatNetworkError', () => {
    it('should format timeout errors', () => {
      const timeoutError = { name: 'AbortError', message: 'Request timeout' };
      const result = formatNetworkError(timeoutError);

      expect(result.title).toBe('Request Timeout');
      expect(result.message).toContain('took too long');
      expect(result.canRetry).toBe(true);
    });

    it('should format network errors', () => {
      const networkError = { code: 'NETWORK_ERROR', message: 'Network failed' };
      const result = formatNetworkError(networkError);

      expect(result.title).toBe('Connection Error');
      expect(result.message).toContain('Unable to connect');
      expect(result.canRetry).toBe(true);
    });

    it('should format 404 errors', () => {
      const notFoundError = { status: 404, message: 'Not found' };
      const result = formatNetworkError(notFoundError);

      expect(result.title).toBe('Service Not Found');
      expect(result.canRetry).toBe(false);
    });

    it('should format server errors', () => {
      const serverError = { status: 500, message: 'Internal error' };
      const result = formatNetworkError(serverError);

      expect(result.title).toBe('Server Error');
      expect(result.message).toContain('server is experiencing issues');
      expect(result.canRetry).toBe(true);
    });

    it('should format client errors', () => {
      const clientError = { status: 400, message: 'Bad request' };
      const result = formatNetworkError(clientError);

      expect(result.title).toBe('Request Error');
      expect(result.canRetry).toBe(false);
    });

    it('should handle null/undefined errors', () => {
      const result = formatNetworkError(null);

      expect(result.title).toBe('Network Error');
      expect(result.message).toBe('Something went wrong. Please try again.');
      expect(result.canRetry).toBe(true);
    });
  });

  describe('NetworkMonitor', () => {
    let monitor;

    beforeEach(() => {
      monitor = new NetworkMonitor();
    });

    afterEach(() => {
      monitor.stopMonitoring();
    });

    it('should start and stop monitoring', () => {
      expect(monitor.checkInterval).toBe(null);

      monitor.startMonitoring(1000);
      expect(monitor.checkInterval).not.toBe(null);

      monitor.stopMonitoring();
      expect(monitor.checkInterval).toBe(null);
    });

    it('should add and remove listeners', () => {
      const listener1 = jest.fn();
      const listener2 = jest.fn();

      monitor.addListener(listener1);
      monitor.addListener(listener2);
      expect(monitor.listeners).toHaveLength(2);

      monitor.removeListener(listener1);
      expect(monitor.listeners).toHaveLength(1);
      expect(monitor.listeners[0]).toBe(listener2);
    });

    it('should notify listeners on status change', () => {
      const listener = jest.fn();
      monitor.addListener(listener);

      monitor.isOnline = true;
      monitor.notifyListeners(false);

      expect(listener).toHaveBeenCalledWith(false);
    });

    it('should handle errors in listeners gracefully', () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      const faultyListener = jest.fn(() => {
        throw new Error('Listener error');
      });
      const goodListener = jest.fn();

      monitor.addListener(faultyListener);
      monitor.addListener(goodListener);

      monitor.notifyListeners(false);

      expect(faultyListener).toHaveBeenCalled();
      expect(goodListener).toHaveBeenCalled();
      expect(consoleSpy).toHaveBeenCalledWith(
        'Error in network status listener:',
        expect.any(Error)
      );

      consoleSpy.mockRestore();
    });

    it('should return current status', () => {
      monitor.isOnline = true;
      monitor.lastCheck = 12345;

      const status = monitor.getStatus();

      expect(status.isOnline).toBe(true);
      expect(status.lastCheck).toBe(12345);
    });
  });
});
