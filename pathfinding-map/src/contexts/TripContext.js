/**
 * Trip Context for managing active trip state and location tracking
 */

import React, { createContext, useContext, useReducer, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import locationService from '../services/locationService';
import tripService from '../services/tripService';
import userUtils from '../utils/userUtils';
import voiceGuidanceService from '../services/voiceGuidanceService';
import trafficService from '../services/trafficService';
import recalculationService from '../services/recalculationService';

// Trip states
export const TRIP_STATES = {
  NOT_STARTED: 'not_started',
  IN_PROGRESS: 'in_progress',
  PAUSED: 'paused',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
};

// Initial state
const initialState = {
  // Trip status
  tripState: TRIP_STATES.NOT_STARTED,
  tripId: null,
  startTime: null,
  endTime: null,

  // Route data
  plannedRoute: null,
  currentRoute: null,

  // Location tracking
  currentLocation: null,
  locationHistory: [],
  isTrackingLocation: false,

  // Trip progress
  distanceTraveled: 0,
  distanceRemaining: 0,
  estimatedTimeRemaining: 0,
  progressPercentage: 0,

  // Trip statistics
  actualDuration: 0,
  averageSpeed: 0,
  maxSpeed: 0,

  // Error handling
  error: null,
  locationError: null,
};

// Action types
const ACTIONS = {
  START_TRIP: 'START_TRIP',
  END_TRIP: 'END_TRIP',
  PAUSE_TRIP: 'PAUSE_TRIP',
  RESUME_TRIP: 'RESUME_TRIP',
  CANCEL_TRIP: 'CANCEL_TRIP',
  UPDATE_LOCATION: 'UPDATE_LOCATION',
  UPDATE_PROGRESS: 'UPDATE_PROGRESS',
  SET_PLANNED_ROUTE: 'SET_PLANNED_ROUTE',
  SET_ERROR: 'SET_ERROR',
  CLEAR_ERROR: 'CLEAR_ERROR',
  RESTORE_TRIP: 'RESTORE_TRIP',
  START_LOCATION_TRACKING: 'START_LOCATION_TRACKING',
  STOP_LOCATION_TRACKING: 'STOP_LOCATION_TRACKING',
  SET_ROUTE_DEVIATION: 'SET_ROUTE_DEVIATION',
  RECALCULATE_ROUTE: 'RECALCULATE_ROUTE',
};

// Reducer function
function tripReducer(state, action) {
  switch (action.type) {
    case ACTIONS.START_TRIP:
      return {
        ...state,
        tripState: TRIP_STATES.IN_PROGRESS,
        tripId: action.payload.tripId,
        startTime: action.payload.startTime,
        endTime: null,
        locationHistory: [],
        distanceTraveled: 0,
        error: null,
      };

    case ACTIONS.END_TRIP:
      return {
        ...state,
        tripState: TRIP_STATES.COMPLETED,
        endTime: action.payload.endTime,
        actualDuration: action.payload.actualDuration,
        isTrackingLocation: false,
      };

    case ACTIONS.PAUSE_TRIP:
      return {
        ...state,
        tripState: TRIP_STATES.PAUSED,
        isTrackingLocation: false,
      };

    case ACTIONS.RESUME_TRIP:
      return {
        ...state,
        tripState: TRIP_STATES.IN_PROGRESS,
        isTrackingLocation: true,
      };

    case ACTIONS.CANCEL_TRIP:
      return {
        ...initialState,
        plannedRoute: state.plannedRoute,
      };

    case ACTIONS.UPDATE_LOCATION:
      const newLocationHistory = [
        ...state.locationHistory,
        action.payload.location,
      ];
      return {
        ...state,
        currentLocation: action.payload.location,
        locationHistory: newLocationHistory,
        locationError: null,
      };

    case ACTIONS.UPDATE_PROGRESS:
      return {
        ...state,
        distanceTraveled: action.payload.distanceTraveled,
        distanceRemaining: action.payload.distanceRemaining,
        estimatedTimeRemaining: action.payload.estimatedTimeRemaining,
        progressPercentage: action.payload.progressPercentage,
        averageSpeed: action.payload.averageSpeed,
        maxSpeed: Math.max(state.maxSpeed, action.payload.currentSpeed || 0),
      };

    case ACTIONS.SET_PLANNED_ROUTE:
      return {
        ...state,
        plannedRoute: action.payload.route,
        currentRoute: action.payload.route,
      };

    case ACTIONS.SET_ROUTE_DEVIATION:
      return {
        ...state,
        routeDeviation: action.payload.routeDeviation,
        deviationDistance: action.payload.deviationDistance,
        closestPointIndex: action.payload.closestPointIndex,
      };

    case ACTIONS.RECALCULATE_ROUTE:
      return {
        ...state,
        currentRoute: action.payload.newRoute,
        routeDeviation: false,
        deviationDistance: 0,
      };

    case ACTIONS.START_LOCATION_TRACKING:
      return {
        ...state,
        isTrackingLocation: true,
        locationError: null,
      };

    case ACTIONS.STOP_LOCATION_TRACKING:
      return {
        ...state,
        isTrackingLocation: false,
      };

    case ACTIONS.SET_ERROR:
      return {
        ...state,
        error: action.payload.error,
        locationError: action.payload.isLocationError
          ? action.payload.error
          : state.locationError,
      };

    case ACTIONS.CLEAR_ERROR:
      return {
        ...state,
        error: null,
        locationError: null,
      };

    case ACTIONS.RESTORE_TRIP:
      return {
        ...state,
        ...action.payload.tripState,
      };

    default:
      return state;
  }
}

// Create context
const TripContext = createContext();

// Trip provider component
export const TripProvider = ({ children }) => {
  const [state, dispatch] = useReducer(tripReducer, initialState);
  let locationWatchId = null;

  // Persist trip state to AsyncStorage
  const persistTripState = async tripState => {
    try {
      await AsyncStorage.setItem('tripState', JSON.stringify(tripState));
    } catch (error) {
      console.warn('Failed to persist trip state:', error);
    }
  };

  // Restore trip state from AsyncStorage
  const restoreTripState = async () => {
    try {
      const savedState = await AsyncStorage.getItem('tripState');
      if (savedState) {
        const parsedState = JSON.parse(savedState);
        // Only restore if there's an active trip
        if (
          parsedState.tripState === TRIP_STATES.IN_PROGRESS ||
          parsedState.tripState === TRIP_STATES.PAUSED
        ) {
          dispatch({
            type: ACTIONS.RESTORE_TRIP,
            payload: { tripState: parsedState },
          });

          // Resume location tracking if trip was in progress
          if (parsedState.tripState === TRIP_STATES.IN_PROGRESS) {
            startLocationTracking();
          }
        }
      }
    } catch (error) {
      console.warn('Failed to restore trip state:', error);
    }
  };

  // Start location tracking
  const startLocationTracking = async () => {
    try {
      console.log('🔍 Starting location tracking...');

      // Check permissions
      const permissionResult = await locationService.checkPermissions();
      if (!permissionResult.granted) {
        const requestResult = await locationService.requestPermissions();
        if (!requestResult.granted) {
          throw new Error('Location permissions not granted');
        }
      }

      dispatch({ type: ACTIONS.START_LOCATION_TRACKING });

      // Start watching location
      locationWatchId = await locationService.watchPosition(
        location => {
          console.log('📍 Location update:', location);
          dispatch({
            type: ACTIONS.UPDATE_LOCATION,
            payload: { location },
          });

          // Send location to backend if we have an active trip
          if (state.tripId && state.tripState === TRIP_STATES.IN_PROGRESS) {
            tripService
              .addLocationToTrip(state.tripId, {
                latitude: location.latitude,
                longitude: location.longitude,
                timestamp: new Date().toISOString(),
                accuracy: location.accuracy,
                speed: location.speed,
              })
              .catch(error => {
                console.warn(
                  '⚠️ Failed to send location to backend:',
                  error.message
                );
              });
          }

          // Calculate trip progress if we have a planned route
          if (state.plannedRoute) {
            calculateTripProgress(location);
          }
        },
        error => {
          console.error('❌ Location tracking error:', error);
          dispatch({
            type: ACTIONS.SET_ERROR,
            payload: { error: error.message, isLocationError: true },
          });
        },
        {
          accuracy: 6, // High accuracy
          timeout: 15000,
          maximumAge: 5000,
          interval: 5000, // Update every 5 seconds
          distanceFilter: 10, // Only update if moved 10 meters
        }
      );
    } catch (error) {
      console.error('❌ Failed to start location tracking:', error);
      dispatch({
        type: ACTIONS.SET_ERROR,
        payload: { error: error.message, isLocationError: true },
      });
    }
  };

  // Stop location tracking
  const stopLocationTracking = async () => {
    try {
      console.log('🛑 Stopping location tracking...');

      if (locationWatchId) {
        await locationService.clearWatch(locationWatchId);
        locationWatchId = null;
      }

      dispatch({ type: ACTIONS.STOP_LOCATION_TRACKING });
    } catch (error) {
      console.warn('Failed to stop location tracking:', error);
    }
  };

  // Store previous progress values for smoothing
  let prevProgressValues = {
    distanceTraveled: 0,
    distanceRemaining: 0,
    estimatedTimeRemaining: 0,
    progressPercentage: 0,
    lastClosestIndex: 0,
    updateCount: 0,
    lastLocation: null,
    lastUpdateTime: 0,
  };

  // Calculate trip progress based on current location
  const calculateTripProgress = currentLocation => {
    if (!state.plannedRoute || !state.plannedRoute.pathCoordinates) {
      console.log(
        '⚠️ Cannot calculate trip progress: missing planned route or path coordinates'
      );
      return;
    }

    try {
      console.log('📊 Calculating trip progress...');

      const routeCoordinates = state.plannedRoute.pathCoordinates;
      const totalDistance = state.plannedRoute.distance;

      // Validate input data
      if (!routeCoordinates.length) {
        console.warn('⚠️ Empty route coordinates array');
        return;
      }

      if (
        !currentLocation ||
        typeof currentLocation.latitude !== 'number' ||
        typeof currentLocation.longitude !== 'number'
      ) {
        console.warn('⚠️ Invalid current location:', currentLocation);
        return;
      }

      // Check if we've actually moved since the last update
      const currentTime = Date.now();
      const timeSinceLastUpdate =
        currentTime - prevProgressValues.lastUpdateTime;

      if (
        prevProgressValues.lastLocation &&
        prevProgressValues.updateCount > 0 &&
        timeSinceLastUpdate < 30000
      ) {
        // Within 30 seconds
        const distanceMoved = calculateDistance(
          prevProgressValues.lastLocation.latitude,
          prevProgressValues.lastLocation.longitude,
          currentLocation.latitude,
          currentLocation.longitude
        );

        // If we've moved less than 10 meters and speed is near zero, consider as stationary
        const isStationary =
          distanceMoved < 0.01 &&
          (!currentLocation.speed || currentLocation.speed < 0.5);

        if (isStationary) {
          console.log(
            '📍 User appears to be stationary, maintaining current progress values'
          );

          // If we're stationary, just update the ETA based on elapsed time
          const elapsedMinutes = timeSinceLastUpdate / 60000; // Convert ms to minutes
          const adjustedETA = Math.max(
            0,
            prevProgressValues.estimatedTimeRemaining - elapsedMinutes
          );

          // Only update the ETA, keep other values the same
          dispatch({
            type: ACTIONS.UPDATE_PROGRESS,
            payload: {
              distanceTraveled: prevProgressValues.distanceTraveled,
              distanceRemaining: prevProgressValues.distanceRemaining,
              estimatedTimeRemaining: adjustedETA,
              progressPercentage: prevProgressValues.progressPercentage,
              averageSpeed: 0,
              currentSpeed: 0,
            },
          });

          // Update the last update time but keep other previous values
          prevProgressValues = {
            ...prevProgressValues,
            lastUpdateTime: currentTime,
            estimatedTimeRemaining: adjustedETA,
          };

          return;
        }
      }

      // Find closest point on route and calculate progress along the route
      let closestDistance = Infinity;
      let closestIndex = 0;
      let closestPoint = null;
      let distanceAlongRoute = 0;
      let totalRouteLength = 0;

      // First calculate total route length by summing segments
      for (let i = 1; i < routeCoordinates.length; i++) {
        if (!routeCoordinates[i - 1] || !routeCoordinates[i]) continue;

        const segmentDistance = calculateDistance(
          routeCoordinates[i - 1].latitude,
          routeCoordinates[i - 1].longitude,
          routeCoordinates[i].latitude,
          routeCoordinates[i].longitude
        );
        totalRouteLength += segmentDistance;
      }

      // Find closest point and calculate distance traveled along route
      // Start searching from the previous closest index to avoid jumping backwards
      const startSearchIndex = Math.max(
        0,
        prevProgressValues.lastClosestIndex - 5
      );

      for (let i = startSearchIndex; i < routeCoordinates.length; i++) {
        if (!routeCoordinates[i]) continue;

        const distance = calculateDistance(
          currentLocation.latitude,
          currentLocation.longitude,
          routeCoordinates[i].latitude,
          routeCoordinates[i].longitude
        );

        if (distance < closestDistance) {
          closestDistance = distance;
          closestIndex = i;
          closestPoint = routeCoordinates[i];
        }
      }

      // Prevent going backwards on the route (unless significant deviation detected)
      if (
        closestIndex < prevProgressValues.lastClosestIndex &&
        prevProgressValues.lastClosestIndex - closestIndex < 10
      ) {
        closestIndex = prevProgressValues.lastClosestIndex;
      }

      // Calculate distance traveled along route up to closest point
      for (let i = 1; i <= closestIndex; i++) {
        if (!routeCoordinates[i - 1] || !routeCoordinates[i]) continue;

        distanceAlongRoute += calculateDistance(
          routeCoordinates[i - 1].latitude,
          routeCoordinates[i - 1].longitude,
          routeCoordinates[i].latitude,
          routeCoordinates[i].longitude
        );
      }

      // Ensure we have valid values
      if (totalRouteLength <= 0) {
        console.warn('⚠️ Invalid route length:', totalRouteLength);
        totalRouteLength = totalDistance || 1; // Fallback to route distance
      }

      // Calculate progress percentage based on actual distance along route
      const rawProgressPercentage = Math.min(
        (distanceAlongRoute / totalRouteLength) * 100,
        100
      );

      // Calculate distances
      const rawDistanceTraveled = (rawProgressPercentage / 100) * totalDistance;
      const rawDistanceRemaining = Math.max(
        0,
        totalDistance - rawDistanceTraveled
      );

      // Calculate ETA with improved accuracy
      // currentTime is already defined above
      const elapsedTime = state.startTime
        ? (currentTime - state.startTime) / 1000 / 60
        : 0; // minutes

      // Calculate average speed from actual travel data
      const averageSpeed =
        elapsedTime > 0 ? rawDistanceTraveled / (elapsedTime / 60) : 0; // km/h

      // Use current speed if available and reasonable, otherwise use average speed
      const currentSpeed = currentLocation.speed
        ? currentLocation.speed * 3.6
        : 0; // Convert m/s to km/h
      const calculationSpeed =
        currentSpeed > 3 && currentSpeed < 150
          ? // Weighted average: 70% current speed, 30% average speed
            currentSpeed * 0.7 + averageSpeed * 0.3
          : // Fallback to average speed or planned speed
            averageSpeed > 0
            ? averageSpeed
            : (state.plannedRoute?.distance / state.plannedRoute?.duration) *
              60;

      // Calculate ETA based on remaining distance and calculation speed
      const rawEstimatedTimeRemaining =
        calculationSpeed > 0
          ? (rawDistanceRemaining / calculationSpeed) * 60
          : // Fallback to planned duration if available
            (state.plannedRoute?.duration || 0) *
            (rawDistanceRemaining / (state.plannedRoute?.distance || 1));

      // Apply exponential moving average for smoothing
      // The first few updates use less smoothing to establish initial values
      const smoothingFactor = prevProgressValues.updateCount < 5 ? 0.7 : 0.2;

      // Apply smoothing to all values
      const smoothedDistanceTraveled =
        prevProgressValues.updateCount === 0
          ? rawDistanceTraveled
          : prevProgressValues.distanceTraveled * (1 - smoothingFactor) +
            rawDistanceTraveled * smoothingFactor;

      const smoothedDistanceRemaining =
        prevProgressValues.updateCount === 0
          ? rawDistanceRemaining
          : prevProgressValues.distanceRemaining * (1 - smoothingFactor) +
            rawDistanceRemaining * smoothingFactor;

      const smoothedEstimatedTimeRemaining =
        prevProgressValues.updateCount === 0
          ? rawEstimatedTimeRemaining
          : prevProgressValues.estimatedTimeRemaining * (1 - smoothingFactor) +
            rawEstimatedTimeRemaining * smoothingFactor;

      const smoothedProgressPercentage =
        prevProgressValues.updateCount === 0
          ? rawProgressPercentage
          : prevProgressValues.progressPercentage * (1 - smoothingFactor) +
            rawProgressPercentage * smoothingFactor;

      // Update previous values for next calculation
      prevProgressValues = {
        distanceTraveled: smoothedDistanceTraveled,
        distanceRemaining: smoothedDistanceRemaining,
        estimatedTimeRemaining: smoothedEstimatedTimeRemaining,
        progressPercentage: smoothedProgressPercentage,
        lastClosestIndex: closestIndex,
        updateCount: prevProgressValues.updateCount + 1,
        lastLocation: {
          latitude: currentLocation.latitude,
          longitude: currentLocation.longitude,
        },
        lastUpdateTime: currentTime,
      };

      // Check if user has deviated significantly from the route
      // If the closest point is more than 100 meters away, consider it a deviation
      const deviationThreshold = 0.1; // 100 meters in km
      const hasDeviated = closestDistance > deviationThreshold;

      // Update route deviation status if needed
      if (hasDeviated !== state.routeDeviation) {
        dispatch({
          type: ACTIONS.SET_ROUTE_DEVIATION,
          payload: {
            routeDeviation: hasDeviated,
            deviationDistance: closestDistance,
            closestPointIndex: closestIndex,
          },
        });
      }

      // Log progress data for debugging
      console.log('📊 Trip progress calculated:', {
        distanceTraveled: smoothedDistanceTraveled.toFixed(2) + ' km',
        distanceRemaining: smoothedDistanceRemaining.toFixed(2) + ' km',
        estimatedTimeRemaining:
          Math.round(smoothedEstimatedTimeRemaining) + ' min',
        progressPercentage: smoothedProgressPercentage.toFixed(1) + '%',
        averageSpeed: averageSpeed.toFixed(1) + ' km/h',
        currentSpeed: currentSpeed.toFixed(1) + ' km/h',
      });

      dispatch({
        type: ACTIONS.UPDATE_PROGRESS,
        payload: {
          distanceTraveled: smoothedDistanceTraveled,
          distanceRemaining: smoothedDistanceRemaining,
          estimatedTimeRemaining: smoothedEstimatedTimeRemaining,
          progressPercentage: smoothedProgressPercentage,
          averageSpeed,
          currentSpeed: currentLocation.speed || 0,
        },
      });
    } catch (error) {
      console.error('❌ Failed to calculate trip progress:', error);
    }
  };

  // Calculate distance between two coordinates
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Earth's radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Trip management functions
  const startTrip = async route => {
    try {
      const tripId = `trip_${Date.now()}`;
      const startTime = Date.now();
      const userId = await userUtils.getUserId();

      // Create trip in backend
      try {
        await tripService.createTrip({
          tripId,
          userId,
          routeId: route.id || route._id || `route_${Date.now()}`,
          startTime: new Date(startTime).toISOString(),
          plannedRoute: {
            startLocation: route.startLocation,
            endLocation: route.endLocation,
            algorithm: route.algorithm,
            pathCoordinates: route.pathCoordinates,
            distance: route.distance,
            duration: route.duration,
          },
        });
        console.log('✅ Trip created in backend');
      } catch (backendError) {
        console.warn(
          '⚠️ Failed to create trip in backend:',
          backendError.message
        );
        // Continue with local trip even if backend fails
      }

      dispatch({
        type: ACTIONS.START_TRIP,
        payload: { tripId, startTime },
      });

      if (route) {
        dispatch({
          type: ACTIONS.SET_PLANNED_ROUTE,
          payload: { route },
        });
      }

      await startLocationTracking();

      console.log('🚀 Trip started:', tripId);
    } catch (error) {
      console.error('❌ Failed to start trip:', error);
      dispatch({
        type: ACTIONS.SET_ERROR,
        payload: { error: error.message },
      });
    }
  };

  const endTrip = async () => {
    try {
      const endTime = Date.now();
      const actualDuration = state.startTime
        ? (endTime - state.startTime) / 1000 / 60
        : 0; // minutes

      await stopLocationTracking();

      // Complete trip in backend
      if (state.tripId) {
        try {
          const response = await tripService.completeTrip(
            state.tripId,
            new Date(endTime).toISOString()
          );
          console.log(
            '✅ Trip completed in backend with analytics:',
            response.data.analytics
          );
        } catch (backendError) {
          console.warn(
            '⚠️ Failed to complete trip in backend:',
            backendError.message
          );
          // Continue with local completion even if backend fails
        }
      }

      dispatch({
        type: ACTIONS.END_TRIP,
        payload: { endTime, actualDuration },
      });

      // Clear persisted state
      await AsyncStorage.removeItem('tripState');

      console.log('🏁 Trip ended. Duration:', actualDuration, 'minutes');
    } catch (error) {
      console.error('❌ Failed to end trip:', error);
      dispatch({
        type: ACTIONS.SET_ERROR,
        payload: { error: error.message },
      });
    }
  };

  const pauseTrip = async () => {
    await stopLocationTracking();
    dispatch({ type: ACTIONS.PAUSE_TRIP });
  };

  const resumeTrip = async () => {
    dispatch({ type: ACTIONS.RESUME_TRIP });
    await startLocationTracking();
  };

  const cancelTrip = async () => {
    // Make sure to stop location tracking first
    await stopLocationTracking();

    // Ensure locationWatchId is cleared
    if (locationWatchId) {
      try {
        await locationService.clearWatch(locationWatchId);
      } catch (error) {
        console.warn('Error clearing location watch:', error);
      }
      locationWatchId = null;
    }

    // Cancel trip in backend
    if (state.tripId) {
      try {
        await tripService.cancelTrip(state.tripId);
        console.log('✅ Trip cancelled in backend');
      } catch (backendError) {
        console.warn(
          '⚠️ Failed to cancel trip in backend:',
          backendError.message
        );
        // Continue with local cancellation even if backend fails
      }
    }

    // Dispatch cancel action to reset state
    dispatch({ type: ACTIONS.CANCEL_TRIP });

    // Remove persisted state
    await AsyncStorage.removeItem('tripState');

    console.log('❌ Trip cancelled and location tracking stopped');
  };

  const setPlannedRoute = route => {
    dispatch({
      type: ACTIONS.SET_PLANNED_ROUTE,
      payload: { route },
    });
  };

  // Recalculate route from current location to destination
  const recalculateRoute = async () => {
    if (!state.currentLocation || !state.plannedRoute?.endLocation) {
      console.warn(
        'Cannot recalculate route: missing current location or destination'
      );
      return false;
    }

    try {
      // Announce recalculation
      voiceGuidanceService.announceDeviation();

      // Get current location and destination
      const currentLocation = state.currentLocation;
      const destination = state.plannedRoute.endLocation;
      const algorithm = state.plannedRoute.algorithm || 'astar';

      // Recalculate route
      const result = await recalculationService.recalculateRoute(
        currentLocation,
        destination,
        algorithm
      );

      if (!result.success) {
        throw new Error(result.message || 'Route recalculation failed');
      }

      // Update route in state
      dispatch({
        type: ACTIONS.RECALCULATE_ROUTE,
        payload: { newRoute: result.data },
      });

      // Announce successful recalculation
      voiceGuidanceService.announceRecalculation();

      console.log('✅ Route recalculated successfully');
      return true;
    } catch (error) {
      console.error('❌ Failed to recalculate route:', error);
      dispatch({
        type: ACTIONS.SET_ERROR,
        payload: { error: error.message },
      });
      return false;
    }
  };

  // Enable/disable voice guidance
  const setVoiceGuidance = enabled => {
    return voiceGuidanceService.setEnabled(enabled);
  };

  // Enable/disable traffic data
  const setTrafficEnabled = enabled => {
    return trafficService.setEnabled(enabled);
  };

  const clearError = () => {
    dispatch({ type: ACTIONS.CLEAR_ERROR });
  };

  // Persist state changes
  useEffect(() => {
    if (state.tripState !== TRIP_STATES.NOT_STARTED) {
      persistTripState(state);
    }
  }, [state]);

  // Restore state on mount
  useEffect(() => {
    restoreTripState();

    // Cleanup on unmount
    return () => {
      if (locationWatchId) {
        locationService.clearWatch(locationWatchId);
      }
    };
  }, []);

  const value = {
    // State
    ...state,

    // Actions
    startTrip,
    endTrip,
    pauseTrip,
    resumeTrip,
    cancelTrip,
    setPlannedRoute,
    clearError,

    // New features
    recalculateRoute,
    setVoiceGuidance,
    setTrafficEnabled,

    // Computed values
    isActive: state.tripState === TRIP_STATES.IN_PROGRESS,
    isPaused: state.tripState === TRIP_STATES.PAUSED,
    isCompleted: state.tripState === TRIP_STATES.COMPLETED,
    hasActiveTrip:
      state.tripState === TRIP_STATES.IN_PROGRESS ||
      state.tripState === TRIP_STATES.PAUSED,
    hasRouteDeviation: state.routeDeviation === true,
  };

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>;
};

// Hook to use trip context
export const useTrip = () => {
  const context = useContext(TripContext);
  if (!context) {
    throw new Error('useTrip must be used within a TripProvider');
  }
  return context;
};

export default TripContext;
