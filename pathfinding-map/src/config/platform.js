import { Platform } from 'react-native';

/**
 * Platform-specific configuration for iOS and Android
 */
export const PlatformConfig = {
  // Platform detection
  isIOS: Platform.OS === 'ios',
  isAndroid: Platform.OS === 'android',
  isWeb: Platform.OS === 'web',

  // Map configuration
  map: {
    // Default map region
    defaultRegion: {
      latitude: 37.78825,
      longitude: -122.4324,
      latitudeDelta: 0.0922,
      longitudeDelta: 0.0421,
    },

    // Platform-specific map settings
    provider: Platform.select({
      ios: undefined, // Use Apple Maps on iOS
      android: 'openstreetmap', // Use OpenStreetMap on Android
      default: 'openstreetmap',
    }),

    // Map style configurations
    mapStyle: Platform.select({
      ios: [], // Default Apple Maps style
      android: [], // Default OpenStreetMap style
      default: [],
    }),
  },

  // Location service configuration
  location: {
    // GPS accuracy settings
    accuracy: Platform.select({
      ios: 'high',
      android: 'high',
      default: 'balanced',
    }),

    // Timeout settings (in milliseconds)
    timeout: Platform.select({
      ios: 15000,
      android: 20000, // Android may need more time
      default: 15000,
    }),

    // Maximum age for cached location (in milliseconds)
    maximumAge: Platform.select({
      ios: 10000,
      android: 15000,
      default: 10000,
    }),
  },

  // UI configuration
  ui: {
    // Status bar configuration
    statusBar: {
      style: Platform.select({
        ios: 'light-content',
        android: 'light-content',
        default: 'default',
      }),
      backgroundColor: Platform.select({
        ios: undefined,
        android: '#007AFF',
        default: '#007AFF',
      }),
    },

    // Navigation bar configuration
    navigationBar: {
      headerStyle: {
        backgroundColor: '#007AFF',
        elevation: Platform.select({
          ios: 0,
          android: 4,
          default: 0,
        }),
        shadowOpacity: Platform.select({
          ios: 0.3,
          android: 0,
          default: 0,
        }),
      },
    },

    // Tab bar configuration
    tabBar: {
      style: {
        backgroundColor: Platform.select({
          ios: '#f8f9fa',
          android: '#ffffff',
          default: '#ffffff',
        }),
        borderTopWidth: Platform.select({
          ios: 0.5,
          android: 1,
          default: 1,
        }),
        elevation: Platform.select({
          ios: 0,
          android: 8,
          default: 0,
        }),
      },
    },
  },

  // Performance optimizations
  performance: {
    // Enable/disable specific optimizations per platform
    enableHermes: Platform.select({
      ios: true,
      android: true,
      default: false,
    }),

    // Memory management
    memoryWarningThreshold: Platform.select({
      ios: 0.8, // 80% memory usage
      android: 0.85, // 85% memory usage
      default: 0.8,
    }),

    // Animation settings
    animations: {
      duration: Platform.select({
        ios: 300,
        android: 250,
        default: 300,
      }),
      useNativeDriver: Platform.select({
        ios: true,
        android: true,
        default: false,
      }),
    },
  },

  // Network configuration
  network: {
    // API timeout settings
    timeout: Platform.select({
      ios: 30000,
      android: 35000, // Android may need more time for network requests
      default: 30000,
    }),

    // Retry configuration
    retryAttempts: Platform.select({
      ios: 3,
      android: 3,
      default: 3,
    }),

    // Connection check interval
    connectionCheckInterval: Platform.select({
      ios: 5000,
      android: 7000,
      default: 5000,
    }),
  },

  // Storage configuration
  storage: {
    // AsyncStorage key prefix
    keyPrefix: Platform.select({
      ios: '@PathfindingMap:',
      android: '@PathfindingMap:',
      default: '@PathfindingMap:',
    }),

    // Storage limits (in bytes)
    maxStorageSize: Platform.select({
      ios: 10 * 1024 * 1024, // 10MB
      android: 15 * 1024 * 1024, // 15MB
      default: 10 * 1024 * 1024,
    }),
  },

  // Feature flags
  features: {
    // Enable/disable features per platform
    enableBackgroundLocation: Platform.select({
      ios: false, // Requires special permissions
      android: false, // Requires special permissions
      default: false,
    }),

    enableHapticFeedback: Platform.select({
      ios: true,
      android: true,
      default: false,
    }),

    enablePushNotifications: Platform.select({
      ios: true,
      android: true,
      default: false,
    }),
  },
};

/**
 * Get platform-specific configuration value
 * @param {string} path - Dot notation path to config value
 * @param {*} defaultValue - Default value if path not found
 * @returns {*} Configuration value
 */
export const getPlatformConfig = (path, defaultValue = null) => {
  try {
    const keys = path.split('.');
    let value = PlatformConfig;

    for (const key of keys) {
      if (value && typeof value === 'object' && key in value) {
        value = value[key];
      } else {
        return defaultValue;
      }
    }

    return value;
  } catch (error) {
    console.warn(`Failed to get platform config for path: ${path}`, error);
    return defaultValue;
  }
};

/**
 * Check if current platform supports a specific feature
 * @param {string} featureName - Name of the feature to check
 * @returns {boolean} Whether the feature is supported
 */
export const isPlatformFeatureSupported = featureName => {
  return getPlatformConfig(`features.${featureName}`, false);
};

export default PlatformConfig;
