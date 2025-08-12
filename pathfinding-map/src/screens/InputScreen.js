import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  FlatList,
  Keyboard,
} from 'react-native';
import locationService from '../services/locationService';
import routeService from '../services/routeService';
import preferencesService from '../services/preferencesService';
import { APIError } from '../services/apiService';
import { validateLocationInput } from '../utils/locationUtils';
import userUtils from '../utils/userUtils';
import errorService from '../services/errorService';
import { ErrorBoundary } from '../components';
import { useRoute } from '../contexts/RouteContext';
import routingService from '../services/routingService';

const InputScreen = ({ navigation }) => {
  // Route context
  const {
    setRoute,
    setCalculationStatus,
    setCalculationError,
    isCalculatingRoute: contextIsCalculating,
  } = useRoute();

  // Form state
  const [currentLocation, setCurrentLocation] = useState('');
  const [destination, setDestination] = useState('');
  const [selectedAlgorithm, setSelectedAlgorithm] = useState('astar');

  // Loading and error states
  const [isLoadingCurrentLocation, setIsLoadingCurrentLocation] =
    useState(false);
  const [isCalculatingRoute, setIsCalculatingRoute] = useState(false);
  const [errors, setErrors] = useState({});

  // Validation state
  const [isFormValid, setIsFormValid] = useState(false);

  // Autocomplete suggestions state
  const [currentLocationSuggestions, setCurrentLocationSuggestions] = useState(
    []
  );
  const [destinationSuggestions, setDestinationSuggestions] = useState([]);
  const [showCurrentLocationSuggestions, setShowCurrentLocationSuggestions] =
    useState(false);
  const [showDestinationSuggestions, setShowDestinationSuggestions] =
    useState(false);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);

  // Permission state
  const [locationPermissionStatus, setLocationPermissionStatus] =
    useState(null);

  // User and preferences state
  const [userId, setUserId] = useState(null);
  const [isLoadingPreferences, setIsLoadingPreferences] = useState(true);

  // Refs for debouncing
  const currentLocationDebounceTimeout = useRef(null);
  const destinationDebounceTimeout = useRef(null);

  // Initialize user ID and load preferences on component mount
  useEffect(() => {
    const initializeUserAndPreferences = async () => {
      try {
        // Get or create user ID
        const currentUserId = await userUtils.getUserId();
        setUserId(currentUserId);

        // Load user preferences
        try {
          const preferencesResult =
            await preferencesService.getUserPreferences(currentUserId);
          if (preferencesResult.success && preferencesResult.data) {
            const preferences = preferencesResult.data;
            setSelectedAlgorithm(preferences.defaultAlgorithm || 'driving-car');
            console.log('✅ Loaded user preferences:', preferences);
          }
        } catch (preferencesError) {
          console.warn(
            '⚠️ Failed to load preferences, using defaults:',
            preferencesError.message
          );
          // Continue with default preferences
        }
      } catch (error) {
        console.error('❌ Failed to initialize user:', error);
        // Continue without user ID (will use fallback)
      } finally {
        setIsLoadingPreferences(false);
      }
    };

    const checkLocationPermission = async () => {
      try {
        const permissionResult = await locationService.checkPermissions();
        setLocationPermissionStatus(permissionResult.status);
      } catch (error) {
        console.warn('Failed to check location permissions:', error.message);
      }
    };

    initializeUserAndPreferences();
    checkLocationPermission();
  }, []);

  // Validate form whenever inputs change
  useEffect(() => {
    validateForm();
  }, [currentLocation, destination, selectedAlgorithm]);

  // Handle current location input changes with debounced suggestions
  useEffect(() => {
    // Clear previous timeout
    if (currentLocationDebounceTimeout.current) {
      clearTimeout(currentLocationDebounceTimeout.current);
    }

    // Don't fetch suggestions for coordinates or very short inputs
    if (
      !currentLocation ||
      currentLocation.length < 3 ||
      currentLocation.match(/^-?\d+\.?\d*\s*,\s*-?\d+\.?\d*$/)
    ) {
      setCurrentLocationSuggestions([]);
      setShowCurrentLocationSuggestions(false);
      return;
    }

    // Set a new timeout for debouncing
    currentLocationDebounceTimeout.current = setTimeout(async () => {
      setIsLoadingSuggestions(true);
      try {
        const suggestions =
          await locationService.getLocationSuggestions(currentLocation);
        setCurrentLocationSuggestions(suggestions);
        setShowCurrentLocationSuggestions(suggestions.length > 0);
      } catch (error) {
        console.warn('Failed to get location suggestions:', error.message);
      } finally {
        setIsLoadingSuggestions(false);
      }
    }, 500); // 500ms debounce

    return () => {
      if (currentLocationDebounceTimeout.current) {
        clearTimeout(currentLocationDebounceTimeout.current);
      }
    };
  }, [currentLocation]);

  // Handle destination input changes with debounced suggestions
  useEffect(() => {
    // Clear previous timeout
    if (destinationDebounceTimeout.current) {
      clearTimeout(destinationDebounceTimeout.current);
    }

    // Don't fetch suggestions for coordinates or very short inputs
    if (
      !destination ||
      destination.length < 3 ||
      destination.match(/^-?\d+\.?\d*\s*,\s*-?\d+\.?\d*$/)
    ) {
      setDestinationSuggestions([]);
      setShowDestinationSuggestions(false);
      return;
    }

    // Set a new timeout for debouncing
    destinationDebounceTimeout.current = setTimeout(async () => {
      setIsLoadingSuggestions(true);
      try {
        const suggestions =
          await locationService.getLocationSuggestions(destination);
        setDestinationSuggestions(suggestions);
        setShowDestinationSuggestions(suggestions.length > 0);
      } catch (error) {
        console.warn('Failed to get location suggestions:', error.message);
      } finally {
        setIsLoadingSuggestions(false);
      }
    }, 500); // 500ms debounce

    return () => {
      if (destinationDebounceTimeout.current) {
        clearTimeout(destinationDebounceTimeout.current);
      }
    };
  }, [destination]);

  const validateForm = () => {
    const newErrors = {};

    // Validate current location
    if (!currentLocation.trim()) {
      newErrors.currentLocation = 'Current location is required';
    } else if (!isValidLocationInput(currentLocation)) {
      newErrors.currentLocation =
        'Please enter a valid location or coordinates';
    }

    // Validate destination
    if (!destination.trim()) {
      newErrors.destination = 'Destination is required';
    } else if (!isValidLocationInput(destination)) {
      newErrors.destination = 'Please enter a valid destination or coordinates';
    }

    // Check if same location
    if (
      currentLocation.trim() &&
      destination.trim() &&
      currentLocation.trim().toLowerCase() === destination.trim().toLowerCase()
    ) {
      newErrors.destination =
        'Destination must be different from current location';
    }

    setErrors(newErrors);
    setIsFormValid(Object.keys(newErrors).length === 0);
  };

  const isValidLocationInput = input => {
    if (!input || !input.trim()) return false;

    const trimmed = input.trim();

    // Check if it's coordinates (lat, lng format)
    const coordPattern = /^-?\d+\.?\d*\s*,\s*-?\d+\.?\d*$/;
    if (coordPattern.test(trimmed)) {
      const coords = locationService.parseLocationString(trimmed);
      return coords !== null;
    }

    // Check if it's a reasonable address (at least 3 characters, contains letters)
    return trimmed.length >= 3 && /[a-zA-Z]/.test(trimmed);
  };

  // Handle location suggestion selection
  const handleSelectLocationSuggestion = (suggestion, isCurrentLocation) => {
    if (isCurrentLocation) {
      setCurrentLocation(suggestion.address);
      setShowCurrentLocationSuggestions(false);
    } else {
      setDestination(suggestion.address);
      setShowDestinationSuggestions(false);
    }
    Keyboard.dismiss();
  };

  // Handle permission request for location
  const handleRequestLocationPermission = async () => {
    try {
      const requestResult = await locationService.requestPermissions();
      setLocationPermissionStatus(requestResult.status);

      if (requestResult.granted) {
        // If permission granted, get current location
        handleUseCurrentLocation();
      } else {
        // Show explanation dialog if permission denied
        Alert.alert(
          'Location Permission Required',
          'This app needs location access to determine your current position. Please enable location permissions in your device settings.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Try Again',
              onPress: handleRequestLocationPermission,
            },
          ]
        );
      }
    } catch (error) {
      Alert.alert(
        'Permission Error',
        'Failed to request location permissions. Please try again or enter your location manually.',
        [{ text: 'OK' }]
      );
    }
  };

  const handleUseCurrentLocation = async () => {
    setIsLoadingCurrentLocation(true);

    try {
      console.log('🔍 Getting current location...');

      // Double-check permissions before getting location
      const permissionResult = await locationService.checkPermissions();
      console.log('📍 Permission status:', permissionResult.status);

      if (!permissionResult.granted) {
        throw new Error('Location permissions not granted');
      }

      // Get current location with more specific options
      const location = await locationService.getCurrentLocation({
        accuracy: 6, // High accuracy
        timeout: 20000, // 20 seconds timeout
        maximumAge: 5000, // 5 seconds max age
      });

      console.log('📍 Got location:', location);

      // Check if we got a valid location (not the default SF coordinates)
      if (location.latitude === 37.78825 && location.longitude === -122.4324) {
        console.warn('⚠️ Got default SF coordinates - might be simulator');
        Alert.alert(
          'Simulator Location',
          'You appear to be using a simulator with default San Francisco coordinates. On a real device, this would show your actual location.',
          [{ text: 'OK' }]
        );
      }

      // Format coordinates as fallback
      const formattedCoords = locationService.formatCoordinates(
        location.latitude,
        location.longitude
      );

      setCurrentLocation(formattedCoords);

      // Clear any current location suggestions
      setCurrentLocationSuggestions([]);
      setShowCurrentLocationSuggestions(false);

      // Try to get address for better UX
      try {
        const address = await locationService.reverseGeocode(
          location.latitude,
          location.longitude
        );
        console.log('🏠 Reverse geocoded address:', address);
        setCurrentLocation(address);
      } catch (reverseGeocodeError) {
        // Keep coordinates if reverse geocoding fails
        console.warn('Reverse geocoding failed:', reverseGeocodeError.message);
      }
    } catch (error) {
      console.error('❌ Location error:', error);

      // Use enhanced error handling service
      errorService.handleError(
        error,
        {
          context: 'getCurrentLocation',
          screen: 'InputScreen',
        },
        {
          onRetry: handleUseCurrentLocation,
          showRetry: true,
        }
      );
    } finally {
      setIsLoadingCurrentLocation(false);
    }
  };

  const handleCalculateRoute = async () => {
    if (!isFormValid) {
      Alert.alert(
        'Invalid Input',
        'Please fix the errors before calculating route.'
      );
      return;
    }

    // Use both local state and context for calculation status
    setIsCalculatingRoute(true);
    setCalculationStatus(true);

    try {
      console.log('🚗 Starting route calculation...');
      console.log('📍 From:', currentLocation);
      console.log('📍 To:', destination);
      console.log('🧠 Algorithm:', selectedAlgorithm);

      // Calculate route using the route service
      const currentUserId = userId || (await userUtils.getUserId());
      const result = await routeService.calculateRoute(
        currentLocation,
        destination,
        selectedAlgorithm,
        currentUserId
      );

      if (result.success) {
        console.log('✅ Route calculation successful:', result.data);

        const routeData = result.data;

        // Prepare route data for the context
        const routeContextData = {
          routeData: routeData,
          startLocation: {
            latitude: routeData.startLocation.latitude,
            longitude: routeData.startLocation.longitude,
            address: routeData.startLocation.address || currentLocation,
          },
          endLocation: {
            latitude: routeData.endLocation.latitude,
            longitude: routeData.endLocation.longitude,
            address: routeData.endLocation.address || destination,
          },
          routeCoordinates: routeData.pathCoordinates,
        };

        console.log('🗺️ Setting route data in context:', routeContextData);

        // Set route data in context
        setRoute(routeContextData);

        // Automatically navigate to Route screen
        if (navigation) {
          navigation.navigate('Route');
        }

        // Show success message after navigation
        setTimeout(() => {
          Alert.alert(
            'Route Calculated!',
            `Successfully calculated route using ${routeData.algorithm.toUpperCase()} algorithm.\n\n` +
              `Distance: ${routeData.distance.toFixed(2)} km\n` +
              `Estimated time: ${Math.round(routeData.duration)} minutes\n` +
              `Path points: ${routeData.pathCoordinates.length}`,
            [{ text: 'OK' }]
          );
        }, 500);

        // Save the route to backend (non-blocking)
        routeService.saveRoute(routeData, currentUserId).catch(saveError => {
          console.warn('⚠️ Failed to save route:', saveError.message);
          // Don't show error to user as this is not critical
        });
      } else {
        throw new Error(result.message || 'Route calculation failed');
      }
    } catch (error) {
      console.error('❌ Route calculation error:', error);

      // Set error in context
      setCalculationError(error.message || 'Route calculation failed');

      // Use enhanced error handling service
      errorService.handleError(
        error,
        {
          context: 'calculateRoute',
          screen: 'InputScreen',
          currentLocation,
          destination,
          algorithm: selectedAlgorithm,
        },
        {
          onRetry: handleCalculateRoute,
          showRetry: true,
        }
      );
    } finally {
      setIsCalculatingRoute(false);
      setCalculationStatus(false);
    }
  };

  // Handle algorithm selection and save preference
  const handleAlgorithmChange = async algorithm => {
    setSelectedAlgorithm(algorithm);

    // Save preference to backend (non-blocking)
    if (userId) {
      try {
        await preferencesService.updateUserPreferences(userId, {
          defaultAlgorithm: algorithm,
        });
        console.log('✅ Algorithm preference saved:', algorithm);
      } catch (error) {
        console.warn('⚠️ Failed to save algorithm preference:', error.message);
        // Don't show error to user as this is not critical
      }
    }
  };

  const AlgorithmSelector = () => {
    // Only use the algorithms from routingService
    const allOptions = routingService.getAvailableProfiles();

    return (
      <View style={styles.algorithmContainer}>
        <Text style={styles.sectionTitle}>Routing Method</Text>
        <Text style={styles.sectionSubtitle}>
          Choose between real-world road routing or pathfinding algorithms
        </Text>

        {allOptions.map(option => (
          <TouchableOpacity
            key={option.id}
            style={[
              styles.algorithmOption,
              selectedAlgorithm === option.id && styles.algorithmOptionSelected,
            ]}
            onPress={() => handleAlgorithmChange(option.id)}
            accessibilityRole="radio"
            accessibilityState={{ checked: selectedAlgorithm === option.id }}
          >
            <View style={styles.radioButton}>
              {selectedAlgorithm === option.id && (
                <View style={styles.radioButtonInner} />
              )}
            </View>
            <Text style={styles.algorithmIcon}>{option.icon}</Text>
            <View style={styles.algorithmInfo}>
              <Text
                style={[
                  styles.algorithmName,
                  selectedAlgorithm === option.id &&
                    styles.algorithmNameSelected,
                ]}
              >
                {option.name}
              </Text>
              <Text style={styles.algorithmDescription}>
                {option.description}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  return (
    <ErrorBoundary fallbackMessage="There was an error with the location input screen. Please try again.">
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title}>Route Planning</Text>
          <Text style={styles.subtitle}>
            Enter your locations and select pathfinding algorithm
          </Text>

          {/* Current Location Input */}
          <View style={styles.inputSectionFirst}>
            <Text style={styles.inputLabel}>Current Location</Text>
            <View style={styles.locationInputContainer}>
              <TextInput
                style={[
                  styles.textInput,
                  errors.currentLocation && styles.textInputError,
                ]}
                value={currentLocation}
                onChangeText={text => {
                  setCurrentLocation(text);
                  setShowCurrentLocationSuggestions(text.length >= 3);
                }}
                placeholder="Enter address or coordinates (lat, lng)"
                placeholderTextColor="#999"
                multiline={false}
                autoCapitalize="words"
                autoCorrect={true}
                editable={!isLoadingCurrentLocation}
                onFocus={() => {
                  if (currentLocation.length >= 3) {
                    setShowCurrentLocationSuggestions(true);
                  }
                }}
              />
              <TouchableOpacity
                style={[
                  styles.gpsButton,
                  isLoadingCurrentLocation && styles.gpsButtonDisabled,
                ]}
                onPress={() => {
                  // Check if we already have permission
                  if (locationPermissionStatus === 'granted') {
                    handleUseCurrentLocation();
                  } else {
                    // Request permission if not granted
                    handleRequestLocationPermission();
                  }
                }}
                disabled={isLoadingCurrentLocation}
                accessibilityLabel="Use current GPS location"
              >
                {isLoadingCurrentLocation ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.gpsButtonText}>GPS</Text>
                )}
              </TouchableOpacity>
            </View>
            {errors.currentLocation && (
              <Text style={styles.errorText}>{errors.currentLocation}</Text>
            )}

            {/* Current Location Suggestions */}
            {showCurrentLocationSuggestions &&
              currentLocationSuggestions.length > 0 && (
                <View style={styles.suggestionsContainer}>
                  {isLoadingSuggestions ? (
                    <ActivityIndicator
                      style={styles.suggestionsLoading}
                      size="small"
                      color="#007AFF"
                    />
                  ) : (
                    <ScrollView
                      style={styles.suggestionsList}
                      keyboardShouldPersistTaps="handled"
                      nestedScrollEnabled={true}
                    >
                      {currentLocationSuggestions.map((item, index) => (
                        <TouchableOpacity
                          key={`current-${index}-${item.address}`}
                          style={styles.suggestionItem}
                          onPress={() =>
                            handleSelectLocationSuggestion(item, true)
                          }
                        >
                          <Text style={styles.suggestionText}>
                            {item.address}
                          </Text>
                          <Text style={styles.suggestionCoords}>
                            {locationService.formatCoordinates(
                              item.latitude,
                              item.longitude,
                              4
                            )}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  )}
                </View>
              )}
          </View>

          {/* Destination Input */}
          <View style={styles.inputSection}>
            <Text style={styles.inputLabel}>Destination</Text>
            <TextInput
              style={[
                styles.textInput,
                errors.destination && styles.textInputError,
              ]}
              value={destination}
              onChangeText={text => {
                setDestination(text);
                setShowDestinationSuggestions(text.length >= 3);
              }}
              placeholder="Enter destination address or coordinates"
              placeholderTextColor="#999"
              multiline={false}
              autoCapitalize="words"
              autoCorrect={true}
              onFocus={() => {
                if (destination.length >= 3) {
                  setShowDestinationSuggestions(true);
                }
              }}
            />
            {errors.destination && (
              <Text style={styles.errorText}>{errors.destination}</Text>
            )}

            {/* Destination Suggestions */}
            {showDestinationSuggestions &&
              destinationSuggestions.length > 0 && (
                <View style={styles.suggestionsContainer}>
                  {isLoadingSuggestions ? (
                    <ActivityIndicator
                      style={styles.suggestionsLoading}
                      size="small"
                      color="#007AFF"
                    />
                  ) : (
                    <ScrollView
                      style={styles.suggestionsList}
                      keyboardShouldPersistTaps="handled"
                      nestedScrollEnabled={true}
                    >
                      {destinationSuggestions.map((item, index) => (
                        <TouchableOpacity
                          key={`dest-${index}-${item.address}`}
                          style={styles.suggestionItem}
                          onPress={() =>
                            handleSelectLocationSuggestion(item, false)
                          }
                        >
                          <Text style={styles.suggestionText}>
                            {item.address}
                          </Text>
                          <Text style={styles.suggestionCoords}>
                            {locationService.formatCoordinates(
                              item.latitude,
                              item.longitude,
                              4
                            )}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  )}
                </View>
              )}
          </View>

          {/* Algorithm Selection */}
          <AlgorithmSelector />

          {/* Calculate Route Button */}
          <TouchableOpacity
            style={[
              styles.calculateButton,
              (!isFormValid || isCalculatingRoute) &&
                styles.calculateButtonDisabled,
            ]}
            onPress={handleCalculateRoute}
            disabled={!isFormValid || isCalculatingRoute}
          >
            {isCalculatingRoute ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.calculateButtonText}>Calculate Route</Text>
            )}
          </TouchableOpacity>

          {/* Form Status */}
          {!isFormValid && Object.keys(errors).length > 0 && (
            <View style={styles.statusContainer}>
              <Text style={styles.statusText}>
                Please fix the errors above to continue
              </Text>
            </View>
          )}
        </ScrollView>

        {/* Route Calculation Loading Overlay */}
        {isCalculatingRoute && (
          <View style={styles.loadingOverlay}>
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#007AFF" />
              <Text style={styles.loadingTitle}>Calculating Route</Text>
              <Text style={styles.loadingSubtitle}>
                Using {selectedAlgorithm.toUpperCase()} algorithm to find the
                best path...
              </Text>
              <View style={styles.loadingDetails}>
                <Text style={styles.loadingDetailText}>
                  From: {currentLocation}
                </Text>
                <Text style={styles.loadingDetailText}>To: {destination}</Text>
              </View>
            </View>
          </View>
        )}
      </KeyboardAvoidingView>
    </ErrorBoundary>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#1a1a1a',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 22,
  },
  inputSection: {
    marginBottom: 24,
    position: 'relative',
  },
  inputSectionFirst: {
    marginBottom: 24,
    position: 'relative',
    zIndex: 2,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  locationInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  textInput: {
    flex: 1,
    height: 50,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 16,
    fontSize: 16,
    backgroundColor: '#fff',
    color: '#333',
  },
  textInputError: {
    borderColor: '#e74c3c',
    borderWidth: 2,
  },
  gpsButton: {
    marginLeft: 12,
    backgroundColor: '#007AFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    minWidth: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsButtonDisabled: {
    backgroundColor: '#ccc',
  },
  gpsButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  errorText: {
    color: '#e74c3c',
    fontSize: 14,
    marginTop: 6,
    marginLeft: 4,
  },
  // Suggestion styles
  suggestionsContainer: {
    position: 'absolute',
    top: 80, // Position below the input field
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 1000,
    maxHeight: 200,
  },
  suggestionsList: {
    maxHeight: 200,
  },
  suggestionItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  suggestionText: {
    fontSize: 16,
    color: '#333',
    marginBottom: 2,
  },
  suggestionCoords: {
    fontSize: 12,
    color: '#666',
  },
  suggestionsLoading: {
    padding: 15,
  },
  algorithmContainer: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  algorithmOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    marginBottom: 12,
  },
  algorithmOptionSelected: {
    borderColor: '#007AFF',
    borderWidth: 2,
    backgroundColor: '#f0f8ff',
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
    fontStyle: 'italic',
  },
  radioButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#ddd',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  radioButtonInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#007AFF',
  },
  algorithmIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  algorithmInfo: {
    flex: 1,
  },
  algorithmName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  algorithmNameSelected: {
    color: '#007AFF',
  },
  algorithmDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 18,
  },
  calculateButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  calculateButtonDisabled: {
    backgroundColor: '#ccc',
  },
  calculateButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  statusContainer: {
    backgroundColor: '#fff3cd',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ffeaa7',
  },
  statusText: {
    color: '#856404',
    fontSize: 14,
    textAlign: 'center',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  loadingContainer: {
    backgroundColor: '#fff',
    padding: 30,
    borderRadius: 12,
    alignItems: 'center',
    maxWidth: '80%',
  },
  loadingTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  loadingSubtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 16,
  },
  loadingDetails: {
    alignItems: 'center',
  },
  loadingDetailText: {
    fontSize: 12,
    color: '#999',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
    fontStyle: 'italic',
  },
  radioButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#ddd',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  radioButtonInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#007AFF',
  },
  algorithmInfo: {
    flex: 1,
  },
  algorithmName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  algorithmNameSelected: {
    color: '#007AFF',
  },
  algorithmDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 18,
  },
  calculateButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  calculateButtonDisabled: {
    backgroundColor: '#ccc',
  },
  calculateButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  statusContainer: {
    marginTop: 16,
    padding: 12,
    backgroundColor: '#fff3cd',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ffeaa7',
  },
  statusText: {
    color: '#856404',
    fontSize: 14,
    textAlign: 'center',
  },
  permissionDeniedContainer: {
    marginTop: 8,
    padding: 10,
    backgroundColor: '#f8d7da',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#f5c6cb',
  },
  permissionDeniedText: {
    color: '#721c24',
    fontSize: 14,
  },
  // Loading overlay styles
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
  },
  loadingContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    maxWidth: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  loadingTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  loadingSubtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 22,
  },
  loadingDetails: {
    alignSelf: 'stretch',
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 12,
  },
  loadingDetailText: {
    fontSize: 14,
    color: '#555',
    marginBottom: 4,
  },
});

export default InputScreen;
