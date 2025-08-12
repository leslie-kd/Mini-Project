import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import MapView, {
  Polyline,
  Marker,
  PROVIDER_OPENSTREETMAP,
} from 'react-native-maps';
import tripService from '../services/tripService';
import locationUtils from '../utils/locationUtils';

const { width } = Dimensions.get('window');

const TripDetailScreen = ({ route, navigation }) => {
  const { tripId } = route.params;
  const [trip, setTrip] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isReplaying, setIsReplaying] = useState(false);
  const [replayProgress, setReplayProgress] = useState(0);
  const [replaySpeed, setReplaySpeed] = useState(2); // 1x, 2x, 4x
  const [currentReplayPoint, setCurrentReplayPoint] = useState(null);

  const mapRef = useRef(null);
  const replayTimerRef = useRef(null);
  const animatedValue = useRef(new Animated.Value(0)).current;

  // Load trip data
  useEffect(() => {
    const loadTripData = async () => {
      try {
        setIsLoading(true);
        const response = await tripService.getTrip(tripId);

        if (response.success) {
          setTrip(response.data);
          setError(null);
        } else {
          throw new Error(response.message || 'Failed to load trip data');
        }
      } catch (error) {
        console.error('❌ Trip detail error:', error);
        setError(error.message || 'Failed to load trip data');
      } finally {
        setIsLoading(false);
      }
    };

    loadTripData();

    // Clean up replay timer on unmount
    return () => {
      if (replayTimerRef.current) {
        clearInterval(replayTimerRef.current);
      }
    };
  }, [tripId]);

  // Fit map to trip coordinates when trip data loads
  useEffect(() => {
    if (trip && mapRef.current) {
      fitMapToTrip();
    }
  }, [trip]);

  // Handle replay animation
  useEffect(() => {
    if (isReplaying && trip) {
      startReplay();
    } else {
      stopReplay();
    }

    return () => stopReplay();
  }, [isReplaying, replaySpeed, trip]);

  const fitMapToTrip = () => {
    if (!trip || !mapRef.current) return;

    const coordinates = [
      ...trip.plannedRoute.pathCoordinates,
      ...trip.actualPath.map(point => ({
        latitude: point.latitude,
        longitude: point.longitude,
      })),
    ];

    if (coordinates.length > 0) {
      mapRef.current.fitToCoordinates(coordinates, {
        edgePadding: { top: 50, right: 50, bottom: 50, left: 50 },
        animated: true,
      });
    }
  };

  const startReplay = () => {
    if (!trip || !trip.actualPath || trip.actualPath.length === 0) return;

    // Clear any existing timer
    stopReplay();

    // Reset progress
    setReplayProgress(0);
    setCurrentReplayPoint(trip.actualPath[0]);

    // Calculate total trip duration in milliseconds
    const startTime = new Date(trip.startTime).getTime();
    const endTime = new Date(trip.endTime).getTime();
    const totalDuration = endTime - startTime;

    // Calculate replay duration based on speed (faster = shorter duration)
    const replayDuration = totalDuration / replaySpeed;

    // Calculate update interval (aim for smooth animation)
    const totalPoints = trip.actualPath.length;
    const updateInterval = Math.max(50, replayDuration / totalPoints);

    // Start replay timer
    let currentIndex = 0;

    replayTimerRef.current = setInterval(() => {
      if (currentIndex >= trip.actualPath.length - 1) {
        // End of replay
        setCurrentReplayPoint(trip.actualPath[trip.actualPath.length - 1]);
        setReplayProgress(100);
        stopReplay();
        setIsReplaying(false);
        return;
      }

      // Update current point
      currentIndex++;
      setCurrentReplayPoint(trip.actualPath[currentIndex]);

      // Update progress percentage
      const progress = (currentIndex / (trip.actualPath.length - 1)) * 100;
      setReplayProgress(progress);

      // Animate map to follow current point
      if (mapRef.current) {
        mapRef.current.animateCamera({
          center: {
            latitude: trip.actualPath[currentIndex].latitude,
            longitude: trip.actualPath[currentIndex].longitude,
          },
          zoom: 16,
          duration: 500,
        });
      }
    }, updateInterval);
  };

  const stopReplay = () => {
    if (replayTimerRef.current) {
      clearInterval(replayTimerRef.current);
      replayTimerRef.current = null;
    }
  };

  const toggleReplay = () => {
    setIsReplaying(!isReplaying);
  };

  const changeReplaySpeed = () => {
    // Cycle through speeds: 1x -> 2x -> 4x -> 1x
    const speeds = [1, 2, 4];
    const currentIndex = speeds.indexOf(replaySpeed);
    const nextIndex = (currentIndex + 1) % speeds.length;
    setReplaySpeed(speeds[nextIndex]);
  };

  const formatDate = dateString => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderAnalyticsCard = (title, value, icon, color = '#007AFF') => (
    <View style={styles.analyticsCard}>
      <Ionicons
        name={icon}
        size={24}
        color={color}
        style={styles.analyticsIcon}
      />
      <Text style={styles.analyticsValue}>{value}</Text>
      <Text style={styles.analyticsTitle}>{title}</Text>
    </View>
  );

  const renderEfficiencyBar = (label, value, color) => (
    <View style={styles.efficiencyBarContainer}>
      <Text style={styles.efficiencyLabel}>{label}</Text>
      <View style={styles.efficiencyBarWrapper}>
        <View
          style={[
            styles.efficiencyBarFill,
            { width: `${value}%`, backgroundColor: color },
          ]}
        />
      </View>
      <Text style={styles.efficiencyValue}>{value}%</Text>
    </View>
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading trip details...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle" size={64} color="#e74c3c" />
        <Text style={styles.errorTitle}>Error Loading Trip</Text>
        <Text style={styles.errorMessage}>{error}</Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.retryButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!trip) {
    return null;
  }

  const efficiency = tripService.calculateTripEfficiency(trip);
  const statusInfo = tripService.getTripStatusInfo(trip.status);

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: statusInfo.backgroundColor },
              ]}
            >
              <Ionicons
                name={statusInfo.icon}
                size={14}
                color={statusInfo.color}
              />
              <Text style={[styles.statusText, { color: statusInfo.color }]}>
                {statusInfo.label}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="arrow-back" size={24} color="#007AFF" />
            </TouchableOpacity>
          </View>
          <Text style={styles.title}>Trip Details</Text>
          <Text style={styles.subtitle}>{formatDate(trip.startTime)}</Text>
        </View>

        {/* Map View */}
        <View style={styles.mapContainer}>
          <MapView
            ref={mapRef}
            style={styles.map}
            provider={PROVIDER_OPENSTREETMAP}
            initialRegion={{
              latitude: trip.plannedRoute.startLocation.latitude,
              longitude: trip.plannedRoute.startLocation.longitude,
              latitudeDelta: 0.05,
              longitudeDelta: 0.05,
            }}
          >
            {/* Planned Route */}
            <Polyline
              coordinates={trip.plannedRoute.pathCoordinates}
              strokeWidth={4}
              strokeColor="rgba(0, 122, 255, 0.6)"
              lineDashPattern={[1, 3]}
            />

            {/* Actual Route */}
            <Polyline
              coordinates={trip.actualPath.map(point => ({
                latitude: point.latitude,
                longitude: point.longitude,
              }))}
              strokeWidth={4}
              strokeColor="#e74c3c"
            />

            {/* Start Marker */}
            <Marker
              coordinate={trip.plannedRoute.startLocation}
              title="Start"
              pinColor="#007AFF"
            >
              <Ionicons name="location" size={24} color="#007AFF" />
            </Marker>

            {/* End Marker */}
            <Marker
              coordinate={trip.plannedRoute.endLocation}
              title="Destination"
              pinColor="#e74c3c"
            >
              <Ionicons name="flag" size={24} color="#e74c3c" />
            </Marker>

            {/* Current Replay Point */}
            {currentReplayPoint && (
              <Marker
                coordinate={{
                  latitude: currentReplayPoint.latitude,
                  longitude: currentReplayPoint.longitude,
                }}
                title="Current Position"
              >
                <View style={styles.currentPositionMarker}>
                  <Ionicons name="navigate" size={20} color="#fff" />
                </View>
              </Marker>
            )}
          </MapView>

          {/* Map Legend */}
          <View style={styles.mapLegend}>
            <View style={styles.legendItem}>
              <View
                style={[
                  styles.legendLine,
                  {
                    backgroundColor: 'rgba(0, 122, 255, 0.6)',
                    borderStyle: 'dashed',
                  },
                ]}
              />
              <Text style={styles.legendText}>Planned Route</Text>
            </View>
            <View style={styles.legendItem}>
              <View
                style={[styles.legendLine, { backgroundColor: '#e74c3c' }]}
              />
              <Text style={styles.legendText}>Actual Route</Text>
            </View>
          </View>

          {/* Replay Controls */}
          <View style={styles.replayControls}>
            <TouchableOpacity
              style={styles.replayButton}
              onPress={toggleReplay}
            >
              <Ionicons
                name={isReplaying ? 'pause' : 'play'}
                size={24}
                color="#fff"
              />
            </TouchableOpacity>

            <View style={styles.progressBarContainer}>
              <View style={styles.progressBar}>
                <View
                  style={[styles.progressFill, { width: `${replayProgress}%` }]}
                />
              </View>
              <Text style={styles.progressText}>
                {Math.round(replayProgress)}%
              </Text>
            </View>

            <TouchableOpacity
              style={styles.speedButton}
              onPress={changeReplaySpeed}
            >
              <Text style={styles.speedButtonText}>{replaySpeed}x</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Trip Analytics */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Trip Analytics</Text>

          <View style={styles.analyticsGrid}>
            {renderAnalyticsCard(
              'Distance',
              tripService.formatDistance(trip.analytics.actualDistance),
              'speedometer',
              '#007AFF'
            )}

            {renderAnalyticsCard(
              'Duration',
              tripService.formatDuration(trip.analytics.actualDuration),
              'time',
              '#4CAF50'
            )}

            {renderAnalyticsCard(
              'Avg Speed',
              tripService.formatSpeed(trip.analytics.averageSpeed),
              'trending-up',
              '#FF9800'
            )}

            {renderAnalyticsCard(
              'Max Speed',
              tripService.formatSpeed(trip.analytics.maxSpeed),
              'flash',
              '#e74c3c'
            )}
          </View>
        </View>

        {/* Efficiency Metrics */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Route Efficiency</Text>

          {renderEfficiencyBar(
            'Route Adherence',
            efficiency.routeAdherence,
            getEfficiencyColor(efficiency.routeAdherence)
          )}

          {renderEfficiencyBar(
            'Time Efficiency',
            efficiency.timeEfficiency,
            getEfficiencyColor(efficiency.timeEfficiency)
          )}

          {renderEfficiencyBar(
            'Distance Efficiency',
            efficiency.distanceEfficiency,
            getEfficiencyColor(efficiency.distanceEfficiency)
          )}
        </View>

        {/* Trip Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Trip Details</Text>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Trip ID:</Text>
            <Text style={styles.detailValue}>{trip.tripId}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Start Time:</Text>
            <Text style={styles.detailValue}>{formatDate(trip.startTime)}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>End Time:</Text>
            <Text style={styles.detailValue}>{formatDate(trip.endTime)}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Algorithm:</Text>
            <Text style={styles.detailValue}>
              {trip.plannedRoute.algorithm.toUpperCase()}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Completion:</Text>
            <Text style={styles.detailValue}>
              {trip.analytics.completionPercentage.toFixed(1)}%
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Route Deviation:</Text>
            <Text style={styles.detailValue}>
              {trip.analytics.routeDeviation.toFixed(1)} meters
            </Text>
          </View>

          {trip.pausedIntervals && trip.pausedIntervals.length > 0 && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Paused Time:</Text>
              <Text style={styles.detailValue}>
                {tripService.formatDuration(trip.analytics.pausedDuration)}
              </Text>
            </View>
          )}
        </View>

        {/* Bottom Padding */}
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
};

const getEfficiencyColor = value => {
  if (value >= 80) return '#4CAF50'; // Green
  if (value >= 60) return '#FFC107'; // Yellow
  return '#F44336'; // Red
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  mapContainer: {
    height: 300,
    margin: 16,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  mapLegend: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 8,
    padding: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  legendLine: {
    width: 20,
    height: 3,
    marginRight: 8,
  },
  legendText: {
    fontSize: 12,
    color: '#333',
  },
  replayControls: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 20,
    padding: 8,
  },
  replayButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  progressBarContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressBar: {
    flex: 1,
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 2,
    overflow: 'hidden',
    marginRight: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#007AFF',
  },
  progressText: {
    color: '#fff',
    fontSize: 12,
    width: 36,
    textAlign: 'right',
  },
  speedButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 4,
    marginLeft: 10,
  },
  speedButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  currentPositionMarker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 4,
  },
  section: {
    margin: 16,
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  analyticsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  analyticsCard: {
    width: '48%',
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  analyticsIcon: {
    marginBottom: 8,
  },
  analyticsValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  analyticsTitle: {
    fontSize: 12,
    color: '#666',
  },
  efficiencyBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  efficiencyLabel: {
    width: '30%',
    fontSize: 14,
    color: '#333',
  },
  efficiencyBarWrapper: {
    flex: 1,
    height: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    overflow: 'hidden',
    marginHorizontal: 10,
  },
  efficiencyBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  efficiencyValue: {
    width: '10%',
    fontSize: 14,
    color: '#333',
    textAlign: 'right',
  },
  detailRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  detailLabel: {
    width: '40%',
    fontSize: 14,
    color: '#666',
  },
  detailValue: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
    marginTop: 12,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#e74c3c',
    marginTop: 16,
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default TripDetailScreen;
