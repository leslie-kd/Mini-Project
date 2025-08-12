import AsyncStorage from '@react-native-async-storage/async-storage';

const PERSISTENCE_KEY = 'NAVIGATION_STATE_V1';

export const getInitialState = async () => {
  try {
    const savedStateString = await AsyncStorage.getItem(PERSISTENCE_KEY);
    const state = savedStateString ? JSON.parse(savedStateString) : undefined;
    return state;
  } catch (error) {
    console.warn('Failed to restore navigation state:', error);
    return undefined;
  }
};

export const saveNavigationState = async state => {
  try {
    const stateString = JSON.stringify(state);
    await AsyncStorage.setItem(PERSISTENCE_KEY, stateString);
  } catch (error) {
    console.warn('Failed to save navigation state:', error);
  }
};
