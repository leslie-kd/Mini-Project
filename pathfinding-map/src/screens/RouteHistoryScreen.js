import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import routeService from '../services/routeService';
import userUtils from '../utils/userUtils';

const RouteHistoryScreen = ({ navigation }) => {
  const [routes, setRoutes] = useState([]);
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

  // Initialize user ID and load route history
  useEffect(() => {
    const initializeAndLoadHistory = async () => {
      try {
        const currentUserId = await userUtils.getUserId();
        setUserId(currentUserId);
        await loadRouteHistory(currentUserId, 1);
      } catch (error) {
        console.error('❌ Failed to initialize route history:', error);
        setError('Failed to load route history');
      } finally {
        setIsLoading(false);
      }
    };

    initializeAndLoadHistory();
  }, []);

  const loadRouteHistory = async (userIdToUse, page = 1, isRefresh = false) => {
    try {
      if (isRefresh) {
        setIsRefreshing(true);
      }

      const result = await routeService.getRouteHistory(userIdToUse, {
        limit: 10,
        page: page,
      });

      if (result.success) {
        const { routes: newRoutes, pagination: newPagination } = result.data;

        if (page === 1 || isRefresh) {
          // Replace routes for first page or refresh
          setRoutes(newRoutes);
        } else {
          // Append routes for pagination
          setRoutes(prevRoutes => [...prevRoutes, ...newRoutes]);
        }

        setPagination(newPagination);
        setError(null);
      } else {
        throw new Error(result.message || 'Failed to load route history');
      }
    } catch (error) {
      console.error('❌ Route history error:', error);
      setError(error.message || 'Failed to load route history');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleRefresh = useCallback(async () => {
    if (userId) {
      await loadRouteHistory(userId, 1, true);
    }
  }, [userId]);

  const handleLoadMore = useCallback(async () => {
    if (userId && pagination.hasNextPage && !isLoading) {
      await loadRouteHistory(userId, pagination.currentPage + 1);
    }
  }, [userId, pagination, isLoading]);

  const handleRoutePress = route => {
    // Navigate to route screen with the selected route data
    const routeScreenParams = {
      routeData: route,
      startLocation: route.startLocation,
      endLocation: route.endLocation,
      routeCoordinates: route.pathCoordinates,
      algorithm: route.algorithm,
      distance: route.distance,
      duration: route.duration,
    };

    navigation.navigate('Route', routeScreenParams);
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

  const renderRouteItem = ({ item }) => (
    <TouchableOpacity
      style={styles.routeItem}
      onPress={() => handleRoutePress(item)}
      activeOpacity={0.7}
    >
      <View style={styles.routeHeader}>
        <View style={styles.algorithmBadge}>
          <Text style={styles.algorithmText}>
            {item.algorithm.toUpperCase()}
          </Text>
        </View>
        <Text style={styles.routeDate}>{formatDate(item.createdAt)}</Text>
      </View>

      <View style={styles.routeLocations}>
        <View style={styles.locationRow}>
          <Ionicons name="location" size={16} color="#007AFF" />
          <Text style={styles.locationText}>
            {formatAddress(item.startLocation)}
          </Text>
        </View>
        <View style={styles.locationRow}>
          <Ionicons name="flag" size={16} color="#e74c3c" />
          <Text style={styles.locationText}>
            {formatAddress(item.endLocation)}
          </Text>
        </View>
      </View>

      <View style={styles.routeStats}>
        <View style={styles.statItem}>
          <Ionicons name="speedometer" size={16} color="#666" />
          <Text style={styles.statText}>{item.distance.toFixed(2)} km</Text>
        </View>
        <View style={styles.statItem}>
          <Ionicons name="time" size={16} color="#666" />
          <Text style={styles.statText}>{Math.round(item.duration)} min</Text>
        </View>
        <View style={styles.statItem}>
          <Ionicons name="git-network" size={16} color="#666" />
          <Text style={styles.statText}>
            {item.pathCoordinates.length} points
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="map-outline" size={64} color="#ccc" />
      <Text style={styles.emptyTitle}>No Routes Yet</Text>
      <Text style={styles.emptySubtitle}>
        Calculate your first route on the Input tab to see it here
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

  if (isLoading && routes.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading route history...</Text>
      </View>
    );
  }

  if (error && routes.length === 0) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle" size={64} color="#e74c3c" />
        <Text style={styles.errorTitle}>Error Loading Routes</Text>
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
        <Text style={styles.title}>Route History</Text>
        <Text style={styles.subtitle}>
          {pagination.totalCount} route{pagination.totalCount !== 1 ? 's' : ''}{' '}
          saved
        </Text>
      </View>

      <FlatList
        data={routes}
        renderItem={renderRouteItem}
        keyExtractor={item => item.id || item._id}
        contentContainerStyle={
          routes.length === 0 ? styles.emptyList : styles.list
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
  routeItem: {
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
  routeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  algorithmBadge: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  algorithmText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  routeDate: {
    fontSize: 12,
    color: '#666',
  },
  routeLocations: {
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
  routeStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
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

export default RouteHistoryScreen;
