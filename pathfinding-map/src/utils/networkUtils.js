/**
 * Network utilities for handling connectivity, offline detection, and network errors
 */

/**
 * Check if the device is online by attempting to fetch a lightweight resource
 * @returns {Promise<boolean>} True if online, false if offline
 */
export const checkNetworkConnectivity = async () => {
  try {
    // Use a lightweight endpoint to check connectivity
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

    const response = await fetch('https://httpbin.org/status/200', {
      method: 'HEAD',
      signal: controller.signal,
      cache: 'no-cache',
    });

    clearTimeout(timeoutId);
    return response.ok;
  } catch (error) {
    console.warn('Network connectivity check failed:', error.message);
    return false;
  }
};

/**
 * Enhanced network connectivity check with fallback endpoints
 * @returns {Promise<{isOnline: boolean, latency: number|null}>}
 */
export const checkNetworkStatus = async () => {
  // Include the backend server in the connectivity check
  const backendUrl = process.env.EXPO_PUBLIC_BACKEND_URL;

  const endpoints = [
    // Try our backend server first if available
    backendUrl ? `${backendUrl}/health` : null,
    // Then try these public endpoints as fallbacks
    'https://httpbin.org/status/200',
    'https://jsonplaceholder.typicode.com/posts/1',
    'https://api.github.com/zen',
  ].filter(Boolean); // Remove null entries

  const startTime = Date.now();

  for (const endpoint of endpoints) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);

      const response = await fetch(endpoint, {
        method: 'HEAD',
        signal: controller.signal,
        cache: 'no-cache',
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const latency = Date.now() - startTime;
        return { isOnline: true, latency };
      }
    } catch (error) {
      console.warn(`Connectivity check failed for ${endpoint}:`, error.message);
      continue;
    }
  }

  return { isOnline: false, latency: null };
};

/**
 * Retry mechanism for network requests
 * @param {Function} requestFunction - Function that returns a Promise
 * @param {Object} options - Retry options
 * @returns {Promise} Result of the request function
 */
export const retryNetworkRequest = async (requestFunction, options = {}) => {
  const {
    maxRetries = 3,
    baseDelay = 1000,
    maxDelay = 10000,
    backoffFactor = 2,
    shouldRetry = error => true,
  } = options;

  let lastError;
  let delay = baseDelay;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`🔄 Network request attempt ${attempt}/${maxRetries}`);
      const result = await requestFunction();
      console.log(`✅ Network request succeeded on attempt ${attempt}`);
      return result;
    } catch (error) {
      lastError = error;
      console.warn(
        `❌ Network request failed on attempt ${attempt}:`,
        error.message
      );

      // Don't retry if we shouldn't or if it's the last attempt
      if (!shouldRetry(error) || attempt === maxRetries) {
        break;
      }

      // Wait before retrying with exponential backoff
      console.log(`⏳ Waiting ${delay}ms before retry...`);
      await new Promise(resolve => setTimeout(resolve, delay));
      delay = Math.min(delay * backoffFactor, maxDelay);
    }
  }

  throw lastError;
};

/**
 * Determine if an error should trigger a retry
 * @param {Error} error - The error to check
 * @returns {boolean} True if the request should be retried
 */
export const shouldRetryRequest = error => {
  // Don't retry client errors (4xx status codes)
  if (error.status >= 400 && error.status < 500) {
    return false;
  }

  // Retry server errors (5xx status codes)
  if (error.status >= 500 && error.status < 600) {
    return true;
  }

  // Retry network errors, timeouts, and server errors
  const retryableErrors = [
    'NETWORK_ERROR',
    'TIMEOUT_ERROR',
    'FETCH_ERROR',
    'AbortError',
    'TypeError', // Often network-related in fetch
  ];

  return retryableErrors.some(
    errorType =>
      error.name === errorType ||
      error.code === errorType ||
      error.message.includes(errorType.toLowerCase())
  );
};

/**
 * Create a user-friendly error message based on the error type
 * @param {Error} error - The error to format
 * @returns {Object} Formatted error with title and message
 */
export const formatNetworkError = error => {
  const defaultError = {
    title: 'Network Error',
    message: 'Something went wrong. Please try again.',
    canRetry: true,
  };

  if (!error) return defaultError;

  // Handle specific error types
  if (error.name === 'AbortError' || error.code === 'TIMEOUT_ERROR') {
    return {
      title: 'Request Timeout',
      message:
        'The request took too long to complete. Please check your connection and try again.',
      canRetry: true,
    };
  }

  if (error.code === 'NETWORK_ERROR' || error.message.includes('fetch')) {
    return {
      title: 'Connection Error',
      message:
        'Unable to connect to the server. Please check your internet connection and try again.',
      canRetry: true,
    };
  }

  if (error.status === 404) {
    return {
      title: 'Service Not Found',
      message:
        'The requested service is not available. Please try again later.',
      canRetry: false,
    };
  }

  if (error.status >= 500) {
    return {
      title: 'Server Error',
      message:
        'The server is experiencing issues. Please try again in a few moments.',
      canRetry: true,
    };
  }

  if (error.status >= 400 && error.status < 500) {
    return {
      title: 'Request Error',
      message:
        error.message ||
        'There was an issue with your request. Please check your input and try again.',
      canRetry: false,
    };
  }

  return {
    title: 'Error',
    message: error.message || defaultError.message,
    canRetry: true,
  };
};

/**
 * Network status monitoring class
 */
export class NetworkMonitor {
  constructor() {
    this.isOnline = true;
    this.listeners = [];
    this.checkInterval = null;
    this.lastCheck = null;
  }

  /**
   * Start monitoring network status
   * @param {number} interval - Check interval in milliseconds (default: 30000)
   */
  startMonitoring(interval = 30000) {
    this.stopMonitoring(); // Clear any existing monitoring

    this.checkInterval = setInterval(async () => {
      const { isOnline } = await checkNetworkStatus();
      const wasOnline = this.isOnline;
      this.isOnline = isOnline;
      this.lastCheck = Date.now();

      // Notify listeners if status changed
      if (wasOnline !== isOnline) {
        console.log(
          `📶 Network status changed: ${isOnline ? 'online' : 'offline'}`
        );
        this.notifyListeners(isOnline);
      }
    }, interval);

    // Initial check
    this.checkNetworkStatus();
  }

  /**
   * Stop monitoring network status
   */
  stopMonitoring() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }

  /**
   * Add a listener for network status changes
   * @param {Function} listener - Callback function (isOnline) => void
   */
  addListener(listener) {
    this.listeners.push(listener);
  }

  /**
   * Remove a listener
   * @param {Function} listener - The listener to remove
   */
  removeListener(listener) {
    this.listeners = this.listeners.filter(l => l !== listener);
  }

  /**
   * Notify all listeners of status change
   * @param {boolean} isOnline - Current online status
   */
  notifyListeners(isOnline) {
    this.listeners.forEach(listener => {
      try {
        listener(isOnline);
      } catch (error) {
        console.error('Error in network status listener:', error);
      }
    });
  }

  /**
   * Check network status immediately
   */
  async checkNetworkStatus() {
    const { isOnline } = await checkNetworkStatus();
    const wasOnline = this.isOnline;
    this.isOnline = isOnline;
    this.lastCheck = Date.now();

    if (wasOnline !== isOnline) {
      this.notifyListeners(isOnline);
    }

    return isOnline;
  }

  /**
   * Get current network status
   * @returns {Object} Status information
   */
  getStatus() {
    return {
      isOnline: this.isOnline,
      lastCheck: this.lastCheck,
    };
  }
}

// Create a singleton instance
export const networkMonitor = new NetworkMonitor();

/**
 * Hook-like function for React components to use network status
 * @param {Function} onStatusChange - Callback for status changes
 * @returns {Object} Network status
 */
export const useNetworkStatus = onStatusChange => {
  const [status, setStatus] = React.useState({
    isOnline: networkMonitor.isOnline,
    lastCheck: networkMonitor.lastCheck,
  });

  React.useEffect(() => {
    const listener = isOnline => {
      const newStatus = {
        isOnline,
        lastCheck: Date.now(),
      };
      setStatus(newStatus);
      if (onStatusChange) {
        onStatusChange(newStatus);
      }
    };

    networkMonitor.addListener(listener);

    // Start monitoring if not already started
    if (!networkMonitor.checkInterval) {
      networkMonitor.startMonitoring();
    }

    return () => {
      networkMonitor.removeListener(listener);
    };
  }, [onStatusChange]);

  return status;
};
