// Validation utility functions for data models

/**
 * Validates coordinate values
 */
const validateCoordinates = (latitude, longitude) => {
  return (
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180 &&
    !isNaN(latitude) &&
    !isNaN(longitude)
  );
};

/**
 * Validates location object
 */
const validateLocation = (location) => {
  if (!location || typeof location !== "object") {
    return false;
  }

  const { latitude, longitude, address } = location;

  // Validate required coordinates
  if (!validateCoordinates(latitude, longitude)) {
    return false;
  }

  // Validate optional address
  if (address !== undefined) {
    if (typeof address !== "string" || address.length > 500) {
      return false;
    }
  }

  return true;
};

/**
 * Validates algorithm type
 */
const validateAlgorithm = (algorithm) => {
  return algorithm === "astar" || algorithm === "dijkstra";
};

/**
 * Validates route data before saving
 */
const validateRouteData = (routeData) => {
  const errors = [];

  // Validate userId
  if (
    !routeData.userId ||
    typeof routeData.userId !== "string" ||
    routeData.userId.trim().length === 0
  ) {
    errors.push("User ID is required and must be a non-empty string");
  }

  // Validate start location
  if (!validateLocation(routeData.startLocation)) {
    errors.push("Start location is invalid or missing required coordinates");
  }

  // Validate end location
  if (!validateLocation(routeData.endLocation)) {
    errors.push("End location is invalid or missing required coordinates");
  }

  // Validate that start and end locations are different
  if (
    routeData.startLocation &&
    routeData.endLocation &&
    routeData.startLocation.latitude === routeData.endLocation.latitude &&
    routeData.startLocation.longitude === routeData.endLocation.longitude
  ) {
    errors.push("Start and end locations cannot be the same");
  }

  // Validate algorithm
  if (!validateAlgorithm(routeData.algorithm)) {
    errors.push("Algorithm must be either 'astar' or 'dijkstra'");
  }

  // Validate path coordinates
  if (!Array.isArray(routeData.pathCoordinates)) {
    errors.push("Path coordinates must be an array");
  } else {
    if (routeData.pathCoordinates.length < 2) {
      errors.push("Path must contain at least 2 coordinates");
    }

    for (let i = 0; i < routeData.pathCoordinates.length; i++) {
      const coord = routeData.pathCoordinates[i];
      if (!validateCoordinates(coord.latitude, coord.longitude)) {
        errors.push(`Invalid coordinates at path index ${i}`);
        break;
      }
    }
  }

  // Validate distance
  if (
    typeof routeData.distance !== "number" ||
    routeData.distance < 0 ||
    isNaN(routeData.distance)
  ) {
    errors.push("Distance must be a non-negative number");
  }

  // Validate duration
  if (
    typeof routeData.duration !== "number" ||
    routeData.duration < 0 ||
    isNaN(routeData.duration)
  ) {
    errors.push("Duration must be a non-negative number");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Validates user preferences data
 */
const validateUserPreferencesData = (preferencesData) => {
  const errors = [];

  // Validate userId
  if (
    !preferencesData.userId ||
    typeof preferencesData.userId !== "string" ||
    preferencesData.userId.trim().length === 0
  ) {
    errors.push("User ID is required and must be a non-empty string");
  }

  // Validate defaultAlgorithm
  if (
    preferencesData.defaultAlgorithm !== undefined &&
    !validateAlgorithm(preferencesData.defaultAlgorithm)
  ) {
    errors.push("Default algorithm must be either 'astar' or 'dijkstra'");
  }

  // Validate locationPermissions
  if (
    preferencesData.locationPermissions !== undefined &&
    typeof preferencesData.locationPermissions !== "boolean"
  ) {
    errors.push("Location permissions must be a boolean value");
  }

  // Validate mapStyle
  if (preferencesData.mapStyle !== undefined) {
    const validMapStyles = ["standard", "satellite", "terrain"];
    if (!validMapStyles.includes(preferencesData.mapStyle)) {
      errors.push("Map style must be 'standard', 'satellite', or 'terrain'");
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Sanitizes route data by removing invalid fields and setting defaults
 */
const sanitizeRouteData = (routeData) => {
  const sanitized = {};

  if (routeData.userId && typeof routeData.userId === "string") {
    sanitized.userId = routeData.userId.trim();
  }

  if (validateLocation(routeData.startLocation)) {
    sanitized.startLocation = {
      latitude: routeData.startLocation.latitude,
      longitude: routeData.startLocation.longitude,
      ...(routeData.startLocation.address && {
        address: routeData.startLocation.address.trim(),
      }),
    };
  }

  if (validateLocation(routeData.endLocation)) {
    sanitized.endLocation = {
      latitude: routeData.endLocation.latitude,
      longitude: routeData.endLocation.longitude,
      ...(routeData.endLocation.address && {
        address: routeData.endLocation.address.trim(),
      }),
    };
  }

  if (validateAlgorithm(routeData.algorithm)) {
    sanitized.algorithm = routeData.algorithm;
  } else {
    sanitized.algorithm = "astar"; // Default
  }

  if (Array.isArray(routeData.pathCoordinates)) {
    sanitized.pathCoordinates = routeData.pathCoordinates.filter((coord) =>
      validateCoordinates(coord.latitude, coord.longitude)
    );
  }

  if (typeof routeData.distance === "number" && routeData.distance >= 0) {
    sanitized.distance = routeData.distance;
  }

  if (typeof routeData.duration === "number" && routeData.duration >= 0) {
    sanitized.duration = routeData.duration;
  }

  return sanitized;
};

/**
 * Sanitizes user preferences data
 */
const sanitizeUserPreferencesData = (preferencesData) => {
  const sanitized = {};

  if (preferencesData.userId && typeof preferencesData.userId === "string") {
    sanitized.userId = preferencesData.userId.trim();
  }

  if (validateAlgorithm(preferencesData.defaultAlgorithm)) {
    sanitized.defaultAlgorithm = preferencesData.defaultAlgorithm;
  }

  if (typeof preferencesData.locationPermissions === "boolean") {
    sanitized.locationPermissions = preferencesData.locationPermissions;
  }

  const validMapStyles = ["standard", "satellite", "terrain"];
  if (validMapStyles.includes(preferencesData.mapStyle)) {
    sanitized.mapStyle = preferencesData.mapStyle;
  }

  return sanitized;
};

module.exports = {
  validateCoordinates,
  validateLocation,
  validateAlgorithm,
  validateRouteData,
  validateUserPreferencesData,
  sanitizeRouteData,
  sanitizeUserPreferencesData,
};
