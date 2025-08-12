import React, { useRef, useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import MapView, {
  Marker,
  Polyline,
  Callout,
  PROVIDER_OPENSTREETMAP,
} from 'react-native-maps';
import errorService from '../services/errorService';
import navigationService from '../services/navigationService';

const MapComponent = ({
  startLocation,
  endLocation,
  routeCoordinates,
  currentLocation,
  region,
  onRegionChange,
  showCurrentLocation = false,
  waypoints = [],
  onAddWaypoint,
  navigationInstructions = [],
  isNavigating = false,
  offlineMode = false,
}) => {
  const mapRef = useRef(null);
  const [isMapReady, setIsMapReady] = useState(false);
  const [mapError, setMapError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showOfflineMapControls, setShowOfflineMapControls] = useState(false);
  const [isCachingMap, setIsCachingMap] = useState(false);
  const [hasOfflineMaps, setHasOfflineMaps] = useState(false);

  // Function to fit map to show entire route or markers
  const fitMapToRoute = () => {
    try {
      if (mapRef.current && isMapReady) {
        let coordinatesToFit = [];

        // If we have route coordinates, fit to the entire route
        if (routeCoordinates && routeCoordinates.length > 0) {
          coordinatesToFit = routeCoordinates;
        }
        // Otherwise, fit to start and end markers
        else if (startLocation && endLocation) {
          coordinatesToFit = [startLocation, endLocation];
        }

        if (coordinatesToFit.length > 0) {
          mapRef.current.fitToCoordinates(coordinatesToFit, {
            edgePadding: { top: 80, right: 80, bottom: 80, left: 80 },
            animated: true,
          });
        }
      }
    } catch (error) {
      console.warn('Error fitting map to route:', error);
      errorService.logError(error, { context: 'fitMapToRoute' });
    }
  };

  // Handle map ready event
  const handleMapReady = () => {
    try {
      console.log('📍 Map is ready');
      setIsMapReady(true);
      setIsLoading(false);
      setMapError(null);
      fitMapToRoute();
    } catch (error) {
      console.error('Error in map ready handler:', error);
      setMapError(error);
      setIsLoading(false);
    }
  };

  // Handle map errors
  const handleMapError = error => {
    console.error('🗺️ Map error:', error);
    setMapError(error);
    setIsLoading(false);
    errorService.logError(error, { context: 'MapComponent' });
  };

  // Retry loading the map
  const retryMapLoad = () => {
    setMapError(null);
    setIsLoading(true);
    setIsMapReady(false);
  };

  // Fit to route/markers when locations or route coordinates change
  useEffect(() => {
    if (
      isMapReady &&
      (routeCoordinates?.length > 0 || (startLocation && endLocation))
    ) {
      // Small delay to ensure map is ready
      const timer = setTimeout(() => {
        fitMapToRoute();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [startLocation, endLocation, routeCoordinates, isMapReady]);

  // Check for offline maps on component mount
  useEffect(() => {
    const checkOfflineMaps = async () => {
      try {
        const hasOfflineMapsAvailable =
          await navigationService.hasOfflineMaps();
        setHasOfflineMaps(hasOfflineMapsAvailable);
      } catch (error) {
        console.warn('Failed to check offline maps:', error);
      }
    };

    checkOfflineMaps();
  }, []);

  // Handle long press to add waypoint
  const handleMapLongPress = event => {
    if (!onAddWaypoint) return;

    const { coordinate } = event.nativeEvent;

    Alert.alert(
      'Add Waypoint',
      'Do you want to add a waypoint at this location?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Add Waypoint',
          onPress: () => {
            onAddWaypoint({
              latitude: coordinate.latitude,
              longitude: coordinate.longitude,
              name: `Waypoint ${new Date().toLocaleTimeString()}`,
            });
          },
        },
      ]
    );
  };

  // Handle caching map for offline use
  const handleCacheMap = async () => {
    try {
      if (!mapRef.current) return;

      setIsCachingMap(true);

      // Get current region
      const currentRegion = region;

      // Cache map tiles
      const result = await navigationService.cacheMapRegion(currentRegion, 3);

      setIsCachingMap(false);

      if (result.success) {
        setHasOfflineMaps(true);
        Alert.alert(
          'Map Cached',
          `Successfully cached ${result.cachedTiles} map tiles for offline use.`
        );
      } else {
        Alert.alert('Cache Failed', `Failed to cache map: ${result.error}`);
      }
    } catch (error) {
      setIsCachingMap(false);
      Alert.alert(
        'Cache Error',
        `An error occurred while caching the map: ${error.message}`
      );
    }
  };

  // Handle clearing offline map cache
  const handleClearCache = async () => {
    try {
      Alert.alert(
        'Clear Map Cache',
        'Are you sure you want to clear all cached map data?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Clear Cache',
            style: 'destructive',
            onPress: async () => {
              const result = await navigationService.clearOfflineMapCache();
              if (result) {
                setHasOfflineMaps(false);
                Alert.alert(
                  'Cache Cleared',
                  'Offline map cache has been cleared.'
                );
              }
            },
          },
        ]
      );
    } catch (error) {
      Alert.alert('Error', `Failed to clear cache: ${error.message}`);
    }
  };

  // Show error state
  if (mapError) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="map" size={64} color="#ccc" />
        <Text style={styles.errorTitle}>Map Error</Text>
        <Text style={styles.errorMessage}>
          Unable to load the map. Please check your connection and try again.
        </Text>
        <TouchableOpacity style={styles.retryButton} onPress={retryMapLoad}>
          <Ionicons name="refresh" size={20} color="#fff" />
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Loading overlay */}
      {isLoading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading map...</Text>
        </View>
      )}

      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_OPENSTREETMAP}
        region={region}
        onRegionChange={onRegionChange}
        onMapReady={handleMapReady}
        onError={handleMapError}
        onLongPress={handleMapLongPress}
        loadingEnabled={true}
        loadingIndicatorColor="#007AFF"
        loadingBackgroundColor="#f8f9fa"
      >
        {/* Route polyline overlay */}
        {routeCoordinates && routeCoordinates.length > 1 && (
          <Polyline
            coordinates={routeCoordinates}
            strokeColor="#2196F3"
            strokeWidth={4}
            strokePattern={[1]}
            lineCap="round"
            lineJoin="round"
          />
        )}

        {/* Start location marker with enhanced styling */}
        {startLocation && (
          <Marker
            coordinate={startLocation}
            title="Start Location"
            description="Your starting point"
            pinColor="green"
            anchor={{ x: 0.5, y: 1 }}
            centerOffset={{ x: 0, y: -20 }}
          />
        )}

        {/* End location marker with enhanced styling */}
        {endLocation && (
          <Marker
            coordinate={endLocation}
            title="Destination"
            description="Your destination"
            pinColor="red"
            anchor={{ x: 0.5, y: 1 }}
            centerOffset={{ x: 0, y: -20 }}
          />
        )}

        {/* Waypoint markers */}
        {waypoints &&
          waypoints.map((waypoint, index) => (
            <Marker
              key={`waypoint-${waypoint.id || index}`}
              coordinate={{
                latitude: waypoint.latitude,
                longitude: waypoint.longitude,
              }}
              title={waypoint.name || `Waypoint ${index + 1}`}
              description={`Added at ${new Date(waypoint.timestamp || Date.now()).toLocaleTimeString()}`}
              pinColor="purple"
            >
              <View style={styles.waypointMarker}>
                <Text style={styles.waypointNumber}>{index + 1}</Text>
              </View>
              <Callout>
                <View style={styles.calloutContainer}>
                  <Text style={styles.calloutTitle}>
                    {waypoint.name || `Waypoint ${index + 1}`}
                  </Text>
                  <Text style={styles.calloutDescription}>
                    {waypoint.description ||
                      `Added at ${new Date(waypoint.timestamp || Date.now()).toLocaleTimeString()}`}
                  </Text>
                </View>
              </Callout>
            </Marker>
          ))}

        {/* Current location marker (shown during active trips) */}
        {showCurrentLocation && currentLocation && (
          <Marker
            coordinate={{
              latitude: currentLocation.latitude,
              longitude: currentLocation.longitude,
            }}
            title="Current Location"
            description="Your current position"
            anchor={{ x: 0.5, y: 0.5 }}
          >
            <View style={styles.currentLocationMarker}>
              <View style={styles.currentLocationDot} />
              <View style={styles.currentLocationPulse} />
            </View>
          </Marker>
        )}
      </MapView>

      {/* Offline map controls */}
      <View style={styles.mapControlsContainer}>
        <TouchableOpacity
          style={styles.mapControlButton}
          onPress={() => setShowOfflineMapControls(!showOfflineMapControls)}
        >
          <Ionicons
            name={offlineMode ? 'cloud-offline' : 'cloud-download'}
            size={24}
            color="#007AFF"
          />
        </TouchableOpacity>

        {showOfflineMapControls && (
          <View style={styles.offlineControlsPanel}>
            <Text style={styles.offlineControlsTitle}>Offline Maps</Text>

            {isCachingMap ? (
              <View style={styles.cachingIndicator}>
                <ActivityIndicator size="small" color="#007AFF" />
                <Text style={styles.cachingText}>Caching map...</Text>
              </View>
            ) : (
              <>
                <TouchableOpacity
                  style={styles.offlineButton}
                  onPress={handleCacheMap}
                >
                  <Ionicons name="download" size={18} color="#007AFF" />
                  <Text style={styles.offlineButtonText}>
                    Cache Current Area
                  </Text>
                </TouchableOpacity>

                {hasOfflineMaps && (
                  <TouchableOpacity
                    style={[styles.offlineButton, styles.clearCacheButton]}
                    onPress={handleClearCache}
                  >
                    <Ionicons name="trash" size={18} color="#dc3545" />
                    <Text
                      style={[styles.offlineButtonText, styles.clearCacheText]}
                    >
                      Clear Cache
                    </Text>
                  </TouchableOpacity>
                )}
              </>
            )}
          </View>
        )}
      </View>

      {/* Navigation instructions panel */}
      {isNavigating &&
        navigationInstructions &&
        navigationInstructions.length > 0 && (
          <View style={styles.instructionsPanel}>
            <View style={styles.instructionHeader}>
              <Ionicons name="navigate" size={20} color="#007AFF" />
              <Text style={styles.instructionHeaderText}>Navigation</Text>
            </View>

            <View style={styles.currentInstructionContainer}>
              <Text style={styles.currentInstructionText}>
                {navigationInstructions[0].instruction}
              </Text>
              {navigationInstructions[0].distance && (
                <Text style={styles.instructionDistanceText}>
                  {navigationInstructions[0].distance < 1000
                    ? `${Math.round(navigationInstructions[0].distance)}m`
                    : `${(navigationInstructions[0].distance / 1000).toFixed(1)}km`}
                </Text>
              )}
            </View>

            {navigationInstructions.length > 1 && (
              <View style={styles.nextInstructionContainer}>
                <Text style={styles.nextInstructionLabel}>Next:</Text>
                <Text style={styles.nextInstructionText} numberOfLines={1}>
                  {navigationInstructions[1].instruction}
                </Text>
              </View>
            )}
          </View>
        )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
  },
  map: {
    width: '100%',
    height: '100%',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(248, 249, 250, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
    fontWeight: '500',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    padding: 20,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  // Current location marker styles
  currentLocationMarker: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  currentLocationDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#007AFF',
    borderWidth: 2,
    borderColor: '#fff',
    position: 'absolute',
    zIndex: 2,
  },
  currentLocationPulse: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(0, 122, 255, 0.3)',
    position: 'absolute',
    zIndex: 1,
  },
  // Waypoint marker styles
  waypointMarker: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'purple',
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  waypointNumber: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  calloutContainer: {
    width: 160,
    padding: 10,
  },
  calloutTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  calloutDescription: {
    fontSize: 12,
    color: '#666',
  },
  // Offline map controls
  mapControlsContainer: {
    position: 'absolute',
    top: 16,
    right: 16,
    zIndex: 10,
  },
  mapControlButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  offlineControlsPanel: {
    position: 'absolute',
    top: 52,
    right: 0,
    width: 180,
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  offlineControlsTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333',
  },
  offlineButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 4,
    backgroundColor: '#f0f9ff',
    marginBottom: 8,
  },
  offlineButtonText: {
    fontSize: 12,
    color: '#007AFF',
    marginLeft: 8,
  },
  clearCacheButton: {
    backgroundColor: '#fff5f5',
  },
  clearCacheText: {
    color: '#dc3545',
  },
  cachingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  cachingText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 8,
  },
  // Navigation instructions panel
  instructionsPanel: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 70,
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  instructionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  instructionHeaderText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginLeft: 6,
  },
  currentInstructionContainer: {
    marginBottom: 8,
  },
  currentInstructionText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  instructionDistanceText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '600',
    marginTop: 4,
  },
  nextInstructionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  nextInstructionLabel: {
    fontSize: 12,
    color: '#666',
    marginRight: 6,
  },
  nextInstructionText: {
    fontSize: 12,
    color: '#333',
    flex: 1,
  },
});

export default MapComponent;
