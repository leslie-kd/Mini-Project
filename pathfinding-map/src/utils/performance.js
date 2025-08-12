import { Platform, InteractionManager, Dimensions } from 'react-native';
import { PlatformConfig } from '../config/platform';

/**
 * Performance optimization utilities for Expo deployment
 */
class PerformanceUtils {
  constructor() {
    this.memoryWarnings = [];
    this.performanceMetrics = {};
    this.isLowEndDevice = this.detectLowEndDevice();
  }

  /**
   * Detect if the device is low-end based on available metrics
   * @returns {boolean} Whether the device is considered low-end
   */
  detectLowEndDevice() {
    try {
      const { width, height } = Dimensions.get('window');
      const screenSize = width * height;

      // Consider devices with smaller screens as potentially low-end
      const isSmallScreen = screenSize < 800 * 600;

      // Platform-specific detection
      if (Platform.OS === 'android') {
        // Android-specific low-end device detection
        return isSmallScreen;
      } else if (Platform.OS === 'ios') {
        // iOS-specific low-end device detection
        return isSmallScreen;
      }

      return false;
    } catch (error) {
      console.warn('Failed to detect device performance level:', error);
      return false;
    }
  }

  /**
   * Run a task after interactions are complete
   * @param {Function} task - Task to run
   * @param {string} taskName - Name of the task for debugging
   * @returns {Promise} Promise that resolves when task is complete
   */
  runAfterInteractions(task, taskName = 'unknown') {
    return new Promise((resolve, reject) => {
      InteractionManager.runAfterInteractions(() => {
        try {
          const startTime = Date.now();
          const result = task();
          const endTime = Date.now();

          // Log performance metrics
          this.logPerformanceMetric(taskName, endTime - startTime);

          if (result instanceof Promise) {
            result.then(resolve).catch(reject);
          } else {
            resolve(result);
          }
        } catch (error) {
          console.error(`Task ${taskName} failed:`, error);
          reject(error);
        }
      });
    });
  }

  /**
   * Debounce function calls to improve performance
   * @param {Function} func - Function to debounce
   * @param {number} delay - Delay in milliseconds
   * @returns {Function} Debounced function
   */
  debounce(func, delay = 300) {
    let timeoutId;
    return (...args) => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => func.apply(this, args), delay);
    };
  }

  /**
   * Throttle function calls to improve performance
   * @param {Function} func - Function to throttle
   * @param {number} limit - Time limit in milliseconds
   * @returns {Function} Throttled function
   */
  throttle(func, limit = 100) {
    let inThrottle;
    return (...args) => {
      if (!inThrottle) {
        func.apply(this, args);
        inThrottle = true;
        setTimeout(() => (inThrottle = false), limit);
      }
    };
  }

  /**
   * Optimize image loading based on device capabilities
   * @param {Object} imageProps - Image properties
   * @returns {Object} Optimized image properties
   */
  optimizeImageProps(imageProps) {
    const optimized = { ...imageProps };

    if (this.isLowEndDevice) {
      // Reduce image quality for low-end devices
      optimized.resizeMode = optimized.resizeMode || 'cover';
      optimized.loadingIndicatorSource = undefined; // Remove loading indicators

      // Add performance optimizations
      optimized.fadeDuration = 0; // Disable fade animation
      optimized.progressiveRenderingEnabled = true;
    }

    return optimized;
  }

  /**
   * Optimize map rendering based on device performance
   * @param {Object} mapProps - Map component properties
   * @returns {Object} Optimized map properties
   */
  optimizeMapProps(mapProps) {
    const optimized = { ...mapProps };

    if (this.isLowEndDevice) {
      // Reduce map complexity for low-end devices
      optimized.maxZoomLevel = Math.min(optimized.maxZoomLevel || 18, 16);
      optimized.loadingEnabled = true;
      optimized.loadingBackgroundColor = '#f8f9fa';

      // Disable expensive features
      optimized.showsBuildings = false;
      optimized.showsTraffic = false;
      optimized.showsIndoors = false;
    }

    return optimized;
  }

  /**
   * Log performance metrics for monitoring
   * @param {string} metricName - Name of the metric
   * @param {number} value - Metric value
   * @param {Object} metadata - Additional metadata
   */
  logPerformanceMetric(metricName, value, metadata = {}) {
    try {
      const timestamp = Date.now();
      const metric = {
        name: metricName,
        value,
        timestamp,
        platform: Platform.OS,
        isLowEndDevice: this.isLowEndDevice,
        ...metadata,
      };

      this.performanceMetrics[metricName] =
        this.performanceMetrics[metricName] || [];
      this.performanceMetrics[metricName].push(metric);

      // Keep only last 100 metrics per type
      if (this.performanceMetrics[metricName].length > 100) {
        this.performanceMetrics[metricName] =
          this.performanceMetrics[metricName].slice(-100);
      }

      // Log slow operations
      if (value > 1000) {
        // More than 1 second
        console.warn(`Slow operation detected: ${metricName} took ${value}ms`);
      }
    } catch (error) {
      console.warn('Failed to log performance metric:', error);
    }
  }

  /**
   * Get performance metrics summary
   * @returns {Object} Performance metrics summary
   */
  getPerformanceMetrics() {
    const summary = {};

    for (const [metricName, metrics] of Object.entries(
      this.performanceMetrics
    )) {
      const values = metrics.map(m => m.value);
      summary[metricName] = {
        count: values.length,
        average: values.reduce((a, b) => a + b, 0) / values.length,
        min: Math.min(...values),
        max: Math.max(...values),
        recent: metrics.slice(-10), // Last 10 measurements
      };
    }

    return summary;
  }

  /**
   * Monitor memory usage and warn about potential issues
   */
  monitorMemoryUsage() {
    try {
      // This is a placeholder for memory monitoring
      // In a real app, you might use native modules or other tools
      const threshold = PlatformConfig.performance.memoryWarningThreshold;

      // Simulate memory check (in a real app, this would use actual memory APIs)
      const simulatedMemoryUsage = Math.random();

      if (simulatedMemoryUsage > threshold) {
        this.handleMemoryWarning();
      }
    } catch (error) {
      console.warn('Memory monitoring failed:', error);
    }
  }

  /**
   * Handle memory warning by cleaning up resources
   */
  handleMemoryWarning() {
    try {
      console.warn('Memory warning detected, cleaning up resources...');

      // Clear old performance metrics
      for (const metricName of Object.keys(this.performanceMetrics)) {
        this.performanceMetrics[metricName] =
          this.performanceMetrics[metricName].slice(-50);
      }

      // Clear old memory warnings
      this.memoryWarnings = this.memoryWarnings.slice(-10);

      // Add memory warning to history
      this.memoryWarnings.push({
        timestamp: Date.now(),
        platform: Platform.OS,
        isLowEndDevice: this.isLowEndDevice,
      });

      // Force garbage collection if available
      if (global.gc) {
        global.gc();
      }
    } catch (error) {
      console.error('Failed to handle memory warning:', error);
    }
  }

  /**
   * Optimize component rendering based on device performance
   * @param {Object} componentProps - Component properties
   * @returns {Object} Optimized component properties
   */
  optimizeComponentProps(componentProps) {
    const optimized = { ...componentProps };

    if (this.isLowEndDevice) {
      // Disable expensive animations
      optimized.animationEnabled = false;
      optimized.fadeInDuration = 0;
      optimized.fadeOutDuration = 0;

      // Reduce update frequency
      optimized.updateInterval = Math.max(optimized.updateInterval || 100, 500);
    }

    return optimized;
  }

  /**
   * Create a performance-optimized timeout
   * @param {Function} callback - Callback function
   * @param {number} delay - Delay in milliseconds
   * @returns {number} Timeout ID
   */
  createOptimizedTimeout(callback, delay) {
    const optimizedDelay = this.isLowEndDevice ? Math.max(delay, 100) : delay;
    return setTimeout(callback, optimizedDelay);
  }

  /**
   * Create a performance-optimized interval
   * @param {Function} callback - Callback function
   * @param {number} interval - Interval in milliseconds
   * @returns {number} Interval ID
   */
  createOptimizedInterval(callback, interval) {
    const optimizedInterval = this.isLowEndDevice
      ? Math.max(interval, 500)
      : interval;
    return setInterval(callback, optimizedInterval);
  }
}

// Create and export singleton instance
const performanceUtils = new PerformanceUtils();

// Start memory monitoring
if (Platform.OS !== 'web') {
  setInterval(() => {
    performanceUtils.monitorMemoryUsage();
  }, 30000); // Check every 30 seconds
}

export default performanceUtils;
