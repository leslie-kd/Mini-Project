import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import offlineModeService from '../services/offlineMode';

/**
 * Offline mode indicator component
 * Shows a banner when the app is in offline mode
 */
const OfflineIndicator = ({ onRetryConnection }) => {
  // Only render if offline mode is enabled
  if (!offlineModeService.isOffline()) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Ionicons name="cloud-offline" size={16} color="white" />
      <Text style={styles.text}>Offline Mode</Text>
      {onRetryConnection && (
        <TouchableOpacity
          style={styles.retryButton}
          onPress={onRetryConnection}
        >
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FF9500',
    paddingVertical: 6,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  text: {
    color: 'white',
    fontWeight: '600',
    marginLeft: 8,
  },
  retryButton: {
    marginLeft: 'auto',
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  retryText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 12,
  },
});

export default OfflineIndicator;
