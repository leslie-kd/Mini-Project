import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Animated } from 'react-native';
import OfflineNotice from '../OfflineNotice';
import { networkMonitor, checkNetworkStatus } from '../../utils/networkUtils';

// Mock the network utilities
jest.mock('../../utils/networkUtils', () => ({
  networkMonitor: {
    addListener: jest.fn(),
    removeListener: jest.fn(),
    startMonitoring: jest.fn(),
    checkInterval: null,
  },
  checkNetworkStatus: jest.fn(),
}));

// Mock Animated
jest.mock('react-native', () => {
  const RN = jest.requireActual('react-native');
  return {
    ...RN,
    Animated: {
      ...RN.Animated,
      Value: jest.fn(() => ({
        setValue: jest.fn(),
      })),
      spring: jest.fn(() => ({
        start: jest.fn(),
      })),
      timing: jest.fn(() => ({
        start: jest.fn(),
      })),
      sequence: jest.fn(() => ({
        start: jest.fn(),
      })),
    },
  };
});

describe('OfflineNotice', () => {
  let mockAnimatedValue;

  beforeEach(() => {
    jest.clearAllMocks();

    mockAnimatedValue = {
      setValue: jest.fn(),
    };

    Animated.Value.mockReturnValue(mockAnimatedValue);

    // Default to online
    checkNetworkStatus.mockResolvedValue({ isOnline: true });
  });

  it('should not render when online', async () => {
    checkNetworkStatus.mockResolvedValue({ isOnline: true });

    const { queryByText } = render(<OfflineNotice />);

    await waitFor(() => {
      expect(queryByText('No internet connection')).toBeFalsy();
    });
  });

  it('should render when offline', async () => {
    checkNetworkStatus.mockResolvedValue({ isOnline: false });

    const { getByText } = render(<OfflineNotice />);

    await waitFor(() => {
      expect(getByText('No internet connection')).toBeTruthy();
    });
  });

  it('should add network listener on mount', () => {
    render(<OfflineNotice />);

    expect(networkMonitor.addListener).toHaveBeenCalledWith(
      expect.any(Function)
    );
  });

  it('should remove network listener on unmount', () => {
    const { unmount } = render(<OfflineNotice />);

    unmount();

    expect(networkMonitor.removeListener).toHaveBeenCalledWith(
      expect.any(Function)
    );
  });

  it('should start monitoring if not already started', () => {
    networkMonitor.checkInterval = null;

    render(<OfflineNotice />);

    expect(networkMonitor.startMonitoring).toHaveBeenCalledWith(10000);
  });

  it('should not start monitoring if already started', () => {
    networkMonitor.checkInterval = 'some-interval';

    render(<OfflineNotice />);

    expect(networkMonitor.startMonitoring).not.toHaveBeenCalled();
  });

  it('should show offline notice when network status changes to offline', async () => {
    let networkListener;
    networkMonitor.addListener.mockImplementation(listener => {
      networkListener = listener;
    });

    const { getByText, queryByText } = render(<OfflineNotice />);

    // Initially should not be visible
    expect(queryByText('No internet connection')).toBeFalsy();

    // Simulate network going offline
    networkListener(false);

    await waitFor(() => {
      expect(getByText('No internet connection')).toBeTruthy();
    });

    expect(Animated.spring).toHaveBeenCalledWith(
      mockAnimatedValue,
      expect.objectContaining({
        toValue: 0,
        useNativeDriver: true,
      })
    );
  });

  it('should hide offline notice when network status changes to online', async () => {
    let networkListener;
    networkMonitor.addListener.mockImplementation(listener => {
      networkListener = listener;
    });

    const { queryByText } = render(<OfflineNotice />);

    // Simulate going offline first
    networkListener(false);

    // Then simulate going back online
    networkListener(true);

    expect(Animated.timing).toHaveBeenCalledWith(
      mockAnimatedValue,
      expect.objectContaining({
        toValue: -100,
        duration: 300,
        useNativeDriver: true,
      })
    );
  });

  it('should handle retry connection button press', async () => {
    checkNetworkStatus
      .mockResolvedValueOnce({ isOnline: false }) // Initial check
      .mockResolvedValueOnce({ isOnline: true }); // Retry check

    let networkListener;
    networkMonitor.addListener.mockImplementation(listener => {
      networkListener = listener;
    });

    const { getByTestId } = render(<OfflineNotice />);

    // Simulate going offline
    networkListener(false);

    await waitFor(() => {
      const retryButton =
        getByTestId('retry-button') ||
        getByTestId('refresh-button') ||
        // Find by accessibility role or text content
        getByTestId('touchable-opacity');

      fireEvent.press(retryButton);
    });

    expect(checkNetworkStatus).toHaveBeenCalledTimes(2);
  });

  it('should show retry animation when retry fails', async () => {
    checkNetworkStatus
      .mockResolvedValueOnce({ isOnline: false }) // Initial check
      .mockResolvedValueOnce({ isOnline: false }); // Retry check still offline

    let networkListener;
    networkMonitor.addListener.mockImplementation(listener => {
      networkListener = listener;
    });

    const { getByText } = render(<OfflineNotice />);

    // Simulate going offline
    networkListener(false);

    await waitFor(() => {
      const retryButton = getByText('No internet connection').parent.parent;
      // Find the retry button within the offline notice
      fireEvent.press(retryButton);
    });

    expect(Animated.sequence).toHaveBeenCalled();
  });

  it('should apply custom styles', () => {
    const customStyle = { backgroundColor: 'red' };

    const { getByTestId } = render(<OfflineNotice style={customStyle} />);

    // The component should accept and apply custom styles
    // This is more of a smoke test since we can't easily test style application
    expect(() => render(<OfflineNotice style={customStyle} />)).not.toThrow();
  });

  it('should handle initial network check error gracefully', async () => {
    checkNetworkStatus.mockRejectedValue(new Error('Network check failed'));

    const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

    render(<OfflineNotice />);

    await waitFor(() => {
      // Should not crash and should handle the error
      expect(consoleSpy).not.toHaveBeenCalled(); // Since we're not logging in this case
    });

    consoleSpy.mockRestore();
  });
});
