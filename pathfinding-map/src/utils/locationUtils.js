/**
 * Location validation and formatting utilities
 */

/**
 * Validate if a string could be a valid address
 * @param {string} address - Address string to validate
 * @returns {boolean}
 */
export const isValidAddress = address => {
  if (!address || typeof address !== 'string') {
    return false;
  }

  const trimmed = address.trim();

  // Must be at least 3 characters and contain some alphanumeric characters
  if (trimmed.length < 3) {
    return false;
  }

  // Should contain at least one letter or number
  if (!/[a-zA-Z0-9]/.test(trimmed)) {
    return false;
  }

  // Should not be only special characters
  if (/^[^a-zA-Z0-9\s]+$/.test(trimmed)) {
    return false;
  }

  return true;
};

/**
 * Validate coordinate format string (e.g., "40.7128, -74.0060")
 * @param {string} coordinateString - Coordinate string to validate
 * @returns {boolean}
 */
export const isValidCoordinateString = coordinateString => {
  if (!coordinateString || typeof coordinateString !== 'string') {
    return false;
  }

  const parts = coordinateString.split(',').map(part => part.trim());
  if (parts.length !== 2) {
    return false;
  }

  const latitude = parseFloat(parts[0]);
  const longitude = parseFloat(parts[1]);

  return isValidCoordinates(latitude, longitude);
};

/**
 * Validate individual coordinate values
 * @param {number} latitude - Latitude value
 * @param {number} longitude - Longitude value
 * @returns {boolean}
 */
export const isValidCoordinates = (latitude, longitude) => {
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
};

/**
 * Format coordinates for display with specified precision
 * @param {number} latitude - Latitude coordinate
 * @param {number} longitude - Longitude coordinate
 * @param {number} precision - Decimal places (default: 6)
 * @returns {string}
 */
export const formatCoordinatesDisplay = (
  latitude,
  longitude,
  precision = 6
) => {
  if (!isValidCoordinates(latitude, longitude)) {
    throw new Error('Invalid coordinates provided');
  }

  const lat = parseFloat(latitude).toFixed(precision);
  const lng = parseFloat(longitude).toFixed(precision);

  return `${lat}, ${lng}`;
};

/**
 * Format coordinates with cardinal directions
 * @param {number} latitude - Latitude coordinate
 * @param {number} longitude - Longitude coordinate
 * @param {number} precision - Decimal places (default: 4)
 * @returns {string}
 */
export const formatCoordinatesWithCardinal = (
  latitude,
  longitude,
  precision = 4
) => {
  if (!isValidCoordinates(latitude, longitude)) {
    throw new Error('Invalid coordinates provided');
  }

  const latAbs = Math.abs(latitude).toFixed(precision);
  const lngAbs = Math.abs(longitude).toFixed(precision);
  const latDir = latitude >= 0 ? 'N' : 'S';
  const lngDir = longitude >= 0 ? 'E' : 'W';

  return `${latAbs}°${latDir}, ${lngAbs}°${lngDir}`;
};

/**
 * Parse coordinate string into coordinate object
 * @param {string} coordinateString - String in format "lat, lng"
 * @returns {Object|null} {latitude, longitude} or null if invalid
 */
export const parseCoordinateString = coordinateString => {
  if (!isValidCoordinateString(coordinateString)) {
    return null;
  }

  const parts = coordinateString.split(',').map(part => part.trim());
  const latitude = parseFloat(parts[0]);
  const longitude = parseFloat(parts[1]);

  return { latitude, longitude };
};

/**
 * Normalize address string for consistent formatting
 * @param {string} address - Address to normalize
 * @returns {string}
 */
export const normalizeAddress = address => {
  if (!address || typeof address !== 'string') {
    return '';
  }

  return address
    .trim()
    .replace(/\s+/g, ' ') // Replace multiple spaces with single space
    .replace(/,\s*,/g, ',') // Remove duplicate commas
    .replace(/^,|,$/g, ''); // Remove leading/trailing commas
};

/**
 * Validate location input (can be address or coordinates)
 * @param {string} input - Location input string
 * @returns {Object} {isValid: boolean, type: 'address'|'coordinates'|'invalid', parsed?: Object}
 */
export const validateLocationInput = input => {
  if (!input || typeof input !== 'string') {
    return { isValid: false, type: 'invalid' };
  }

  const trimmed = input.trim();

  // Check if it's coordinates
  if (isValidCoordinateString(trimmed)) {
    const parsed = parseCoordinateString(trimmed);
    return {
      isValid: true,
      type: 'coordinates',
      parsed,
    };
  }

  // Check if it's a valid address
  if (isValidAddress(trimmed)) {
    return {
      isValid: true,
      type: 'address',
      parsed: { address: normalizeAddress(trimmed) },
    };
  }

  return { isValid: false, type: 'invalid' };
};

/**
 * Calculate distance between two coordinates using Haversine formula
 * @param {Object} coord1 - First coordinate {latitude, longitude}
 * @param {Object} coord2 - Second coordinate {latitude, longitude}
 * @returns {number} Distance in kilometers
 */
export const calculateDistance = (coord1, coord2) => {
  if (
    !isValidCoordinates(coord1.latitude, coord1.longitude) ||
    !isValidCoordinates(coord2.latitude, coord2.longitude)
  ) {
    throw new Error('Invalid coordinates provided');
  }

  const R = 6371; // Earth's radius in kilometers
  const dLat = toRadians(coord2.latitude - coord1.latitude);
  const dLon = toRadians(coord2.longitude - coord1.longitude);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(coord1.latitude)) *
      Math.cos(toRadians(coord2.latitude)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  return parseFloat(distance.toFixed(2));
};

/**
 * Convert degrees to radians
 * @param {number} degrees - Degrees to convert
 * @returns {number} Radians
 */
export const toRadians = degrees => {
  return degrees * (Math.PI / 180);
};

/**
 * Format distance for display
 * @param {number} distance - Distance in kilometers
 * @returns {string} Formatted distance string
 */
export const formatDistance = distance => {
  if (typeof distance !== 'number' || isNaN(distance) || distance < 0) {
    return 'Unknown distance';
  }

  if (distance < 1) {
    return `${Math.round(distance * 1000)}m`;
  } else if (distance < 10) {
    return `${distance.toFixed(1)}km`;
  } else {
    return `${Math.round(distance)}km`;
  }
};

/**
 * Check if two coordinates are approximately equal within a tolerance
 * @param {Object} coord1 - First coordinate {latitude, longitude}
 * @param {Object} coord2 - Second coordinate {latitude, longitude}
 * @param {number} tolerance - Tolerance in degrees (default: 0.0001)
 * @returns {boolean}
 */
export const coordinatesEqual = (coord1, coord2, tolerance = 0.0001) => {
  if (
    !isValidCoordinates(coord1.latitude, coord1.longitude) ||
    !isValidCoordinates(coord2.latitude, coord2.longitude)
  ) {
    return false;
  }

  return (
    Math.abs(coord1.latitude - coord2.latitude) <= tolerance &&
    Math.abs(coord1.longitude - coord2.longitude) <= tolerance
  );
};

/**
 * Detect if input string looks like coordinates or an address
 * @param {string} input - Input string to analyze
 * @returns {'coordinates'|'address'|'unknown'}
 */
export const detectInputType = input => {
  if (!input || typeof input !== 'string') {
    return 'unknown';
  }

  const trimmed = input.trim();

  // Check if it looks like coordinates (numbers separated by comma)
  if (isValidCoordinateString(trimmed)) {
    return 'coordinates';
  }

  // Check if it contains typical coordinate patterns but might be invalid
  const coordinatePattern = /^-?\d+\.?\d*\s*,\s*-?\d+\.?\d*$/;
  if (coordinatePattern.test(trimmed)) {
    return 'coordinates';
  }

  // If it contains letters and looks like an address
  if (isValidAddress(trimmed)) {
    return 'address';
  }

  return 'unknown';
};
