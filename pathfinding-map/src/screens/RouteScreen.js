import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  Alert,
  ScrollView,
  Dimensions,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Marker, Polyline, PROVIDER_DEFAULT } from 'react-native-maps';
import { useRoute } from '../contexts/RouteContext';
import { useTrip, TRIP_STATES } from '../contexts/TripContext';
import locationService from '../services/locationService';
import OfflineIndicator from '../components/OfflineIndicator';
import offlineModeService from '../services/offlineMode';

const { width, height } = Dimensions.get('window');

const RouteScreen = ({ navigation }) => {
  const mapRef = useRef(null);
  const [isMapReady, setIsMapReady] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [currentInstructionIndex, setCurrentInstructionIndex] = useState(0);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [trafficEnabled, setTrafficEnabled] = useState(true);

  // Get route data from context
  const {
    hasCalculatedRoute,
    routeData,
    startLocation,
    endLocation,
    routeCoordinates,
    isCalculatingRoute,
    routeError,
  } = useRoute();

  // Get trip data from context
  const {
    tripState,
    currentLocation,
    distanceTraveled,
    distanceRemaining,
    estimatedTimeRemaining,
    progressPercentage,
    isActive,
    isPaused,
    hasActiveTrip,
    hasRouteDeviation,
    startTrip,
    endTrip,
    pauseTrip,
    recalculateRoute,
    setVoiceGuidance,
    setTrafficEnabled: toggleTrafficData,
    resumeTrip,
    cancelTrip,
    setPlannedRoute,
  } = useTrip();

  // Map region state
  const [region, setRegion] = useState({
    latitude: 6.6756453,
    longitude: -1.5878276,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  });

  // Update map region when route data changes
  useEffect(() => {
    if (routeCoordinates && routeCoordinates.length > 1 && isMapReady) {
      fitMapToRoute();
    }
  }, [routeCoordinates?.length, isMapReady]);

  // Set planned route when route data is available
  useEffect(() => {
    if (hasCalculatedRoute && routeData && !hasActiveTrip) {
      setPlannedRoute(routeData);
    }
  }, [hasCalculatedRoute, routeData?.algorithm, hasActiveTrip]);

  // Voice guidance for turn-by-turn instructions
  useEffect(() => {
    // Import voice guidance service
    const voiceGuidanceService =
      require('../services/voiceGuidanceService').default;

    // Only provide voice guidance during active trips when enabled
    if (
      !hasActiveTrip ||
      !voiceEnabled ||
      !currentLocation ||
      !routeData?.instructions
    ) {
      return;
    }

    // Find the next instruction based on current location
    const findNextInstruction = () => {
      if (!routeData.instructions || routeData.instructions.length === 0)
        return null;

      // Find the closest upcoming instruction
      let closestDistance = Infinity;
      let nextInstructionIndex = -1;

      routeData.instructions.forEach((instruction, index) => {
        // Skip instructions we've already passed
        if (index <= currentInstructionIndex) return;

        // Get the waypoint for this instruction
        // If wayPoints is not available, we'll use the instruction's index to estimate position
        let waypoint;
        if (instruction.wayPoints && instruction.wayPoints.length > 0) {
          waypoint = instruction.wayPoints[0];
        } else if (routeCoordinates && routeCoordinates.length > 0) {
          // Estimate waypoint position based on instruction index and route coordinates
          const estimatedIndex = Math.floor(
            (index / routeData.instructions.length) * routeCoordinates.length
          );
          waypoint =
            routeCoordinates[
              Math.min(estimatedIndex, routeCoordinates.length - 1)
            ];
        }

        if (!waypoint) return;

        // Calculate distance to this instruction
        const distance = calculateDistance(
          currentLocation.latitude,
          currentLocation.longitude,
          waypoint.latitude,
          waypoint.longitude
        );

        // If this is closer than our current closest, update
        if (distance < closestDistance) {
          closestDistance = distance;
          nextInstructionIndex = index;
        }
      });

      // If we found a next instruction and it's within announcement range
      if (nextInstructionIndex !== -1 && closestDistance < 0.5) {
        // 500m announcement range
        return {
          instruction: routeData.instructions[nextInstructionIndex],
          distance: closestDistance,
          index: nextInstructionIndex,
        };
      }

      return null;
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

    // Check for next instruction
    const nextInstructionData = findNextInstruction();
    if (
      nextInstructionData &&
      nextInstructionData.index > currentInstructionIndex
    ) {
      // Announce the instruction
      voiceGuidanceService.announceTurn(
        nextInstructionData.instruction.instruction,
        nextInstructionData.distance
      );

      // Update current instruction index
      setCurrentInstructionIndex(nextInstructionData.index);
    }

    // Check for route deviation
    if (hasRouteDeviation) {
      voiceGuidanceService.announceDeviation();
    }
  }, [
    currentLocation,
    hasActiveTrip,
    voiceEnabled,
    hasRouteDeviation,
    currentInstructionIndex,
  ]);

  const fitMapToRoute = () => {
    if (mapRef.current && routeCoordinates && routeCoordinates.length > 1) {
      const coordinates = routeCoordinates;
      const latitudes = coordinates.map(coord => coord.latitude);
      const longitudes = coordinates.map(coord => coord.longitude);

      const minLat = Math.min(...latitudes);
      const maxLat = Math.max(...latitudes);
      const minLng = Math.min(...longitudes);
      const maxLng = Math.max(...longitudes);

      const centerLat = (minLat + maxLat) / 2;
      const centerLng = (minLng + maxLng) / 2;
      const deltaLat = (maxLat - minLat) * 1.3; // Add padding
      const deltaLng = (maxLng - minLng) * 1.3;

      const newRegion = {
        latitude: centerLat,
        longitude: centerLng,
        latitudeDelta: Math.max(deltaLat, 0.01),
        longitudeDelta: Math.max(deltaLng, 0.01),
      };

      mapRef.current.animateToRegion(newRegion, 1000);
    }
  };

  const handleStartTrip = async () => {
    try {
      if (!routeData) {
        Alert.alert('No Route', 'Please calculate a route first');
        return;
      }

      // Check location permissions
      const permissionResult = await locationService.checkPermissions();
      if (!permissionResult.granted) {
        Alert.alert(
          'Location Permission Required',
          'This app needs location access to track your trip progress.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Grant Permission',
              onPress: async () => {
                const requestResult =
                  await locationService.requestPermissions();
                if (requestResult.granted) {
                  handleStartTrip();
                }
              },
            },
          ]
        );
        return;
      }

      Alert.alert(
        'Start Trip',
        'This will start tracking your location and monitor your progress along the route.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Start',
            onPress: async () => {
              try {
                await startTrip(routeData);
                Alert.alert(
                  'Trip Started',
                  'Your trip has been started successfully!'
                );
              } catch (error) {
                Alert.alert('Error', 'Failed to start trip: ' + error.message);
              }
            },
          },
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to start trip: ' + error.message);
    }
  };

  const handleEndTrip = () => {
    Alert.alert('End Trip', 'Are you sure you want to end this trip?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'End Trip',
        style: 'destructive',
        onPress: async () => {
          try {
            await endTrip();
            Alert.alert(
              'Trip Ended',
              'Your trip has been completed successfully!'
            );
          } catch (error) {
            Alert.alert('Error', 'Failed to end trip: ' + error.message);
          }
        },
      },
    ]);
  };

  const handlePauseResume = async () => {
    try {
      if (isPaused) {
        await resumeTrip();
      } else {
        await pauseTrip();
      }
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  const handleCancelTrip = () => {
    Alert.alert(
      'Cancel Trip',
      'Are you sure you want to cancel this trip? All progress will be lost.',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              await cancelTrip();
              Alert.alert('Trip Cancelled', 'Your trip has been cancelled.');
            } catch (error) {
              Alert.alert('Error', 'Failed to cancel trip: ' + error.message);
            }
          },
        },
      ]
    );
  };

  const renderRouteInfo = () => (
    <View style={styles.routeInfoContainer}>
      <View style={styles.routeInfoHeader}>
        <Text style={styles.routeTitle}>Route Details</Text>
        <TouchableOpacity
          style={styles.instructionsButton}
          onPress={() => setShowInstructions(!showInstructions)}
        >
          <Ionicons
            name={showInstructions ? 'chevron-up' : 'list'}
            size={20}
            color="#007AFF"
          />
          <Text style={styles.instructionsButtonText}>
            {showInstructions ? 'Hide' : 'Instructions'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.routeStats}>
        <View style={styles.statItem}>
          <Ionicons name="location" size={16} color="#666" />
          <Text style={styles.statValue}>
            {routeData?.distance?.toFixed(1)} km
          </Text>
          <Text style={styles.statLabel}>Distance</Text>
        </View>
        <View style={styles.statItem}>
          <Ionicons name="time" size={16} color="#666" />
          <Text style={styles.statValue}>
            {Math.round(routeData?.duration || 0)} min
          </Text>
          <Text style={styles.statLabel}>Duration</Text>
        </View>
        <View style={styles.statItem}>
          <Ionicons name="car" size={16} color="#666" />
          <Text style={styles.statValue}>
            {routeData?.algorithm?.toUpperCase()}
          </Text>
          <Text style={styles.statLabel}>Algorithm</Text>
        </View>
      </View>

      {showInstructions && routeData?.instructions && (
        <ScrollView
          style={styles.instructionsContainer}
          showsVerticalScrollIndicator={false}
        >
          {routeData.instructions.map((instruction, index) => (
            <View key={index} style={styles.instructionItem}>
              <View style={styles.instructionIcon}>
                <Text style={styles.instructionNumber}>{index + 1}</Text>
              </View>
              <View style={styles.instructionContent}>
                <Text style={styles.instructionText}>
                  {instruction.instruction}
                </Text>
                <Text style={styles.instructionDistance}>
                  {(instruction.distance / 1000).toFixed(1)} km
                </Text>
              </View>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );

  const renderTripProgress = () => {
    // Ensure we have valid values for display
    const traveled =
      typeof distanceTraveled === 'number' ? distanceTraveled : 0;
    const remaining =
      typeof distanceRemaining === 'number' ? distanceRemaining : 0;
    const eta =
      typeof estimatedTimeRemaining === 'number' ? estimatedTimeRemaining : 0;
    const progress =
      typeof progressPercentage === 'number' ? progressPercentage : 0;

    return (
      <View style={styles.tripProgressContainer}>
        <Text style={styles.tripProgressTitle}>Trip Progress</Text>

        <View style={styles.progressStats}>
          <View style={styles.progressItem}>
            <Text style={styles.progressValue}>{traveled.toFixed(1)} km</Text>
            <Text style={styles.progressLabel}>Traveled</Text>
          </View>
          <View style={styles.progressItem}>
            <Text style={styles.progressValue}>{remaining.toFixed(1)} km</Text>
            <Text style={styles.progressLabel}>Remaining</Text>
          </View>
          <View style={styles.progressItem}>
            <Text style={styles.progressValue}>{Math.round(eta)} min</Text>
            <Text style={styles.progressLabel}>ETA</Text>
          </View>
        </View>

        <View style={styles.progressBarContainer}>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressBarFill,
                { width: `${Math.min(progress, 100)}%` },
              ]}
            />
          </View>
          <Text style={styles.progressPercentage}>{Math.round(progress)}%</Text>
        </View>
      </View>
    );
  };

  const renderActionButtons = () => (
    <View style={styles.actionButtonsContainer}>
      {!hasActiveTrip ? (
        <TouchableOpacity
          style={[styles.actionButton, styles.startButton]}
          onPress={handleStartTrip}
          disabled={!hasCalculatedRoute}
        >
          <Ionicons name="play" size={24} color="white" />
          <Text style={styles.actionButtonText}>Start Trip</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.tripControlButtons}>
          <TouchableOpacity
            style={[styles.actionButton, styles.pauseButton]}
            onPress={handlePauseResume}
          >
            <Ionicons
              name={isPaused ? 'play' : 'pause'}
              size={20}
              color="white"
            />
            <Text style={styles.actionButtonText}>
              {isPaused ? 'Resume' : 'Pause'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.endButton]}
            onPress={handleEndTrip}
          >
            <Ionicons name="stop" size={20} color="white" />
            <Text style={styles.actionButtonText}>End</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.cancelButton]}
            onPress={handleCancelTrip}
          >
            <Ionicons name="close" size={20} color="white" />
            <Text style={styles.actionButtonText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  if (!hasCalculatedRoute) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyState}>
          <Ionicons name="map-outline" size={64} color="#ccc" />
          <Text style={styles.emptyStateTitle}>No Route Calculated</Text>
          <Text style={styles.emptyStateText}>
            Please go back to the Input screen and calculate a route first.
          </Text>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.navigate('Input')}
          >
            <Text style={styles.backButtonText}>Calculate Route</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Function to retry connection to backend
  const handleRetryConnection = async () => {
    try {
      Alert.alert('Reconnecting', 'Attempting to connect to backend server...');

      // Disable offline mode and try to connect
      offlineModeService.setOfflineMode(false);

      // Log the backend URL for debugging
      console.log(
        '🔄 Attempting to connect to backend at:',
        process.env.EXPO_PUBLIC_BACKEND_URL
      );

      // Try a simple API call to test connection
      const response = await fetch(
        `${process.env.EXPO_PUBLIC_BACKEND_URL}/api/health`,
        {
          method: 'GET',
          timeout: 5000,
        }
      );

      if (response.ok) {
        const data = await response.json();
        console.log('✅ Backend connection successful:', data);
        Alert.alert('Connected', 'Successfully connected to backend server!');
      } else {
        console.warn('⚠️ Backend responded with status:', response.status);
        throw new Error(`Server responded with status ${response.status}`);
      }
    } catch (error) {
      console.error('❌ Failed to connect to backend:', error);
      Alert.alert(
        'Connection Failed',
        'Could not connect to the backend server. Continuing in offline mode.\n\nError: ' +
          error.message,
        [{ text: 'OK' }]
      );

      // Re-enable offline mode
      offlineModeService.setOfflineMode(true);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Offline Mode Indicator */}
      <OfflineIndicator onRetryConnection={handleRetryConnection} />

      {/* Map Container */}
      <View style={styles.mapContainer}>
        <MapView
          ref={mapRef}
          style={styles.map}
          provider={PROVIDER_DEFAULT}
          region={region}
          onRegionChange={setRegion}
          onMapReady={() => setIsMapReady(true)}
          showsUserLocation={hasActiveTrip}
          showsMyLocationButton={false}
          showsCompass={false}
          toolbarEnabled={false}
        >
          {/* Route Polyline */}
          {routeCoordinates && routeCoordinates.length > 1 && (
            <Polyline
              coordinates={routeCoordinates}
              strokeColor="#007AFF"
              strokeWidth={4}
              lineCap="round"
              lineJoin="round"
            />
          )}

          {/* Start Location Marker */}
          {startLocation && (
            <Marker
              coordinate={startLocation}
              title="Start"
              description={startLocation.address || 'Starting point'}
              pinColor="green"
            />
          )}

          {/* End Location Marker */}
          {endLocation && (
            <Marker
              coordinate={endLocation}
              title="Destination"
              description={endLocation.address || 'Destination'}
              pinColor="red"
            />
          )}

          {/* Current Location Marker (during active trip) */}
          {hasActiveTrip && currentLocation && (
            <Marker
              coordinate={currentLocation}
              title="Current Location"
              description="You are here"
            >
              <View style={styles.currentLocationMarker}>
                <View style={styles.currentLocationDot} />
              </View>
            </Marker>
          )}
        </MapView>

        {/* Map Controls */}
        <View style={styles.mapControls}>
          <TouchableOpacity
            style={styles.mapControlButton}
            onPress={fitMapToRoute}
          >
            <Ionicons name="resize" size={20} color="#007AFF" />
          </TouchableOpacity>

          {/* Recalculate Route Button - Only show when there's a route deviation */}
          {hasRouteDeviation && hasActiveTrip && (
            <TouchableOpacity
              style={[styles.mapControlButton, styles.recalculateButton]}
              onPress={() => {
                Alert.alert(
                  'Recalculate Route',
                  'You have deviated from the planned route. Would you like to recalculate?',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Recalculate',
                      onPress: async () => {
                        try {
                          await recalculateRoute();
                          Alert.alert(
                            'Route Updated',
                            'Your route has been recalculated based on your current location.'
                          );
                        } catch (error) {
                          Alert.alert(
                            'Error',
                            'Failed to recalculate route: ' + error.message
                          );
                        }
                      },
                    },
                  ]
                );
              }}
            >
              <Ionicons name="refresh" size={20} color="#FF9500" />
            </TouchableOpacity>
          )}

          {/* Voice Guidance Toggle */}
          <TouchableOpacity
            style={styles.mapControlButton}
            onPress={() => {
              const isEnabled = setVoiceGuidance(!voiceEnabled);
              setVoiceEnabled(isEnabled);
              Alert.alert(
                'Voice Guidance',
                isEnabled ? 'Voice guidance enabled' : 'Voice guidance disabled'
              );
            }}
          >
            <Ionicons
              name={voiceEnabled ? 'volume-high' : 'volume-mute'}
              size={20}
              color="#007AFF"
            />
          </TouchableOpacity>

          {/* Traffic Data Toggle */}
          <TouchableOpacity
            style={styles.mapControlButton}
            onPress={() => {
              const isEnabled = toggleTrafficData(!trafficEnabled);
              setTrafficEnabled(isEnabled);
              Alert.alert(
                'Traffic Data',
                isEnabled ? 'Traffic data enabled' : 'Traffic data disabled'
              );
            }}
          >
            <Ionicons
              name={trafficEnabled ? 'car' : 'car-outline'}
              size={20}
              color="#007AFF"
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Bottom Panel */}
      <View style={styles.bottomPanel}>
        {hasActiveTrip && renderTripProgress()}
        {renderRouteInfo()}
        {renderActionButtons()}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  mapControls: {
    position: 'absolute',
    top: 50,
    right: 16,
    flexDirection: 'column',
  },
  mapControlButton: {
    backgroundColor: 'white',
    borderRadius: 25,
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  recalculateButton: {
    backgroundColor: '#FFEFDB',
    borderWidth: 2,
    borderColor: '#FF9500',
  },
  currentLocationMarker: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#007AFF',
    borderWidth: 3,
    borderColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  currentLocationDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#007AFF',
  },
  bottomPanel: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 20,
    paddingHorizontal: 16,
    paddingBottom: 16,
    maxHeight: height * 0.6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  routeInfoContainer: {
    marginBottom: 16,
  },
  routeInfoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  routeTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  instructionsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#f0f8ff',
    borderRadius: 16,
  },
  instructionsButtonText: {
    color: '#007AFF',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 4,
  },
  routeStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    paddingVertical: 16,
    marginBottom: 12,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginTop: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  instructionsContainer: {
    maxHeight: 200,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 12,
  },
  instructionItem: {
    flexDirection: 'row',
    marginBottom: 12,
    alignItems: 'flex-start',
  },
  instructionIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  instructionNumber: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  instructionContent: {
    flex: 1,
  },
  instructionText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  instructionDistance: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  tripProgressContainer: {
    backgroundColor: '#e8f4fd',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  tripProgressTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  progressStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  progressItem: {
    alignItems: 'center',
  },
  progressValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#007AFF',
  },
  progressLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  progressBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    marginRight: 12,
  },
  progressBarFill: {
    height: 8,
    backgroundColor: '#007AFF',
    borderRadius: 4,
  },
  progressPercentage: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
    minWidth: 40,
  },
  actionButtonsContainer: {
    marginTop: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  startButton: {
    backgroundColor: '#34C759',
  },
  pauseButton: {
    backgroundColor: '#FF9500',
    flex: 1,
    marginRight: 8,
  },
  endButton: {
    backgroundColor: '#007AFF',
    flex: 1,
    marginHorizontal: 4,
  },
  cancelButton: {
    backgroundColor: '#FF3B30',
    flex: 1,
    marginLeft: 8,
  },
  tripControlButtons: {
    flexDirection: 'row',
  },
  actionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyStateTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  backButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  backButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default RouteScreen;
