import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { networkMonitor, checkNetworkStatus } from '../utils/networkUtils';

/**
 * Component that shows an offline notice when the device is not connected to the internet
 */
const OfflineNotice = ({ style }) => {
  const [isOnline, setIsOnline] = useState(true);
  const [slideAnim] = useState(new Animated.Value(-100));
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Initial network check
    checkInitialNetworkStatus();

    // Listen for network status changes
    const handleNetworkChange = online => {
      setIsOnline(online);

      if (!online && !isVisible) {
        // Show offline notice
        setIsVisible(true);
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          tension: 100,
          friction: 8,
        }).start();
      } else if (online && isVisible) {
        // Hide offline notice
        Animated.timing(slideAnim, {
          toValue: -100,
          duration: 300,
          useNativeDriver: true,
        }).start(() => {
          setIsVisible(false);
        });
      }
    };

    networkMonitor.addListener(handleNetworkChange);

    // Start monitoring if not already started
    if (!networkMonitor.checkInterval) {
      networkMonitor.startMonitoring(10000); // Check every 10 seconds
    }

    return () => {
      networkMonitor.removeListener(handleNetworkChange);
    };
  }, [slideAnim, isVisible]);

  const checkInitialNetworkStatus = async () => {
    const { isOnline: online } = await checkNetworkStatus();
    setIsOnline(online);

    if (!online) {
      setIsVisible(true);
      slideAnim.setValue(0);
    }
  };

  const handleRetryConnection = async () => {
    const { isOnline: online } = await checkNetworkStatus();

    if (online) {
      setIsOnline(true);
      // The network change listener will handle hiding the notice
    } else {
      // Show a brief feedback that retry was attempted
      Animated.sequence([
        Animated.timing(slideAnim, {
          toValue: -10,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 100,
          useNativeDriver: true,
        }),
      ]).start();
    }
  };

  if (!isVisible) {
    return null;
  }

  return (
    <Animated.View
      style={[
        styles.container,
        style,
        {
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <View style={styles.content}>
        <Ionicons name="cloud-offline" size={20} color="#fff" />
        <Text style={styles.text}>No internet connection</Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={handleRetryConnection}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="refresh" size={16} color="#fff" />
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: '#e74c3c',
    zIndex: 1000,
    elevation: 1000,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  text: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 8,
    marginRight: 12,
  },
  retryButton: {
    padding: 4,
  },
});

export default OfflineNotice;
