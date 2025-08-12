import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { RouteProvider } from './src/contexts/RouteContext';
import { TripProvider } from './src/contexts/TripContext';
import ErrorBoundary from './src/components/ErrorBoundary';
import OfflineNotice from './src/components/OfflineNotice';

// Import the actual screens
import { InputScreen, RouteScreen, RouteHistoryScreen } from './src/screens';

const Tab = createBottomTabNavigator();

// Tab Navigator component
const AppTabNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === 'Input') {
            iconName = focused ? 'location' : 'location-outline';
          } else if (route.name === 'Route') {
            iconName = focused ? 'map' : 'map-outline';
          } else if (route.name === 'History') {
            iconName = focused ? 'time' : 'time-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#007AFF',
        tabBarInactiveTintColor: 'gray',
        headerStyle: {
          backgroundColor: '#007AFF',
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      })}
    >
      <Tab.Screen
        name="Input"
        component={InputScreen}
        options={{
          title: 'Location Input',
          tabBarLabel: 'Input',
        }}
      />
      <Tab.Screen
        name="Route"
        component={RouteScreen}
        options={{
          title: 'Route Map',
          tabBarLabel: 'Route',
        }}
      />
      <Tab.Screen
        name="History"
        component={RouteHistoryScreen}
        options={{
          title: 'Route History',
          tabBarLabel: 'History',
        }}
      />
    </Tab.Navigator>
  );
};

const GradualApp = () => {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    // Simulate loading state
    setTimeout(() => {
      setIsReady(true);
    }, 1000);
  }, []);

  if (!isReady) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <ErrorBoundary fallbackMessage="The app encountered an unexpected error. Please restart the app.">
      <RouteProvider>
        <TripProvider>
          <NavigationContainer>
            <View style={styles.container}>
              <OfflineNotice />
              <AppTabNavigator />
            </View>
          </NavigationContainer>
        </TripProvider>
      </RouteProvider>
    </ErrorBoundary>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  screen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 20,
  },
});

export default GradualApp;
