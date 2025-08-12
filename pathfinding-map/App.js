import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { View, ActivityIndicator, TouchableOpacity, Text } from 'react-native';

import {
  RouteScreen,
  RouteHistoryScreen,
  TripHistoryScreen,
  TripDetailScreen,
} from './src/screens';
import SimpleScreen from './src/screens/SimpleScreen';
import {
  getInitialState,
  saveNavigationState,
} from './src/utils/navigationPersistence';
import ErrorBoundary from './src/components/ErrorBoundary';
import OfflineNotice from './src/components/OfflineNotice';
import { RouteProvider, useRoute } from './src/contexts/RouteContext';
import { TripProvider } from './src/contexts/TripContext';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

// Stack Navigator for Trip screens
const TripStackNavigator = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="TripHistory" component={TripHistoryScreen} />
      <Stack.Screen name="TripDetail" component={TripDetailScreen} />
    </Stack.Navigator>
  );
};

// Tab Navigator component that can access route context
const AppTabNavigator = ({ initialState, onStateChange }) => {
  const { isRouteTabAccessible, isCalculatingRoute } = useRoute();

  return (
    <NavigationContainer
      initialState={initialState}
      onStateChange={onStateChange}
    >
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
          component={SimpleScreen}
          options={{
            title: 'Simple Screen',
            tabBarLabel: 'Simple',
          }}
        />
        <Tab.Screen
          name="Route"
          component={RouteScreen}
          options={{
            title: 'Route Map',
            tabBarLabel: 'Route',
            // Disable tab when no route is calculated
            tabBarStyle: !isRouteTabAccessible
              ? { display: 'none' }
              : undefined,
            tabBarButton: props => {
              // Show loading indicator when calculating
              if (isCalculatingRoute) {
                return (
                  <View
                    style={{
                      flex: 1,
                      justifyContent: 'center',
                      alignItems: 'center',
                      opacity: 0.6,
                      paddingVertical: 8,
                    }}
                  >
                    <ActivityIndicator size="small" color="#007AFF" />
                    <Text
                      style={{ fontSize: 10, color: '#007AFF', marginTop: 2 }}
                    >
                      Route
                    </Text>
                  </View>
                );
              }

              // Disable tab interaction when no route available
              if (!isRouteTabAccessible) {
                return (
                  <View
                    style={{
                      flex: 1,
                      justifyContent: 'center',
                      alignItems: 'center',
                      opacity: 0.3,
                      paddingVertical: 8,
                    }}
                  >
                    <Ionicons name="map-outline" size={24} color="gray" />
                    <Text style={{ fontSize: 10, color: 'gray', marginTop: 2 }}>
                      Route
                    </Text>
                  </View>
                );
              }

              // Normal tab button when route is available - use default behavior
              return (
                <TouchableOpacity {...props} style={[props.style, { flex: 1 }]}>
                  {props.children}
                </TouchableOpacity>
              );
            },
          }}
        />
        <Tab.Screen
          name="History"
          component={RouteHistoryScreen}
          options={{
            title: 'Route History',
            tabBarLabel: 'Routes',
          }}
        />
        <Tab.Screen
          name="Trips"
          component={TripStackNavigator}
          options={{
            title: 'Trip History',
            tabBarLabel: 'Trips',
            tabBarIcon: ({ focused, color, size }) => {
              const iconName = focused ? 'analytics' : 'analytics-outline';
              return <Ionicons name={iconName} size={size} color={color} />;
            },
          }}
        />
      </Tab.Navigator>
      <StatusBar style="light" />
    </NavigationContainer>
  );
};

export default function App() {
  const [isReady, setIsReady] = useState(false);
  const [initialState, setInitialState] = useState();

  useEffect(() => {
    const restoreState = async () => {
      try {
        const savedState = await getInitialState();
        if (savedState !== undefined) {
          setInitialState(savedState);
        }
      } finally {
        setIsReady(true);
      }
    };

    if (!isReady) {
      restoreState();
    }
  }, [isReady]);

  if (!isReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <ErrorBoundary fallbackMessage="The app encountered an unexpected error. Please restart the app.">
      <RouteProvider>
        <TripProvider>
          <View style={{ flex: 1 }}>
            <OfflineNotice />
            <AppTabNavigator
              initialState={initialState}
              onStateChange={saveNavigationState}
            />
          </View>
        </TripProvider>
      </RouteProvider>
    </ErrorBoundary>
  );
}
