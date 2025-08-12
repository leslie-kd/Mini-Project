import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { Text } from 'react-native';
import ErrorBoundary from '../ErrorBoundary';

// Mock console.error to avoid noise in tests
const originalError = console.error;
beforeAll(() => {
  console.error = jest.fn();
});

afterAll(() => {
  console.error = originalError;
});

// Component that throws an error
const ThrowError = ({ shouldThrow = false }) => {
  if (shouldThrow) {
    throw new Error('Test error');
  }
  return <Text>No error</Text>;
};

describe('ErrorBoundary', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render children when there is no error', () => {
    const { getByText } = render(
      <ErrorBoundary>
        <ThrowError shouldThrow={false} />
      </ErrorBoundary>
    );

    expect(getByText('No error')).toBeTruthy();
  });

  it('should render error UI when child component throws', () => {
    const { getByText } = render(
      <ErrorBoundary>
        <ThrowError shouldThrow={true} />
      </ErrorBoundary>
    );

    expect(getByText('Something went wrong')).toBeTruthy();
    expect(
      getByText('An unexpected error occurred. Please try again.')
    ).toBeTruthy();
    expect(getByText('Try Again')).toBeTruthy();
  });

  it('should render custom fallback message', () => {
    const customMessage = 'Custom error message';
    const { getByText } = render(
      <ErrorBoundary fallbackMessage={customMessage}>
        <ThrowError shouldThrow={true} />
      </ErrorBoundary>
    );

    expect(getByText(customMessage)).toBeTruthy();
  });

  it('should reset error state when retry button is pressed', () => {
    const { getByText, rerender } = render(
      <ErrorBoundary>
        <ThrowError shouldThrow={true} />
      </ErrorBoundary>
    );

    // Error UI should be visible
    expect(getByText('Something went wrong')).toBeTruthy();

    // Press retry button
    fireEvent.press(getByText('Try Again'));

    // Re-render with no error
    rerender(
      <ErrorBoundary>
        <ThrowError shouldThrow={false} />
      </ErrorBoundary>
    );

    // Should show normal content again
    expect(getByText('No error')).toBeTruthy();
  });

  it('should log error information', () => {
    render(
      <ErrorBoundary>
        <ThrowError shouldThrow={true} />
      </ErrorBoundary>
    );

    expect(console.error).toHaveBeenCalledWith(
      '🚨 Error Boundary caught an error:',
      expect.any(Error)
    );
    expect(console.error).toHaveBeenCalledWith(
      '🚨 Error Info:',
      expect.any(Object)
    );
  });

  it('should show debug information in development mode', () => {
    const originalDev = __DEV__;
    // Mock __DEV__ to be true
    global.__DEV__ = true;

    const { getByText } = render(
      <ErrorBoundary>
        <ThrowError shouldThrow={true} />
      </ErrorBoundary>
    );

    expect(getByText('Debug Information:')).toBeTruthy();
    expect(getByText('Test error')).toBeTruthy();

    // Restore original __DEV__
    global.__DEV__ = originalDev;
  });

  it('should not show debug information in production mode', () => {
    const originalDev = __DEV__;
    // Mock __DEV__ to be false
    global.__DEV__ = false;

    const { queryByText } = render(
      <ErrorBoundary>
        <ThrowError shouldThrow={true} />
      </ErrorBoundary>
    );

    expect(queryByText('Debug Information:')).toBeFalsy();

    // Restore original __DEV__
    global.__DEV__ = originalDev;
  });

  it('should handle getDerivedStateFromError correctly', () => {
    const error = new Error('Test error');
    const result = ErrorBoundary.getDerivedStateFromError(error);

    expect(result).toEqual({ hasError: true });
  });

  it('should handle componentDidCatch correctly', () => {
    const errorBoundary = new ErrorBoundary({});
    const error = new Error('Test error');
    const errorInfo = { componentStack: 'Component stack trace' };

    errorBoundary.componentDidCatch(error, errorInfo);

    expect(errorBoundary.state.error).toBe(error);
    expect(errorBoundary.state.errorInfo).toBe(errorInfo);
    expect(console.error).toHaveBeenCalledWith(
      '🚨 Error Boundary caught an error:',
      error
    );
    expect(console.error).toHaveBeenCalledWith('🚨 Error Info:', errorInfo);
  });

  it('should reset state when handleRetry is called', () => {
    const errorBoundary = new ErrorBoundary({});
    errorBoundary.state = {
      hasError: true,
      error: new Error('Test'),
      errorInfo: { componentStack: 'Stack' },
    };

    errorBoundary.handleRetry();

    expect(errorBoundary.state).toEqual({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  });
});
