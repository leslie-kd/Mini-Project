import navigationService from '../navigationService';
import * as Speech from 'expo-speech';
import * as FileSystem from 'expo-file-system';
import locationService from '../locationService';

// Mock dependencies
jest.mock('expo-speech', () => ({
  speak: jest.fn().mockResolvedValue(true),
  stop: jest.fn().mockResolvedValue(true),
}));

jest.mock('expo-file-system', () => ({
  documentDirectory: 'file://test-directory/',
  getInfoAsync: jest.fn(),
  makeDirectoryAsync: jest.fn().mockResolvedValue(true),
  downloadAsync: jest
    .fn()
    .mockResolvedValue({ uri: 'file://test-directory/test-file.png' }),
  readDirectoryAsync: jest.fn().mockResolvedValue(['test-file.png']),
  deleteAsync: jest.fn().mockResolvedValue(true),
}));

jest.mock('../locationService', () => ({
  calculateDistance: jest.fn().mockReturnValue(0.5),
  getCurrentLocation: jest.fn().mockResolvedValue({
    latitude: 37.7749,
    longitude: -122.4194,
    accuracy: 10,
  }),
}));

describe('NavigationService', () => {
  const mockRoute = {
    pathCoordinates: [
      { latitude: 37.7749, longitude: -122.4194 },
      { latitude: 37.775, longitude: -122.4195 },
      { latitude: 37.7751, longitude: -122.4196 },
    ],
    instructions: [
      {
        instruction: 'Turn right onto Market Street',
        distance: 100,
        type: 'turn-right',
        wayPoints: [0],
      },
      {
        instruction: 'Continue straight for 200 meters',
        distance: 200,
        type: 'straight',
        wayPoints: [1],
      },
      {
        instruction: 'You have reached your destination',
        distance: 0,
        type: 'arrive',
        wayPoints: [2],
      },
    ],
    distance: 0.5,
    duration: 10,
    profile: 'driving-car',
  };

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();

    // Reset navigation service state
    navigationService.isNavigating = false;
    navigationService.isSpeaking = false;
    navigationService.currentRoute = null;
    navigationService.waypoints = [];
    navigationService.offlineMapCache = {};
  });

  describe('startNavigation', () => {
    it('should start navigation with voice guidance', async () => {
      const result = await navigationService.startNavigation(mockRoute, true);

      expect(result).toBe(true);
      expect(navigationService.isNavigating).toBe(true);
      expect(navigationService.currentRoute).toBe(mockRoute);
      expect(navigationService.isVoiceGuidanceEnabled).toBe(true);
      expect(Speech.speak).toHaveBeenCalled();
    });

    it('should start navigation without voice guidance', async () => {
      const result = await navigationService.startNavigation(mockRoute, false);

      expect(result).toBe(true);
      expect(navigationService.isNavigating).toBe(true);
      expect(navigationService.currentRoute).toBe(mockRoute);
      expect(navigationService.isVoiceGuidanceEnabled).toBe(false);
      expect(Speech.speak).not.toHaveBeenCalled();
    });

    it('should handle invalid route data', async () => {
      const result = await navigationService.startNavigation(null);

      expect(result).toBe(false);
      expect(navigationService.isNavigating).toBe(false);
    });
  });

  describe('stopNavigation', () => {
    it('should stop active navigation', async () => {
      // Start navigation first
      await navigationService.startNavigation(mockRoute, true);

      // Then stop it
      navigationService.stopNavigation();

      expect(navigationService.isNavigating).toBe(false);
      expect(navigationService.currentRoute).toBe(null);
      expect(Speech.stop).toHaveBeenCalled();
    });
  });

  describe('toggleVoiceGuidance', () => {
    it('should enable voice guidance', () => {
      const result = navigationService.toggleVoiceGuidance(true);

      expect(result).toBe(true);
      expect(navigationService.isVoiceGuidanceEnabled).toBe(true);
    });

    it('should disable voice guidance and stop speech', () => {
      navigationService.isSpeaking = true;

      const result = navigationService.toggleVoiceGuidance(false);

      expect(result).toBe(false);
      expect(navigationService.isVoiceGuidanceEnabled).toBe(false);
      expect(Speech.stop).toHaveBeenCalled();
    });
  });

  describe('announceInstruction', () => {
    it('should announce instruction via speech', async () => {
      navigationService.isVoiceGuidanceEnabled = true;
      navigationService.lastSpokenTime = 0;

      const instruction = { instruction: 'Turn right', distance: 100 };
      await navigationService.announceInstruction(instruction);

      expect(Speech.speak).toHaveBeenCalled();
      expect(navigationService.currentInstruction).toBe(instruction);
    });

    it('should not announce if voice guidance is disabled', async () => {
      navigationService.isVoiceGuidanceEnabled = false;

      const instruction = { instruction: 'Turn right', distance: 100 };
      await navigationService.announceInstruction(instruction);

      expect(Speech.speak).not.toHaveBeenCalled();
    });
  });

  describe('waypoint management', () => {
    it('should add waypoint', async () => {
      const waypoint = {
        latitude: 37.7752,
        longitude: -122.4197,
        name: 'Test Waypoint',
      };

      const result = await navigationService.addWaypoint(waypoint);

      expect(result).toBe(true);
      expect(navigationService.waypoints.length).toBe(1);
      expect(navigationService.waypoints[0].name).toBe('Test Waypoint');
    });

    it('should remove waypoint', async () => {
      // Add waypoint first
      const waypoint = {
        latitude: 37.7752,
        longitude: -122.4197,
        name: 'Test Waypoint',
        id: 'test_waypoint_id',
      };

      await navigationService.addWaypoint(waypoint);

      // Then remove it
      const result = await navigationService.removeWaypoint('test_waypoint_id');

      expect(result).toBe(true);
      expect(navigationService.waypoints.length).toBe(0);
    });
  });

  describe('offline map caching', () => {
    it('should initialize offline map cache directory', async () => {
      FileSystem.getInfoAsync.mockResolvedValueOnce({ exists: false });

      const result = await navigationService.initOfflineMapCache();

      expect(result).toBe(true);
      expect(FileSystem.makeDirectoryAsync).toHaveBeenCalled();
    });

    it('should check if offline maps are available', async () => {
      FileSystem.getInfoAsync.mockResolvedValueOnce({ exists: true });

      const result = await navigationService.hasOfflineMaps();

      expect(result).toBe(true);
      expect(FileSystem.readDirectoryAsync).toHaveBeenCalled();
    });

    it('should clear offline map cache', async () => {
      FileSystem.getInfoAsync.mockResolvedValueOnce({ exists: true });

      const result = await navigationService.clearOfflineMapCache();

      expect(result).toBe(true);
      expect(FileSystem.deleteAsync).toHaveBeenCalled();
      expect(FileSystem.makeDirectoryAsync).toHaveBeenCalled();
      expect(navigationService.offlineMapCache).toEqual({});
    });
  });

  describe('navigation updates', () => {
    it('should update navigation based on current location', async () => {
      // Start navigation first
      await navigationService.startNavigation(mockRoute, false);

      const currentLocation = { latitude: 37.775, longitude: -122.4195 };
      const result = navigationService.updateNavigation(currentLocation);

      expect(result).not.toBeNull();
      expect(result.closestPointIndex).toBeDefined();
      expect(result.distanceToRoute).toBeDefined();
    });

    it('should return null if not navigating', () => {
      const currentLocation = { latitude: 37.775, longitude: -122.4195 };
      const result = navigationService.updateNavigation(currentLocation);

      expect(result).toBeNull();
    });
  });
});
