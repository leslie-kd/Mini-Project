/**
 * Tests for TripContext - Trip management and location tracking
 */

import React from 'react';
import { render, act, waitFor } from '@testing-library/react-native';
import { Text, TouchableOpacity } from 'react-native';
import { TripProvider, useTrip, TRIP_STATES } from '../TripContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(),
  getItem: jest.fn(),
  removeItem: jest.fn(),
}));

// Mock location service
jest.mock('../../services/locationService', () => ({
  checkPermissions: jest.fn().mockResolvedValue({ granted: true }),
  requestPermissions: jest.fn().mockResolvedValue({ granted: true }),
  watchPosition: jest.fn().mockResolvedValue({ remove: jest.fn() }),
  clearWatch: jest.fn().mockResolvedValue(),
}));

// Test component to access context
const TestComponent = ({ onContextValue }) => {
  const tripContext = useTrip();

  React.useEffect(() => {
    if (onContextValue) {
      onContextValue(tripContext);
    }
  }, [tripContext, onContextValue]);

  return (
    <>
      <Text testID="trip-state">{tripContext.tripState}</Text>
      <Text testID="distance-traveled">{tripContext.distanceTraveled}</Text>
      <Text testID="progress-percentage">{tripContext.progressPercentage}</Text>
      <TouchableOpacity
        testID="start-trip"
        onPress={() => tripContext.startTrip()}
      >
        <Text>Start Trip</Text>
      </TouchableOpacity>
      <TouchableOpacity testID="end-trip" onPress={() => tripContext.endTrip()}>
        <Text>End Trip</Text>
      </TouchableOpacity>
      <TouchableOpacity
        testID="pause-trip"
        onPress={() => tripContext.pauseTrip()}
      >
        <Text>Pause Trip</Text>
      </TouchableOpacity>
      <TouchableOpacity
        testID="resume-trip"
        onPress={() => tripContext.resumeTrip()}
      >
        <Text>Resume Trip</Text>
      </TouchableOpacity>
      <TouchableOpacity
        testID="cancel-trip"
        onPress={() => tripContext.cancelTrip()}
      >
        <Text>Cancel Trip</Text>
      </TouchableOpacity>
    </>
  );
};

describe('TripContext', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    AsyncStorage.getItem.mockResolvedValue(null);
  });

  describe('TripProvider', () => {
    it('should provide initial context values', async () => {
      let contextValue;

      render(
        <TripProvider>
          <TestComponent
            onContextValue={value => {
              contextValue = value;
            }}
          />
        </TripProvider>
      );

      await waitFor(() => {
        expect(contextValue).toBeDefined();
        expect(contextValue.tripState).toBe(TRIP_STATES.NOT_STARTED);
        expect(contextValue.distanceTraveled).toBe(0);
        expect(contextValue.distanceRemaining).toBe(0);
        expect(contextValue.progressPercentage).toBe(0);
        expect(contextValue.isActive).toBe(false);
        expect(contextValue.isPaused).toBe(false);
        expect(contextValue.hasActiveTrip).toBe(false);
      });
    });

    it('should provide context methods', async () => {
      let contextValue;

      render(
        <TripProvider>
          <TestComponent
            onContextValue={value => {
              contextValue = value;
            }}
          />
        </TripProvider>
      );

      await waitFor(() => {
        expect(contextValue).toBeDefined();
        expect(typeof contextValue.startTrip).toBe('function');
        expect(typeof contextValue.endTrip).toBe('function');
        expect(typeof contextValue.pauseTrip).toBe('function');
        expect(typeof contextValue.resumeTrip).toBe('function');
        expect(typeof contextValue.cancelTrip).toBe('function');
        expect(typeof contextValue.setPlannedRoute).toBe('function');
        expect(typeof contextValue.clearError).toBe('function');
      });
    });
  });

  describe('useTrip hook', () => {
    it('should throw error when used outside provider', () => {
      // Suppress console.error for this test
      const originalError = console.error;
      console.error = jest.fn();

      expect(() => {
        render(<TestComponent />);
      }).toThrow('useTrip must be used within a TripProvider');

      console.error = originalError;
    });
  });

  describe('Trip state management', () => {
    it('should start trip correctly', async () => {
      const { getByTestId, getByText } = render(
        <TripProvider>
          <TestComponent />
        </TripProvider>
      );

      await act(async () => {
        getByTestId('start-trip').props.onPress();
      });

      await waitFor(() => {
        expect(getByTestId('trip-state').children[0]).toBe(
          TRIP_STATES.IN_PROGRESS
        );
      });
    });

    it('should end trip correctly', async () => {
      const { getByTestId } = render(
        <TripProvider>
          <TestComponent />
        </TripProvider>
      );

      // Start trip first
      await act(async () => {
        getByTestId('start-trip').props.onPress();
      });

      // Then end trip
      await act(async () => {
        getByTestId('end-trip').props.onPress();
      });

      await waitFor(() => {
        expect(getByTestId('trip-state').children[0]).toBe(
          TRIP_STATES.COMPLETED
        );
      });
    });

    it('should pause and resume trip correctly', async () => {
      const { getByTestId } = render(
        <TripProvider>
          <TestComponent />
        </TripProvider>
      );

      // Start trip
      await act(async () => {
        getByTestId('start-trip').props.onPress();
      });

      // Pause trip
      await act(async () => {
        getByTestId('pause-trip').props.onPress();
      });

      await waitFor(() => {
        expect(getByTestId('trip-state').children[0]).toBe(TRIP_STATES.PAUSED);
      });

      // Resume trip
      await act(async () => {
        getByTestId('resume-trip').props.onPress();
      });

      await waitFor(() => {
        expect(getByTestId('trip-state').children[0]).toBe(
          TRIP_STATES.IN_PROGRESS
        );
      });
    });

    it('should cancel trip correctly', async () => {
      const { getByTestId } = render(
        <TripProvider>
          <TestComponent />
        </TripProvider>
      );

      // Start trip
      await act(async () => {
        getByTestId('start-trip').props.onPress();
      });

      // Cancel trip
      await act(async () => {
        getByTestId('cancel-trip').props.onPress();
      });

      await waitFor(() => {
        expect(getByTestId('trip-state').children[0]).toBe(
          TRIP_STATES.NOT_STARTED
        );
      });
    });
  });

  describe('Trip persistence', () => {
    it('should persist trip state to AsyncStorage', async () => {
      const { getByTestId } = render(
        <TripProvider>
          <TestComponent />
        </TripProvider>
      );

      await act(async () => {
        getByTestId('start-trip').props.onPress();
      });

      await waitFor(() => {
        expect(AsyncStorage.setItem).toHaveBeenCalledWith(
          'tripState',
          expect.stringContaining(TRIP_STATES.IN_PROGRESS)
        );
      });
    });

    it('should restore trip state from AsyncStorage', async () => {
      const savedState = JSON.stringify({
        tripState: TRIP_STATES.IN_PROGRESS,
        tripId: 'test-trip-123',
        startTime: Date.now(),
        distanceTraveled: 5.5,
        progressPercentage: 25,
      });

      AsyncStorage.getItem.mockResolvedValueOnce(savedState);

      const { getByTestId } = render(
        <TripProvider>
          <TestComponent />
        </TripProvider>
      );

      await waitFor(() => {
        expect(getByTestId('trip-state').children[0]).toBe(
          TRIP_STATES.IN_PROGRESS
        );
        expect(getByTestId('distance-traveled').children[0]).toBe(5.5);
        expect(getByTestId('progress-percentage').children[0]).toBe(25);
      });
    });

    it('should clear persisted state when trip ends', async () => {
      const { getByTestId } = render(
        <TripProvider>
          <TestComponent />
        </TripProvider>
      );

      // Start and end trip
      await act(async () => {
        getByTestId('start-trip').props.onPress();
      });

      await act(async () => {
        getByTestId('end-trip').props.onPress();
      });

      await waitFor(() => {
        expect(AsyncStorage.removeItem).toHaveBeenCalledWith('tripState');
      });
    });
  });

  describe('Computed values', () => {
    it('should calculate isActive correctly', async () => {
      let contextValue;

      const { getByTestId } = render(
        <TripProvider>
          <TestComponent
            onContextValue={value => {
              contextValue = value;
            }}
          />
        </TripProvider>
      );

      // Initially not active
      await waitFor(() => {
        expect(contextValue.isActive).toBe(false);
      });

      // Start trip - should be active
      await act(async () => {
        getByTestId('start-trip').props.onPress();
      });

      await waitFor(() => {
        expect(contextValue.isActive).toBe(true);
      });

      // Pause trip - should not be active
      await act(async () => {
        getByTestId('pause-trip').props.onPress();
      });

      await waitFor(() => {
        expect(contextValue.isActive).toBe(false);
        expect(contextValue.isPaused).toBe(true);
      });
    });

    it('should calculate hasActiveTrip correctly', async () => {
      let contextValue;

      const { getByTestId } = render(
        <TripProvider>
          <TestComponent
            onContextValue={value => {
              contextValue = value;
            }}
          />
        </TripProvider>
      );

      // Initially no active trip
      await waitFor(() => {
        expect(contextValue.hasActiveTrip).toBe(false);
      });

      // Start trip - should have active trip
      await act(async () => {
        getByTestId('start-trip').props.onPress();
      });

      await waitFor(() => {
        expect(contextValue.hasActiveTrip).toBe(true);
      });

      // Pause trip - should still have active trip
      await act(async () => {
        getByTestId('pause-trip').props.onPress();
      });

      await waitFor(() => {
        expect(contextValue.hasActiveTrip).toBe(true);
      });

      // End trip - should not have active trip
      await act(async () => {
        getByTestId('resume-trip').props.onPress();
      });

      await act(async () => {
        getByTestId('end-trip').props.onPress();
      });

      await waitFor(() => {
        expect(contextValue.hasActiveTrip).toBe(false);
      });
    });
  });
});
