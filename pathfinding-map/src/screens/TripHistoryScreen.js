import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import tripService from '../services/tripService';
import userUtils from '../utils/userUtils';

const TripHistoryScreen = ({ navigation }) => {
  const [trips, setTrips] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [userId, setUserId] = useState(null);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    hasNextPage: false,
    totalCount: 0,
  });

  // Initialize user ID and load trip history
  useEffect(() => {
    const initializeAndLoadHistory = async () => {
      try {
        const currentUserId = await userUtils.getUserId();
        setUserId(currentUserId);
        await loadTripHistory(currentUserId, 1);
      } catch (error) {
        console.error('❌ Failed to initialize trip history:', error);
        setError('Failed to load trip history');
      } finally {
        setIsLoading(false);
      }
    };

    initializeAndLoadHistory();
  }, []);

  const loadTripHistory = async (userIdToUse, page = 1, isRefresh = false) => {
    try {
      if (isRefresh) {
        setIsRefreshing(true);
      }

      const result = await tripService.getUserTrips(userIdToUse, {
        status: 'completed',
        limit: 10,
        page: page,
      });

      if (result.success) {
        const { trips: newTrips, pagination: newPagination } = result.data;

        if (page === 1 || isRefresh) {
          // Replace trips for first page or refresh
          setTrips(newTrips);
        } else {
          // Append trips for pagination
          setTrips(prevTrips => [...prevTrips, ...newTrips]);
        }

        setPagination(newPagination);
        setError(null);
      } else {
        throw new Error(result.message || 'Failed to load trip history');
      }
    } catch (error) {
      console.error('❌ Trip history error:', error);
      setError(error.message || 'Failed to load trip history');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleRefresh = useCallback(async () => {
    if (userId) {
      await loadTripHistory(userId, 1, true);
    }
  }, [userId]);

  const handleLoadMore = useCallback(async () => {
    if (userId && pagination.hasNextPage && !isLoading) {
      await loadTripHistory(userId, pagination.currentPage + 1);
    }
  }, [userId, pagination, isLoading]);

  const handleTripPress = trip => {
    // Navigate to trip detail screen with the selected trip data
    navigation.navigate('TripDetail', { tripId: trip.tripId });
  };

  const formatDate = dateString => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatAddress = location => {
    if (location.address) {
      return location.address.length > 30
        ? location.address.substring(0, 30) + '...'
        : location.address;
    }
    return `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`;
  };

  const renderTripItem = ({ item }) => {
    const efficiency = tripService.calculateTripEfficiency(item);
    const statusInfo = tripService.getTripStatusInfo(item.status);

    return (
      <TouchableOpacity
        style={styles.tripItem}
        onPress={() => handleTripPress(item)}
        activeOpacity={0.7}
      >
        <View style={styles.tripHeader}>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: statusInfo.backgroundColor },
            ]}
          >
            <Ionicons
              name={statusInfo.icon}
              size={12}
              color={statusInfo.color}
            />
            <Text style={[styles.statusText, { color: statusInfo.color }]}>
              {statusInfo.label}
            </Text>
          </View>
          <Text style={styles.tripDate}>{formatDate(item.startTime)}</Text>
        </View>

        <View style={styles.tripLocations}>
          <View style={styles.locationRow}>
            <Ionicons name="location" size={16} color="#007AFF" />
            <Text style={styles.locationText}>
              {formatAddress(item.plannedRoute.startLocation)}
            </Text>
          </View>
          <View style={styles.locationRow}>
            <Ionicons name="flag" size={16} color="#e74c3c" />
            <Text style={styles.locationText}>
              {formatAddress(item.plannedRoute.endLocation)}
            </Text>
          </View>
        </View>

        <View style={styles.tripStats}>
          <View style={styles.statItem}>
            <Ionicons name="speedometer" size={16} color="#666" />
            <Text style={styles.statText}>
              {tripService.formatDistance(item.analytics.actualDistance)}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Ionicons name="time" size={16} color="#666" />
            <Text style={styles.statText}>
              {tripService.formatDuration(item.analytics.actualDuration)}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Ionicons name="trending-up" size={16} color="#666" />
            <Text style={styles.statText}>
              {tripService.formatSpeed(item.analytics.averageSpeed)}
            </Text>
          </View>
        </View>

        <View style={styles.efficiencyContainer}>
          <View style={styles.efficiencyBar}>
            <View
              style={[
                styles.efficiencyFill,
                {
                  width: `${efficiency.routeAdherence}%`,
                  backgroundColor: getEfficiencyColor(
                    efficiency.routeAdherence
                  ),
                },
              ]}
            />
          </View>
          <Text style={styles.efficiencyText}>
            {efficiency.routeAdherence}% Route Adherence
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const getEfficiencyColor = value => {
    if (value >= 80) return '#4CAF50'; // Green
    if (value >= 60) return '#FFC107'; // Yellow
    return '#F44336'; // Red
  };

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="analytics-outline" size={64} color="#ccc" />
      <Text style={styles.emptyTitle}>No Trips Yet</Text>
      <Text style={styles.emptySubtitle}>
        Complete your first trip to see analytics and history here
      </Text>
    </View>
  );

  const renderFooter = () => {
    if (!pagination.hasNextPage) return null;

    return (
      <View style={styles.footerContainer}>
        <TouchableOpacity
          style={styles.loadMoreButton}
          onPress={handleLoadMore}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="#007AFF" />
          ) : (
            <Text style={styles.loadMoreText}>Load More</Text>
          )}
        </TouchableOpacity>
      </View>
    );
  };

  if (isLoading && trips.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading trip history...</Text>
      </View>
    );
  }

  if (error && trips.length === 0) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle" size={64} color="#e74c3c" />
        <Text style={styles.errorTitle}>Error Loading Trips</Text>
        <Text style={styles.errorMessage}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={handleRefresh}>
          <Text style={styles.retryButtonText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Trip History</Text>
        <Text style={styles.subtitle}>
          {pagination.totalCount} trip{pagination.totalCount !== 1 ? 's' : ''}{' '}
          completed
        </Text>
      </View>

      <FlatList
        data={trips}
        renderItem={renderTripItem}
        keyExtractor={item => item.tripId}
        contentContainerStyle={
          trips.length === 0 ? styles.emptyList : styles.list
        }
        ListEmptyComponent={renderEmptyState}
        ListFooterComponent={renderFooter}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={['#007AFF']}
            tintColor="#007AFF"
          />
        }
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.1}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    padding: 20,
    paddingBottom: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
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
  list: {
    padding: 16,
  },
  emptyList: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tripItem: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  tripHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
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
  tripDate: {
    fontSize: 12,
    color: '#666',
  },
  tripLocations: {
    marginBottom: 12,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  locationText: {
    fontSize: 14,
    color: '#333',
    marginLeft: 8,
    flex: 1,
  },
  tripStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    marginBottom: 12,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  statText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
  },
  efficiencyContainer: {
    marginTop: 8,
  },
  efficiencyBar: {
    height: 6,
    backgroundColor: '#f0f0f0',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 4,
  },
  efficiencyFill: {
    height: '100%',
    borderRadius: 3,
  },
  efficiencyText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'right',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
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
  footerContainer: {
    padding: 16,
    alignItems: 'center',
  },
  loadMoreButton: {
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    minWidth: 100,
    alignItems: 'center',
  },
  loadMoreText: {
    color: '#007AFF',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default TripHistoryScreen;
