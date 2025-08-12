import locationService from '../locationService';
import * as Location from 'expo-location';

// Mock expo-location
jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn(),
  getForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  geocodeAsync: jest.fn(),
  reverseGeocodeAsync: jest.fn(),
  Accuracy: {
    High: 'high',
  },
}));

describe('LocationService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('requestPermissions', () => {
    it('should request permissions and return granted status', async () => {
      Location.requestForegroundPermissionsAsync.mockResolvedValue({
        status: 'granted',
      });

      const result = await locationService.requestPermissions();

      expect(result).toEqual({
        granted: true,
        status: 'granted',
      });
      expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalled();
    });

    it('should handle permission denial', async () => {
      Location.requestForegroundPermissionsAsync.mockResolvedValue({
        status: 'denied',
      });

      const result = await locationService.requestPermissions();

      expect(result).toEqual({
        granted: false,
        status: 'denied',
      });
    });

    it('should handle permission request errors', async () => {
      Location.requestForegroundPermissionsAsync.mockRejectedValue(
        new Error('Permission error')
      );

      await expect(locationService.requestPermissions()).rejects.toThrow(
        'Permission request failed: Permission error'
      );
    });
  });

  describe('checkPermissions', () => {
    it('should check current permission status', async () => {
      Location.getForegroundPermissionsAsync.mockResolvedValue({
        status: 'granted',
      });

      const result = await locationService.checkPermissions();

      expect(result).toEqual({
        granted: true,
        status: 'granted',
      });
      expect(Location.getForegroundPermissionsAsync).toHaveBeenCalled();
    });

    it('should handle permission check errors', async () => {
      Location.getForegroundPermissionsAsync.mockRejectedValue(
        new Error('Check error')
      );

      await expect(locationService.checkPermissions()).rejects.toThrow(
        'Permission check failed: Check error'
      );
    });
  });

  describe('getCurrentLocation', () => {
    it('should get current location when permissions are granted', async () => {
      Location.getForegroundPermissionsAsync.mockResolvedValue({
        status: 'granted',
      });
      Location.getCurrentPositionAsync.mockResolvedValue({
        coords: {
          latitude: 40.7128,
          longitude: -74.006,
          accuracy: 10,
        },
        timestamp: 1234567890,
      });

      const result = await locationService.getCurrentLocation();

      expect(result).toEqual({
        latitude: 40.7128,
        longitude: -74.006,
        accuracy: 10,
        timestamp: 1234567890,
      });
    });

    it('should throw error when permissions are not granted', async () => {
      Location.getForegroundPermissionsAsync.mockResolvedValue({
        status: 'denied',
      });

      await expect(locationService.getCurrentLocation()).rejects.toThrow(
        'Location permissions not granted'
      );
    });

    it('should handle location timeout error', async () => {
      Location.getForegroundPermissionsAsync.mockResolvedValue({
        status: 'granted',
      });
      const timeoutError = new Error('Timeout');
      timeoutError.code = 'E_LOCATION_TIMEOUT';
      Location.getCurrentPositionAsync.mockRejectedValue(timeoutError);

      await expect(locationService.getCurrentLocation()).rejects.toThrow(
        'Location request timed out. Please try again.'
      );
    });

    it('should handle location unavailable error', async () => {
      Location.getForegroundPermissionsAsync.mockResolvedValue({
        status: 'granted',
      });
      const unavailableError = new Error('Unavailable');
      unavailableError.code = 'E_LOCATION_UNAVAILABLE';
      Location.getCurrentPositionAsync.mockRejectedValue(unavailableError);

      await expect(locationService.getCurrentLocation()).rejects.toThrow(
        'Location services are not available on this device.'
      );
    });
  });

  describe('geocodeAddress', () => {
    it('should geocode valid address', async () => {
      const mockResults = [
        { latitude: 40.7128, longitude: -74.006 },
        { latitude: 40.7589, longitude: -73.9851 },
      ];
      Location.geocodeAsync.mockResolvedValue(mockResults);

      const result = await locationService.geocodeAddress('New York, NY');

      expect(result).toEqual([
        { latitude: 40.7128, longitude: -74.006, address: 'New York, NY' },
        { latitude: 40.7589, longitude: -73.9851, address: 'New York, NY' },
      ]);
      expect(Location.geocodeAsync).toHaveBeenCalledWith('New York, NY');
    });

    it('should throw error for invalid address', async () => {
      await expect(locationService.geocodeAddress('')).rejects.toThrow(
        'Invalid address provided'
      );
      await expect(locationService.geocodeAddress(null)).rejects.toThrow(
        'Invalid address provided'
      );
    });

    it('should throw error when no results found', async () => {
      Location.geocodeAsync.mockResolvedValue([]);

      await expect(
        locationService.geocodeAddress('Invalid Address')
      ).rejects.toThrow('No results found for the provided address');
    });

    it('should handle geocoding errors', async () => {
      Location.geocodeAsync.mockRejectedValue(new Error('Geocoding failed'));

      await expect(
        locationService.geocodeAddress('Valid Address')
      ).rejects.toThrow('Geocoding failed: Geocoding failed');
    });
  });

  describe('reverseGeocode', () => {
    it('should reverse geocode valid coordinates', async () => {
      const mockResults = [
        {
          streetNumber: '123',
          street: 'Main St',
          city: 'New York',
          region: 'NY',
          postalCode: '10001',
          country: 'USA',
        },
      ];
      Location.reverseGeocodeAsync.mockResolvedValue(mockResults);

      const result = await locationService.reverseGeocode(40.7128, -74.006);

      expect(result).toBe('123, Main St, New York, NY, 10001, USA');
      expect(Location.reverseGeocodeAsync).toHaveBeenCalledWith({
        latitude: 40.7128,
        longitude: -74.006,
      });
    });

    it('should throw error for invalid coordinates', async () => {
      await expect(locationService.reverseGeocode(91, -74.006)).rejects.toThrow(
        'Invalid coordinates provided'
      );
      await expect(
        locationService.reverseGeocode(40.7128, 181)
      ).rejects.toThrow('Invalid coordinates provided');
    });

    it('should throw error when no address found', async () => {
      Location.reverseGeocodeAsync.mockResolvedValue([]);

      await expect(
        locationService.reverseGeocode(40.7128, -74.006)
      ).rejects.toThrow('No address found for the provided coordinates');
    });
  });

  describe('isValidCoordinate', () => {
    it('should validate correct coordinates', () => {
      expect(locationService.isValidCoordinate(40.7128, -74.006)).toBe(true);
      expect(locationService.isValidCoordinate(0, 0)).toBe(true);
      expect(locationService.isValidCoordinate(90, 180)).toBe(true);
      expect(locationService.isValidCoordinate(-90, -180)).toBe(true);
    });

    it('should reject invalid coordinates', () => {
      expect(locationService.isValidCoordinate(91, -74.006)).toBe(false);
      expect(locationService.isValidCoordinate(40.7128, 181)).toBe(false);
      expect(locationService.isValidCoordinate('40.7128', -74.006)).toBe(false);
      expect(locationService.isValidCoordinate(NaN, -74.006)).toBe(false);
    });
  });

  describe('formatCoordinates', () => {
    it('should format coordinates with default precision', () => {
      const result = locationService.formatCoordinates(40.7128, -74.006);
      expect(result).toBe('40.712800, -74.006000');
    });

    it('should format coordinates with custom precision', () => {
      const result = locationService.formatCoordinates(40.7128, -74.006, 2);
      expect(result).toBe('40.71, -74.01');
    });

    it('should throw error for invalid coordinates', () => {
      expect(() => locationService.formatCoordinates(91, -74.006)).toThrow(
        'Invalid coordinates provided'
      );
    });
  });

  describe('calculateDistance', () => {
    it('should calculate distance between coordinates', () => {
      const coord1 = { latitude: 40.7128, longitude: -74.006 };
      const coord2 = { latitude: 40.7589, longitude: -73.9851 };

      const distance = locationService.calculateDistance(coord1, coord2);
      expect(typeof distance).toBe('number');
      expect(distance).toBeGreaterThan(0);
    });

    it('should return 0 for same coordinates', () => {
      const coord = { latitude: 40.7128, longitude: -74.006 };
      const distance = locationService.calculateDistance(coord, coord);
      expect(distance).toBe(0);
    });

    it('should throw error for invalid coordinates', () => {
      const validCoord = { latitude: 40.7128, longitude: -74.006 };
      const invalidCoord = { latitude: 91, longitude: -74.006 };

      expect(() =>
        locationService.calculateDistance(validCoord, invalidCoord)
      ).toThrow('Invalid coordinates provided');
    });
  });

  describe('getLocationSuggestions', () => {
    it('should return location suggestions for valid query', async () => {
      const mockResults = [
        { latitude: 40.7128, longitude: -74.006 },
        { latitude: 40.7589, longitude: -73.9851 },
      ];
      Location.geocodeAsync.mockResolvedValue(mockResults);

      const result = await locationService.getLocationSuggestions('New York');

      expect(result).toEqual([
        { address: 'New York', latitude: 40.7128, longitude: -74.006 },
        { address: 'New York', latitude: 40.7589, longitude: -73.9851 },
      ]);
      expect(Location.geocodeAsync).toHaveBeenCalledWith('New York');
    });

    it('should limit results based on maxResults option', async () => {
      const mockResults = [
        { latitude: 40.7128, longitude: -74.006 },
        { latitude: 40.7589, longitude: -73.9851 },
        { latitude: 40.7831, longitude: -73.9712 },
      ];
      Location.geocodeAsync.mockResolvedValue(mockResults);

      const result = await locationService.getLocationSuggestions('New York', {
        maxResults: 2,
      });

      expect(result).toHaveLength(2);
      expect(result).toEqual([
        { address: 'New York', latitude: 40.7128, longitude: -74.006 },
        { address: 'New York', latitude: 40.7589, longitude: -73.9851 },
      ]);
    });

    it('should return empty array for short queries', async () => {
      const result1 = await locationService.getLocationSuggestions('a');
      const result2 = await locationService.getLocationSuggestions('');
      const result3 = await locationService.getLocationSuggestions(null);

      expect(result1).toEqual([]);
      expect(result2).toEqual([]);
      expect(result3).toEqual([]);
      expect(Location.geocodeAsync).not.toHaveBeenCalled();
    });

    it('should return empty array when no results found', async () => {
      Location.geocodeAsync.mockResolvedValue([]);

      const result =
        await locationService.getLocationSuggestions('Invalid Location');

      expect(result).toEqual([]);
    });

    it('should return empty array on geocoding error', async () => {
      Location.geocodeAsync.mockRejectedValue(new Error('Geocoding failed'));
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      const result =
        await locationService.getLocationSuggestions('Valid Query');

      expect(result).toEqual([]);
      expect(consoleSpy).toHaveBeenCalledWith(
        'Location suggestions failed:',
        'Geocoding failed'
      );

      consoleSpy.mockRestore();
    });
  });

  describe('parseLocationString', () => {
    it('should parse valid coordinate string', () => {
      const result = locationService.parseLocationString('40.7128, -74.0060');
      expect(result).toEqual({ latitude: 40.7128, longitude: -74.006 });
    });

    it('should return null for invalid strings', () => {
      expect(locationService.parseLocationString('invalid')).toBeNull();
      expect(locationService.parseLocationString('40.7128')).toBeNull();
      expect(locationService.parseLocationString('')).toBeNull();
      expect(locationService.parseLocationString(null)).toBeNull();
    });
  });
});
