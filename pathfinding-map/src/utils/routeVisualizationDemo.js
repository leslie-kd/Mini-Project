/**
 * Demo utility for testing route visualization with various coordinate sets
 * This helps verify that the route display works correctly with different types of routes
 */

// Sample route data for testing route visualization
export const sampleRoutes = {
  // Short straight route
  shortStraight: {
    startLocation: { latitude: 37.7749, longitude: -122.4194 },
    endLocation: { latitude: 37.7849, longitude: -122.4094 },
    routeCoordinates: [
      { latitude: 37.7749, longitude: -122.4194 },
      { latitude: 37.7799, longitude: -122.4144 },
      { latitude: 37.7849, longitude: -122.4094 },
    ],
  },

  // Curved route with multiple waypoints
  curvedRoute: {
    startLocation: { latitude: 37.7749, longitude: -122.4194 },
    endLocation: { latitude: 37.7949, longitude: -122.3994 },
    routeCoordinates: [
      { latitude: 37.7749, longitude: -122.4194 },
      { latitude: 37.7769, longitude: -122.4174 },
      { latitude: 37.7799, longitude: -122.4144 },
      { latitude: 37.7829, longitude: -122.4114 },
      { latitude: 37.7859, longitude: -122.4084 },
      { latitude: 37.7889, longitude: -122.4054 },
      { latitude: 37.7919, longitude: -122.4024 },
      { latitude: 37.7949, longitude: -122.3994 },
    ],
  },

  // Long route with many waypoints
  longRoute: {
    startLocation: { latitude: 37.7749, longitude: -122.4194 },
    endLocation: { latitude: 37.8049, longitude: -122.3894 },
    routeCoordinates: Array.from({ length: 15 }, (_, i) => ({
      latitude: 37.7749 + i * 0.002,
      longitude: -122.4194 + i * 0.002,
    })),
  },

  // Complex zigzag route
  zigzagRoute: {
    startLocation: { latitude: 37.7749, longitude: -122.4194 },
    endLocation: { latitude: 37.7849, longitude: -122.4094 },
    routeCoordinates: [
      { latitude: 37.7749, longitude: -122.4194 },
      { latitude: 37.7759, longitude: -122.4184 },
      { latitude: 37.7769, longitude: -122.4194 },
      { latitude: 37.7779, longitude: -122.4174 },
      { latitude: 37.7789, longitude: -122.4184 },
      { latitude: 37.7799, longitude: -122.4164 },
      { latitude: 37.7809, longitude: -122.4174 },
      { latitude: 37.7819, longitude: -122.4154 },
      { latitude: 37.7829, longitude: -122.4164 },
      { latitude: 37.7839, longitude: -122.4144 },
      { latitude: 37.7849, longitude: -122.4094 },
    ],
  },

  // Cross-country route (wide area)
  crossCountry: {
    startLocation: { latitude: 40.7128, longitude: -74.006 }, // New York
    endLocation: { latitude: 34.0522, longitude: -118.2437 }, // Los Angeles
    routeCoordinates: [
      { latitude: 40.7128, longitude: -74.006 }, // New York
      { latitude: 40.7589, longitude: -73.9851 }, // Bronx
      { latitude: 41.2033, longitude: -77.1945 }, // Pennsylvania
      { latitude: 39.7817, longitude: -86.1478 }, // Indiana
      { latitude: 41.2524, longitude: -95.998 }, // Nebraska
      { latitude: 39.7392, longitude: -104.9903 }, // Colorado
      { latitude: 35.687, longitude: -105.9378 }, // New Mexico
      { latitude: 34.0522, longitude: -118.2437 }, // Los Angeles
    ],
  },
};

/**
 * Validates route coordinates for proper format
 * @param {Array} coordinates - Array of coordinate objects
 * @returns {boolean} - True if coordinates are valid
 */
export const validateRouteCoordinates = coordinates => {
  if (!Array.isArray(coordinates) || coordinates.length < 2) {
    return false;
  }

  return coordinates.every(
    coord =>
      coord &&
      typeof coord.latitude === 'number' &&
      typeof coord.longitude === 'number' &&
      coord.latitude >= -90 &&
      coord.latitude <= 90 &&
      coord.longitude >= -180 &&
      coord.longitude <= 180
  );
};

/**
 * Calculates the bounding box for a set of coordinates
 * @param {Array} coordinates - Array of coordinate objects
 * @returns {Object} - Bounding box with min/max lat/lng
 */
export const calculateBoundingBox = coordinates => {
  if (!coordinates || coordinates.length === 0) {
    return null;
  }

  const lats = coordinates.map(coord => coord.latitude);
  const lngs = coordinates.map(coord => coord.longitude);

  return {
    minLatitude: Math.min(...lats),
    maxLatitude: Math.max(...lats),
    minLongitude: Math.min(...lngs),
    maxLongitude: Math.max(...lngs),
  };
};

/**
 * Calculates the center point of a route
 * @param {Array} coordinates - Array of coordinate objects
 * @returns {Object} - Center coordinate
 */
export const calculateRouteCenter = coordinates => {
  if (!coordinates || coordinates.length === 0) {
    return null;
  }

  const boundingBox = calculateBoundingBox(coordinates);
  if (!boundingBox) {
    return null;
  }

  return {
    latitude: (boundingBox.minLatitude + boundingBox.maxLatitude) / 2,
    longitude: (boundingBox.minLongitude + boundingBox.maxLongitude) / 2,
  };
};

/**
 * Estimates the appropriate zoom level for a route
 * @param {Array} coordinates - Array of coordinate objects
 * @returns {Object} - Suggested region with deltas
 */
export const calculateRouteRegion = coordinates => {
  if (!coordinates || coordinates.length === 0) {
    return null;
  }

  const boundingBox = calculateBoundingBox(coordinates);
  const center = calculateRouteCenter(coordinates);

  if (!boundingBox || !center) {
    return null;
  }

  // Add padding to the deltas
  const latitudeDelta =
    (boundingBox.maxLatitude - boundingBox.minLatitude) * 1.2;
  const longitudeDelta =
    (boundingBox.maxLongitude - boundingBox.minLongitude) * 1.2;

  return {
    latitude: center.latitude,
    longitude: center.longitude,
    latitudeDelta: Math.max(latitudeDelta, 0.01), // Minimum zoom level
    longitudeDelta: Math.max(longitudeDelta, 0.01),
  };
};

export default {
  sampleRoutes,
  validateRouteCoordinates,
  calculateBoundingBox,
  calculateRouteCenter,
  calculateRouteRegion,
};
