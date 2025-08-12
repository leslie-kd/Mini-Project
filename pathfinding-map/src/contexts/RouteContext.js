import React, { createContext, useContext, useState, useCallback } from 'react';

// Create the Route Context
const RouteContext = createContext();

// Custom hook to use the Route Context
export const useRoute = () => {
  const context = useContext(RouteContext);
  if (!context) {
    throw new Error('useRoute must be used within a RouteProvider');
  }
  return context;
};

// Route Provider Component
export const RouteProvider = ({ children, initialState = {} }) => {
  // Route calculation state
  const [hasCalculatedRoute, setHasCalculatedRoute] = useState(
    initialState.hasCalculatedRoute || false
  );
  const [isCalculatingRoute, setIsCalculatingRoute] = useState(
    initialState.isCalculatingRoute || false
  );

  // Current route data
  const [routeData, setRouteData] = useState(initialState.routeData || null);
  const [startLocation, setStartLocation] = useState(
    initialState.startLocation || null
  );
  const [endLocation, setEndLocation] = useState(
    initialState.endLocation || null
  );
  const [routeCoordinates, setRouteCoordinates] = useState(
    initialState.routeCoordinates || null
  );

  // Route calculation status
  const [routeError, setRouteError] = useState(initialState.routeError || null);
  const [lastCalculationTime, setLastCalculationTime] = useState(
    initialState.lastCalculationTime || null
  );

  // Clear route data
  const clearRoute = useCallback(() => {
    setHasCalculatedRoute(false);
    setRouteData(null);
    setStartLocation(null);
    setEndLocation(null);
    setRouteCoordinates(null);
    setRouteError(null);
    setLastCalculationTime(null);
  }, []);

  // Set route data after successful calculation
  const setRoute = useCallback(data => {
    console.log('🗺️ RouteContext: Setting route data', data);

    setRouteData(data.routeData);
    setStartLocation(data.startLocation);
    setEndLocation(data.endLocation);
    setRouteCoordinates(data.routeCoordinates);
    setHasCalculatedRoute(true);
    setRouteError(null);
    setLastCalculationTime(new Date().toISOString());
  }, []);

  // Set route calculation status
  const setCalculationStatus = useCallback(isCalculating => {
    setIsCalculatingRoute(isCalculating);
    if (isCalculating) {
      setRouteError(null);
    }
  }, []);

  // Set route error
  const setCalculationError = useCallback(error => {
    setRouteError(error);
    setIsCalculatingRoute(false);
    // Don't clear existing route data on error - keep previous route if available
  }, []);

  // Check if route tab should be accessible
  const isRouteTabAccessible = hasCalculatedRoute && !isCalculatingRoute;

  // Get route summary for display
  const getRouteSummary = useCallback(() => {
    if (!routeData) return null;

    return {
      algorithm: routeData.algorithm,
      distance: routeData.distance,
      duration: routeData.duration,
      pointCount: routeCoordinates?.length || 0,
      calculatedAt: lastCalculationTime,
    };
  }, [routeData, routeCoordinates, lastCalculationTime]);

  const contextValue = {
    // State
    hasCalculatedRoute,
    isCalculatingRoute,
    routeData,
    startLocation,
    endLocation,
    routeCoordinates,
    routeError,
    lastCalculationTime,

    // Computed values
    isRouteTabAccessible,

    // Actions
    setRoute,
    clearRoute,
    setCalculationStatus,
    setCalculationError,
    getRouteSummary,
  };

  return (
    <RouteContext.Provider value={contextValue}>
      {children}
    </RouteContext.Provider>
  );
};

export default RouteContext;
